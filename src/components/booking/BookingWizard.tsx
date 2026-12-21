import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Smartphone,
  Film,
  Sparkles,
  Calendar,
  Clock,
  Phone,
  Video,
  MessageCircle,
  Edit3,
  AlertCircle,
  Mail,
  Copy,
  ShieldCheck,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import {
  BOOKING_SERVICES,
  BOOKING_STEP_TITLES,
  BUDGET_OPTIONS,
  CLIENT_TYPE_OPTIONS,
  CONSULTATION_METHODS,
  DEADLINE_OPTIONS,
  DYNAMIC_REQUIREMENTS_BY_SERVICE,
  PREFERRED_TIME_SLOTS,
  resolveBookingServiceByInput,
} from '../../data/bookingConfig';
import {
  BookingFormData,
  BookingServiceId,
  BookingServiceName,
  ProjectEnquiry,
} from '../../types/booking';
import { buildWhatsAppLink, submitBookingEnquiry } from '../../services/bookingService';
import { STUDIO_CONTACT_EMAIL } from '../../config/contact';
import { triggerSuccessConfetti } from '../../utils/confetti';

interface BookingWizardProps {
  initialService?: string;
  onClose?: () => void;
  isModal?: boolean;
}

const INITIAL_FORM_DATA: BookingFormData = {
  service_id: '',
  service_type: '',
  full_name: '',
  email: '',
  phone: '',
  company_name: '',
  website: '',
  client_type: '',
  project_requirements: {},
  budget: '',
  deadline: '',
  project_description: '',
  reference_links: '',
  consultation_method: '',
  preferred_date: '',
  preferred_time: '',
  privacy_accepted: false,
};

export const BookingWizard: React.FC<BookingWizardProps> = ({
  initialService = '',
  onClose,
  isModal = false,
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const [step, setStep] = useState<number>(1);
  const [formData, setFormData] = useState<BookingFormData>(INITIAL_FORM_DATA);
  const [honeypot, setHoneypot] = useState('');
  const [stepError, setStepError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedEnquiry, setSubmittedEnquiry] = useState<ProjectEnquiry | null>(null);
  const [referenceId, setReferenceId] = useState<string>('');
  const [notificationsInfo, setNotificationsInfo] = useState<{
    ownerMailSent?: boolean;
    customerMailSent?: boolean;
    googleScriptSent?: boolean;
  } | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);
  const [showPrivacyInfo, setShowPrivacyInfo] = useState(false);

  // Pre-select service when opened from a service card/page
  useEffect(() => {
    const resolved = resolveBookingServiceByInput(initialService);
    if (resolved.id && resolved.name) {
      setFormData((prev) => ({
        ...prev,
        service_id: resolved.id,
        service_type: resolved.name,
      }));
    }
  }, [initialService]);

  const inputClass = `w-full px-3.5 py-2.5 sm:py-3 text-xs sm:text-sm font-sans rounded-xl border outline-none transition-colors ${
    isLight
      ? 'bg-white border-[#E2DDD5] text-[#121212] focus:border-[#121212]'
      : 'bg-[#181818] border-white/10 text-white focus:border-[#FF0054]'
  }`;

  const labelClass = 'block text-[11px] font-mono uppercase tracking-wider mb-1.5 font-bold';

  const handleSelectService = (id: BookingServiceId, name: BookingServiceName) => {
    setFormData((prev) => ({
      ...prev,
      service_id: id,
      service_type: name,
      project_requirements: prev.service_id === id ? prev.project_requirements : {},
    }));
    setStepError(null);
  };

  const updateField = <K extends keyof BookingFormData>(key: K, value: BookingFormData[K]) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    if (stepError) setStepError(null);
  };

  const updateDynamicField = (fieldName: string, value: string | string[]) => {
    setFormData((prev) => ({
      ...prev,
      project_requirements: {
        ...prev.project_requirements,
        [fieldName]: value,
      },
    }));
    if (stepError) setStepError(null);
  };

  const toggleMultiOption = (fieldName: string, option: string) => {
    const current = formData.project_requirements[fieldName];
    const arr = Array.isArray(current) ? current : [];
    const next = arr.includes(option) ? arr.filter((x) => x !== option) : [...arr, option];
    updateDynamicField(fieldName, next);
  };

  const validateStep = (targetStep: number): string | null => {
    if (targetStep === 1) {
      if (!formData.service_id || !formData.service_type) {
        return 'Please select one of the three services to continue.';
      }
    }

    if (targetStep === 2) {
      if (formData.full_name.trim().length < 2) return 'Please enter your full name.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
        return 'Please enter a valid email address.';
      }
      if (formData.phone.replace(/\D+/g, '').length < 7) {
        return 'Please enter a valid WhatsApp or phone number.';
      }
      if (!formData.client_type) return 'Please select what best describes you.';
    }

    if (targetStep === 3) {
      if (formData.service_id === 'ai_ads') {
        const prodName = String(formData.project_requirements.product_name || '').trim();
        if (!prodName) return 'Please enter the Product / Brand Name for your AI Ad Production.';
      }
    }

    if (targetStep === 4) {
      if (!formData.budget) return 'Please select your estimated budget.';
      if (!formData.deadline) return 'Please select your target timeline.';
      if (formData.project_description.trim().length < 5) {
        return 'Please add a short description of your project.';
      }
    }

    if (targetStep === 5) {
      if (!formData.consultation_method) {
        return 'Please choose your preferred consultation method.';
      }
    }

    if (targetStep === 6) {
      if (!formData.privacy_accepted) {
        return 'Please accept the privacy policy to submit your project enquiry.';
      }
    }

    return null;
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) {
      setStepError(err);
      return;
    }
    setStepError(null);
    setStep((s) => Math.min(6, s + 1));
  };

  const handleBack = () => {
    setStepError(null);
    setStep((s) => Math.max(1, s - 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateStep(6);
    if (err) {
      setStepError(err);
      return;
    }

    setIsSubmitting(true);
    setStepError(null);

    const res = await submitBookingEnquiry(formData, honeypot);
    setIsSubmitting(false);

    if (!res.success || !res.referenceId) {
      setStepError(res.error || 'Failed to submit project enquiry.');
      return;
    }

    setReferenceId(res.referenceId);
    setSubmittedEnquiry(res.enquiry || null);
    setNotificationsInfo(res.notifications || null);
    triggerSuccessConfetti(0.6);
  };

  const handleReset = () => {
    const resolved = resolveBookingServiceByInput(initialService);
    setFormData({
      ...INITIAL_FORM_DATA,
      service_id: resolved.id,
      service_type: resolved.name,
    });
    setStep(1);
    setStepError(null);
    setSubmittedEnquiry(null);
    setReferenceId('');
    setNotificationsInfo(null);
  };

  const todayMinDate = new Date().toISOString().split('T')[0];
  const whatsappEnvNumber = (import.meta.env.VITE_WHATSAPP_NUMBER || '').trim();

  // SUCCESS VIEW
  if (referenceId) {
    return (
      <div className="py-4 sm:py-6 space-y-6 text-center">
        <div className="w-16 h-16 mx-auto rounded-full bg-[#FF0054] text-white flex items-center justify-center shadow-lg shadow-[#FF0054]/30">
          <CheckCircle2 className="w-8 h-8 stroke-[2.5]" />
        </div>

        <div className="space-y-2 max-w-xl mx-auto">
          <span className="text-[11px] font-mono uppercase tracking-widest font-bold text-[#FF0054] block">
            SUBMISSION CONFIRMED // ENQUIRY LOGGED
          </span>
          <h2 className="font-heading font-extrabold text-2xl sm:text-3xl uppercase tracking-tight">
            Your Project Enquiry Has Been Received!
          </h2>
          <p className={`text-xs sm:text-sm leading-relaxed ${isLight ? 'text-[#5E5A53]' : 'text-neutral-300'}`}>
            Thank you for reaching out to ClipsLab Media. We will review your project requirements and connect with you shortly to discuss the next steps.
          </p>
        </div>

        {/* Summary Card */}
        <div
          className={`max-w-xl mx-auto rounded-2xl border p-5 sm:p-6 text-left space-y-4 ${
            isLight ? 'bg-white border-[#E2DDD5]' : 'bg-[#181818] border-white/10'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2DDD5]/70 dark:border-white/10">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#7D766D] dark:text-neutral-400 block">
                Enquiry Reference ID
              </span>
              <span className="font-heading font-extrabold text-lg sm:text-xl text-[#FF0054]">
                {referenceId}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(referenceId);
                setCopiedRef(true);
                setTimeout(() => setCopiedRef(false), 2000);
              }}
              className={`px-3 py-1.5 rounded-full text-[11px] font-mono uppercase font-bold border inline-flex items-center gap-1.5 cursor-pointer ${
                isLight ? 'border-[#E2DDD5] hover:border-[#121212]' : 'border-white/15 hover:border-white/40'
              }`}
            >
              {copiedRef ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedRef ? 'Copied' : 'Copy ID'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-[10px] font-mono uppercase text-[#7D766D] dark:text-neutral-400 block">
                Selected Service
              </span>
              <span className="font-heading font-bold">{submittedEnquiry?.service_type || formData.service_type}</span>
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase text-[#7D766D] dark:text-neutral-400 block">
                Consultation Preference
              </span>
              <span className="font-heading font-bold">
                {submittedEnquiry?.consultation_method || formData.consultation_method}
                {formData.preferred_date ? ` (${formData.preferred_date})` : ''}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase text-[#7D766D] dark:text-neutral-400 block">
                Expected Contact Information
              </span>
              <span className="font-mono">{STUDIO_CONTACT_EMAIL}</span>
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase text-[#7D766D] dark:text-neutral-400 block">
                Status
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[#FF0054]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF0054]" />
                New Enquiry (Pending Review)
              </span>
            </div>
          </div>

          <div
            className={`p-3.5 rounded-xl text-xs leading-relaxed ${
              isLight ? 'bg-[#F7F6F2] text-[#3E3A33]' : 'bg-[#121212] text-neutral-300'
            }`}
          >
            <strong className="font-heading uppercase text-[11px] block mb-0.5">Next Step:</strong>
            Our team will review your brief and arrange a quick consultation call.
            {notificationsInfo?.customerMailSent || notificationsInfo?.googleScriptSent
              ? ` A confirmation email has been sent to ${formData.email}.`
              : ` Keep your Reference ID (${referenceId}) handy when speaking with our team.`}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          {whatsappEnvNumber && (
            <a
              href={buildWhatsAppLink(
                whatsappEnvNumber,
                `Hi ClipsLab Media, I just submitted a project enquiry (${referenceId}) for ${formData.service_type}. Looking forward to connecting!`
              )}
              target="_blank"
              rel="noreferrer"
              className="px-5 py-2.5 rounded-full text-xs font-heading font-bold uppercase tracking-wider bg-emerald-600 text-white hover:bg-emerald-700 inline-flex items-center gap-2 transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Message on WhatsApp</span>
            </a>
          )}

          <button
            type="button"
            onClick={handleReset}
            className={`px-5 py-2.5 rounded-full text-xs font-mono uppercase font-bold border cursor-pointer ${
              isLight ? 'bg-white border-[#E2DDD5] hover:border-[#121212]' : 'bg-[#181818] border-white/15 hover:border-white'
            }`}
          >
            Submit Another Enquiry
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className={`px-6 py-2.5 rounded-full text-xs font-heading font-bold uppercase tracking-wider cursor-pointer ${
                isLight ? 'bg-[#121212] text-white' : 'bg-[#FF0054] text-white'
              }`}
            >
              Done
            </button>
          )}
        </div>
      </div>
    );
  }

  const currentStepMeta = BOOKING_STEP_TITLES[step - 1];
  const dynamicFields = formData.service_id
    ? DYNAMIC_REQUIREMENTS_BY_SERVICE[formData.service_id]
    : [];

  return (
    <div className="space-y-6">
      {/* Progress Indicator */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider">
          <span className="font-bold text-[#FF0054]">
            STEP 0{step} OF 06 // {currentStepMeta.short}
          </span>
          <span className={isLight ? 'text-[#5E5A53]' : 'text-neutral-400'}>
            {Math.round((step / 6) * 100)}% COMPLETE
          </span>
        </div>

        <div className={`h-1.5 w-full rounded-full overflow-hidden ${isLight ? 'bg-[#E2DDD5]' : 'bg-white/10'}`}>
          <motion.div
            className="h-full bg-[#FF0054] rounded-full"
            initial={false}
            animate={{ width: `${(step / 6) * 100}%` }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          />
        </div>

        <div className="hidden sm:grid grid-cols-6 gap-1.5">
          {BOOKING_STEP_TITLES.map((item) => {
            const isCurrent = item.step === step;
            const isCompleted = item.step < step;
            return (
              <button
                key={item.step}
                type="button"
                disabled={item.step > step}
                onClick={() => {
                  if (item.step < step) {
                    setStepError(null);
                    setStep(item.step);
                  }
                }}
                className={`text-left px-2.5 py-1.5 rounded-lg text-[10px] font-mono uppercase tracking-wider transition-colors flex items-center gap-1.5 ${
                  isCurrent
                    ? isLight
                      ? 'bg-[#121212] text-white font-bold'
                      : 'bg-[#FF0054] text-white font-bold'
                    : isCompleted
                    ? isLight
                      ? 'bg-[#EFECE6] text-[#121212] cursor-pointer hover:bg-[#E2DDD5]'
                      : 'bg-white/10 text-white cursor-pointer hover:bg-white/15'
                    : isLight
                    ? 'text-[#8C857B] opacity-60 cursor-not-allowed'
                    : 'text-neutral-500 opacity-60 cursor-not-allowed'
                }`}
              >
                <span>0{item.step}</span>
                <span className="truncate">{item.short}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Form Body */}
      <form onSubmit={handleSubmit} noValidate>
        {/* Honeypot anti-spam */}
        <input
          type="text"
          name="website_hp"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
        />

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="space-y-5"
          >
            {/* STEP 1: SERVICE SELECTION */}
            {step === 1 && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-heading font-extrabold text-xl sm:text-2xl uppercase tracking-tight">
                    What Can We Create for You?
                  </h3>
                  <p className={`text-xs sm:text-sm mt-1 ${isLight ? 'text-[#5E5A53]' : 'text-neutral-400'}`}>
                    Choose the service that best matches your project.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {BOOKING_SERVICES.map((svc) => {
                    const isSelected = formData.service_id === svc.id;
                    return (
                      <button
                        key={svc.id}
                        type="button"
                        onClick={() => handleSelectService(svc.id, svc.name)}
                        className={`p-5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-4 ${
                          isSelected
                            ? 'border-[#FF0054] ring-2 ring-[#FF0054]/25 bg-[#FF0054]/5'
                            : isLight
                            ? 'bg-white border-[#E2DDD5] hover:border-[#121212]'
                            : 'bg-[#181818] border-white/10 hover:border-white/30'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                              isSelected
                                ? 'bg-[#FF0054] text-white'
                                : isLight
                                ? 'bg-[#F7F6F2] text-[#121212]'
                                : 'bg-white/10 text-[#FF0054]'
                            }`}
                          >
                            {svc.icon === 'vertical-video' && <Smartphone className="w-5 h-5" />}
                            {svc.icon === 'widescreen-video' && <Film className="w-5 h-5" />}
                            {svc.icon === 'product-ad' && <Sparkles className="w-5 h-5" />}
                          </div>

                          <div
                            className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                              isSelected
                                ? 'bg-[#FF0054] border-[#FF0054] text-white'
                                : 'border-[#E2DDD5] dark:border-white/20'
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                        </div>

                        <div>
                          <h4 className="font-heading font-extrabold text-sm sm:text-base uppercase tracking-tight">
                            {svc.name}
                          </h4>
                          <p className={`text-xs mt-1 leading-relaxed ${isLight ? 'text-[#5E5A53]' : 'text-neutral-400'}`}>
                            {svc.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 2: CUSTOMER DETAILS */}
            {step === 2 && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-heading font-extrabold text-xl sm:text-2xl uppercase tracking-tight">
                    Let&apos;s Get to Know You
                  </h3>
                  <p className={`text-xs sm:text-sm mt-1 ${isLight ? 'text-[#5E5A53]' : 'text-neutral-400'}`}>
                    Share your contact details so our creative team can reach out.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Your Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.full_name}
                      onChange={(e) => updateField('full_name', e.target.value)}
                      placeholder="e.g. Rohan Sharma"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Email Address *</label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      placeholder="you@brand.com"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>WhatsApp / Phone Number *</label>
                    <input
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) => updateField('phone', e.target.value)}
                      placeholder="+91 98765 43210"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      I am a *
                    </label>
                    <select
                      required
                      value={formData.client_type}
                      onChange={(e) => updateField('client_type', e.target.value)}
                      className={inputClass}
                    >
                      <option value="">Select client type...</option>
                      {CLIENT_TYPE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>
                      Company / Brand Name <span className="font-normal lowercase">(optional)</span>
                    </label>
                    <input
                      type="text"
                      value={formData.company_name}
                      onChange={(e) => updateField('company_name', e.target.value)}
                      placeholder="e.g. Lumina Studios"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Website or Social Media Profile <span className="font-normal lowercase">(optional)</span>
                    </label>
                    <input
                      type="url"
                      value={formData.website}
                      onChange={(e) => updateField('website', e.target.value)}
                      placeholder="https://instagram.com/yourhandle"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: DYNAMIC SERVICE REQUIREMENTS */}
            {step === 3 && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-widest font-bold text-[#FF0054] block mb-1">
                    {formData.service_type}
                  </span>
                  <h3 className="font-heading font-extrabold text-xl sm:text-2xl uppercase tracking-tight">
                    Tell Us About Your Project
                  </h3>
                  <p className={`text-xs sm:text-sm mt-1 ${isLight ? 'text-[#5E5A53]' : 'text-neutral-400'}`}>
                    Help us understand what you want to create.
                  </p>
                </div>

                <div className="space-y-4">
                  {dynamicFields.map((field) => {
                    const value = formData.project_requirements[field.name];

                    if (field.type === 'text') {
                      return (
                        <div key={field.name}>
                          <label className={labelClass}>
                            {field.label} {field.required ? '*' : ''}
                          </label>
                          <input
                            type="text"
                            required={field.required}
                            value={typeof value === 'string' ? value : ''}
                            onChange={(e) => updateDynamicField(field.name, e.target.value)}
                            placeholder={field.placeholder || ''}
                            className={inputClass}
                          />
                        </div>
                      );
                    }

                    if (field.type === 'select') {
                      return (
                        <div key={field.name}>
                          <label className={labelClass}>{field.label}</label>
                          <select
                            value={typeof value === 'string' ? value : ''}
                            onChange={(e) => updateDynamicField(field.name, e.target.value)}
                            className={inputClass}
                          >
                            <option value="">Select an option...</option>
                            {field.options?.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    }

                    if (field.type === 'radio') {
                      return (
                        <div key={field.name}>
                          <label className={labelClass}>{field.label}</label>
                          <div className="flex flex-wrap gap-2">
                            {field.options?.map((opt) => {
                              const active = value === opt;
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => updateDynamicField(field.name, opt)}
                                  className={`px-4 py-2 rounded-full text-xs font-mono uppercase tracking-wider font-bold border transition-all cursor-pointer ${
                                    active
                                      ? 'bg-[#FF0054] text-white border-[#FF0054]'
                                      : isLight
                                      ? 'bg-white border-[#E2DDD5] text-[#3E3A33] hover:border-[#121212]'
                                      : 'bg-[#181818] border-white/10 text-neutral-300 hover:border-white/30'
                                  }`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    }

                    // multiselect
                    const selectedArr = Array.isArray(value) ? value : [];
                    return (
                      <div key={field.name}>
                        <label className={labelClass}>
                          {field.label}{' '}
                          <span className="font-normal lowercase text-[10px]">(select all that apply)</span>
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {field.options?.map((opt) => {
                            const active = selectedArr.includes(opt);
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => toggleMultiOption(field.name, opt)}
                                className={`px-3.5 py-2 rounded-xl text-xs font-mono border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                                  active
                                    ? isLight
                                      ? 'bg-[#121212] text-white border-[#121212]'
                                      : 'bg-[#FF0054] text-white border-[#FF0054]'
                                    : isLight
                                    ? 'bg-white border-[#E2DDD5] text-[#3E3A33] hover:border-[#121212]'
                                    : 'bg-[#181818] border-white/10 text-neutral-300 hover:border-white/30'
                                }`}
                              >
                                {active && <Check className="w-3 h-3 stroke-[2.5]" />}
                                <span>{opt}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 4: BUDGET & TIMELINE */}
            {step === 4 && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-heading font-extrabold text-xl sm:text-2xl uppercase tracking-tight">
                    Project Budget and Timeline
                  </h3>
                  <p className={`text-xs sm:text-sm mt-1 ${isLight ? 'text-[#5E5A53]' : 'text-neutral-400'}`}>
                    Share your estimated budget, target timeframe, and creative context.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>What is your estimated budget? *</label>
                    <select
                      required
                      value={formData.budget}
                      onChange={(e) => updateField('budget', e.target.value)}
                      className={inputClass}
                    >
                      <option value="">Select estimated budget...</option>
                      {BUDGET_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>When do you need the project? *</label>
                    <select
                      required
                      value={formData.deadline}
                      onChange={(e) => updateField('deadline', e.target.value)}
                      className={inputClass}
                    >
                      <option value="">Select target timeline...</option>
                      {DEADLINE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Additional Project Details *</label>
                  <textarea
                    required
                    rows={4}
                    value={formData.project_description}
                    onChange={(e) => updateField('project_description', e.target.value)}
                    placeholder="Describe your vision, goals, target audience, visual tone, or deliverables..."
                    className={`${inputClass} resize-none`}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Reference Videos / Inspiration Links <span className="font-normal lowercase">(optional)</span>
                  </label>
                  <textarea
                    rows={2}
                    value={formData.reference_links}
                    onChange={(e) => updateField('reference_links', e.target.value)}
                    placeholder="Paste YouTube, Instagram, Google Drive, or brand reference links..."
                    className={`${inputClass} resize-none`}
                  />
                </div>
              </div>
            )}

            {/* STEP 5: CONSULTATION PREFERENCE */}
            {step === 5 && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-heading font-extrabold text-xl sm:text-2xl uppercase tracking-tight">
                    Let&apos;s Discuss Your Project
                  </h3>
                  <p className={`text-xs sm:text-sm mt-1 ${isLight ? 'text-[#5E5A53]' : 'text-neutral-400'}`}>
                    Choose how you would prefer to connect with us.
                  </p>
                </div>

                <div>
                  <label className={labelClass}>Preferred consultation method *</label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {CONSULTATION_METHODS.map((method) => {
                      const active = formData.consultation_method === method;
                      return (
                        <button
                          key={method}
                          type="button"
                          onClick={() => updateField('consultation_method', method)}
                          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                            active
                              ? 'border-[#FF0054] ring-2 ring-[#FF0054]/25 bg-[#FF0054]/5'
                              : isLight
                              ? 'bg-white border-[#E2DDD5] hover:border-[#121212]'
                              : 'bg-[#181818] border-white/10 hover:border-white/30'
                          }`}
                        >
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${
                              active
                                ? 'bg-[#FF0054] text-white'
                                : isLight
                                ? 'bg-[#F7F6F2] text-[#121212]'
                                : 'bg-white/10 text-[#FF0054]'
                            }`}
                          >
                            {method === 'WhatsApp Call' && <MessageCircle className="w-4 h-4" />}
                            {method === 'Phone Call' && <Phone className="w-4 h-4" />}
                            {method === 'Google Meet' && <Video className="w-4 h-4" />}
                          </div>
                          <span className="font-heading font-bold text-xs sm:text-sm uppercase">
                            {method}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#FF0054]" />
                        <span>Preferred Consultation Date (optional)</span>
                      </span>
                    </label>
                    <input
                      type="date"
                      min={todayMinDate}
                      value={formData.preferred_date}
                      onChange={(e) => updateField('preferred_date', e.target.value)}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#FF0054]" />
                        <span>Preferred Time (optional)</span>
                      </span>
                    </label>
                    <select
                      value={formData.preferred_time}
                      onChange={(e) => updateField('preferred_time', e.target.value)}
                      className={inputClass}
                    >
                      <option value="">Flexible / Any slot...</option>
                      {PREFERRED_TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div
                  className={`p-4 rounded-2xl border text-xs leading-relaxed flex items-start gap-3 ${
                    isLight
                      ? 'bg-[#EFECE6] border-[#E2DDD5] text-[#3E3A33]'
                      : 'bg-[#181818] border-white/10 text-neutral-300'
                  }`}
                >
                  <AlertCircle className="w-4 h-4 text-[#FF0054] flex-shrink-0 mt-0.5" />
                  <span>
                    Your preferred consultation time is a request, not a confirmed appointment. We will contact you to confirm availability.
                  </span>
                </div>
              </div>
            )}

            {/* STEP 6: REVIEW & SUBMIT */}
            {step === 6 && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-heading font-extrabold text-xl sm:text-2xl uppercase tracking-tight">
                    Review Your Project Brief
                  </h3>
                  <p className={`text-xs sm:text-sm mt-1 ${isLight ? 'text-[#5E5A53]' : 'text-neutral-400'}`}>
                    Confirm your details before submitting your project enquiry.
                  </p>
                </div>

                <div className="space-y-3">
                  {/* Review Block: Service */}
                  <div
                    className={`p-4 rounded-2xl border flex items-start justify-between gap-3 ${
                      isLight ? 'bg-white border-[#E2DDD5]' : 'bg-[#181818] border-white/10'
                    }`}
                  >
                    <div>
                      <span className="text-[10px] font-mono uppercase text-[#FF0054] font-bold block">
                        01 // Selected Service
                      </span>
                      <p className="font-heading font-bold text-sm sm:text-base mt-0.5">
                        {formData.service_type}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="text-[11px] font-mono uppercase font-bold text-[#FF0054] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                  </div>

                  {/* Review Block: Customer Info */}
                  <div
                    className={`p-4 rounded-2xl border flex items-start justify-between gap-3 ${
                      isLight ? 'bg-white border-[#E2DDD5]' : 'bg-[#181818] border-white/10'
                    }`}
                  >
                    <div className="space-y-1 text-xs">
                      <span className="text-[10px] font-mono uppercase text-[#FF0054] font-bold block">
                        02 // Customer Information
                      </span>
                      <p className="font-heading font-bold text-sm">
                        {formData.full_name} • {formData.client_type}
                      </p>
                      <p className={isLight ? 'text-[#5E5A53]' : 'text-neutral-400'}>
                        {formData.email} • {formData.phone}
                      </p>
                      {(formData.company_name || formData.website) && (
                        <p className={isLight ? 'text-[#5E5A53]' : 'text-neutral-400'}>
                          {[formData.company_name, formData.website].filter(Boolean).join(' • ')}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="text-[11px] font-mono uppercase font-bold text-[#FF0054] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                  </div>

                  {/* Review Block: Dynamic Requirements */}
                  <div
                    className={`p-4 rounded-2xl border flex items-start justify-between gap-3 ${
                      isLight ? 'bg-white border-[#E2DDD5]' : 'bg-[#181818] border-white/10'
                    }`}
                  >
                    <div className="space-y-1.5 text-xs flex-1">
                      <span className="text-[10px] font-mono uppercase text-[#FF0054] font-bold block">
                        03 // Project Requirements
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {dynamicFields.map((f) => {
                          const rawVal = formData.project_requirements[f.name];
                          const valText = Array.isArray(rawVal)
                            ? rawVal.join(', ')
                            : String(rawVal || '');
                          if (!valText) return null;
                          return (
                            <div key={f.name}>
                              <span className="text-[10px] font-mono text-[#7D766D] dark:text-neutral-400 block">
                                {f.label}
                              </span>
                              <span className="font-medium">{valText}</span>
                            </div>
                          );
                        })}
                        {Object.keys(formData.project_requirements).length === 0 && (
                          <span className={isLight ? 'text-[#5E5A53]' : 'text-neutral-400'}>
                            Will discuss details during consultation call.
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="text-[11px] font-mono uppercase font-bold text-[#FF0054] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                  </div>

                  {/* Review Block: Budget & Timeline */}
                  <div
                    className={`p-4 rounded-2xl border flex items-start justify-between gap-3 ${
                      isLight ? 'bg-white border-[#E2DDD5]' : 'bg-[#181818] border-white/10'
                    }`}
                  >
                    <div className="space-y-1 text-xs">
                      <span className="text-[10px] font-mono uppercase text-[#FF0054] font-bold block">
                        04 // Budget & Timeline
                      </span>
                      <p className="font-heading font-bold text-sm">
                        {formData.budget} • {formData.deadline}
                      </p>
                      <p className={`line-clamp-2 ${isLight ? 'text-[#5E5A53]' : 'text-neutral-400'}`}>
                        {formData.project_description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(4)}
                      className="text-[11px] font-mono uppercase font-bold text-[#FF0054] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                  </div>

                  {/* Review Block: Consultation Preference */}
                  <div
                    className={`p-4 rounded-2xl border flex items-start justify-between gap-3 ${
                      isLight ? 'bg-white border-[#E2DDD5]' : 'bg-[#181818] border-white/10'
                    }`}
                  >
                    <div className="space-y-1 text-xs">
                      <span className="text-[10px] font-mono uppercase text-[#FF0054] font-bold block">
                        05 // Consultation Request
                      </span>
                      <p className="font-heading font-bold text-sm">
                        {formData.consultation_method}
                        {formData.preferred_date ? ` • ${formData.preferred_date}` : ''}
                        {formData.preferred_time ? ` (${formData.preferred_time})` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(5)}
                      className="text-[11px] font-mono uppercase font-bold text-[#FF0054] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                  </div>
                </div>

                {/* Privacy Policy Consent */}
                <div className="space-y-2 pt-1">
                  <label className="flex items-start gap-2.5 text-xs cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formData.privacy_accepted}
                      onChange={(e) => updateField('privacy_accepted', e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-[#FF0054] rounded cursor-pointer"
                    />
                    <span className={isLight ? 'text-[#3E3A33]' : 'text-neutral-300'}>
                      I agree to the ClipsLab Media{' '}
                      <button
                        type="button"
                        onClick={() => setShowPrivacyInfo((v) => !v)}
                        className="underline font-bold text-[#FF0054] cursor-pointer"
                      >
                        Privacy Policy
                      </button>{' '}
                      and consent to ClipsLab Media reviewing my project brief and contacting me regarding my enquiry.
                    </span>
                  </label>

                  {showPrivacyInfo && (
                    <div
                      className={`p-3 rounded-xl border text-[11px] leading-relaxed flex items-start gap-2 ${
                        isLight ? 'bg-[#EFECE6] border-[#E2DDD5] text-[#3E3A33]' : 'bg-[#141414] border-white/10 text-neutral-400'
                      }`}
                    >
                      <ShieldCheck className="w-4 h-4 text-[#FF0054] flex-shrink-0 mt-0.5" />
                      <span>
                        Your contact information and project brief are used solely to review your enquiry, schedule your requested consultation call, and prepare a custom scope proposal. We never sell or share client data with third parties.
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Validation / Server Error Banner */}
        {stepError && (
          <div className="mt-4 p-3.5 rounded-xl border border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400 text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{stepError}</span>
            </div>
            <a
              href={`mailto:${STUDIO_CONTACT_EMAIL}`}
              className="underline font-mono uppercase text-[10px] font-bold flex-shrink-0 inline-flex items-center gap-1"
            >
              <Mail className="w-3 h-3" />
              <span>Email</span>
            </a>
          </div>
        )}

        {/* Navigation Footer Buttons */}
        <div className="mt-6 pt-5 border-t border-[#E2DDD5] dark:border-white/10 flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={handleBack}
              className={`px-5 py-3 rounded-full text-xs font-mono uppercase tracking-wider font-bold border inline-flex items-center gap-2 cursor-pointer transition-colors ${
                isLight
                  ? 'bg-white border-[#E2DDD5] text-[#121212] hover:border-[#121212]'
                  : 'bg-[#181818] border-white/15 text-white hover:border-white'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          ) : (
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#7D766D] dark:text-neutral-500">
              {isModal ? '6-Step Project Onboarding' : 'Consultation Before Confirmation'}
            </span>
          )}

          {step < 6 ? (
            <button
              type="button"
              onClick={handleNext}
              className={`px-6 sm:px-7 py-3 rounded-full text-xs font-heading font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer transition-all ${
                isLight
                  ? 'bg-[#121212] text-white hover:bg-[#262626] shadow-sm'
                  : 'bg-[#FF0054] text-white hover:bg-[#e0004a] shadow-lg shadow-[#FF0054]/30'
              }`}
            >
              <span>Continue</span>
              <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 sm:px-8 py-3.5 rounded-full text-xs font-heading font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer transition-all bg-[#FF0054] text-white hover:bg-[#e0004a] shadow-lg shadow-[#FF0054]/30 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <span>{isSubmitting ? 'Submitting Enquiry...' : 'Submit Project Enquiry'}</span>
              <Check className="w-4 h-4 stroke-[2.5]" />
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
