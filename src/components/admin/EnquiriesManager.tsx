import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  RefreshCw,
  Mail,
  Phone,
  MessageCircle,
  Calendar,
  CheckCircle2,
  Archive,
  ArchiveRestore,
  Trash2,
  ExternalLink,
  Save,
  Clock,
  Briefcase,
  Globe,
  FileText,
  Sparkles,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { ENQUIRY_STATUSES } from '../../data/bookingConfig';
import { EnquiryStatus, ProjectEnquiry } from '../../types/booking';
import {
  buildGoogleCalendarUrl,
  buildWhatsAppLink,
  deleteEnquiry,
  fetchEnquiries,
  updateEnquiry,
} from '../../services/bookingService';

interface EnquiriesManagerProps {
  token: string;
  onUnauthorized: () => void;
  onToast: (msg: string) => void;
  refreshSignal?: number;
  focusEnquiryId?: string | null;
  onClearUnread?: () => void;
}

const SERVICE_FILTERS = [
  'All',
  'Short-Form Video Editing',
  'Long-Form Video Editing',
  'AI Ad Production',
];

function getStatusBadgeStyle(status: EnquiryStatus): string {
  switch (status) {
    case 'New Enquiry':
      return 'bg-[#FF0054] text-white';
    case 'Contact Pending':
    case 'Call Scheduled':
      return 'bg-amber-500/15 text-amber-500 border border-amber-500/30';
    case 'Discussion Completed':
    case 'Proposal Sent':
    case 'Awaiting Client Approval':
      return 'bg-blue-500/15 text-blue-400 border border-blue-500/30';
    case 'Project Confirmed':
    case 'In Production':
    case 'Review':
      return 'bg-purple-500/15 text-purple-400 border border-purple-500/30';
    case 'Delivered':
      return 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30';
    case 'Closed':
    case 'Not Proceeding':
    default:
      return 'bg-neutral-500/15 text-neutral-400 border border-neutral-500/30';
  }
}

export const EnquiriesManager: React.FC<EnquiriesManagerProps> = ({
  token,
  onUnauthorized,
  onToast,
  refreshSignal = 0,
  focusEnquiryId = null,
  onClearUnread,
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const [enquiries, setEnquiries] = useState<ProjectEnquiry[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [serviceFilter, setServiceFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showArchived, setShowArchived] = useState<'0' | '1'>('0');

  // Detail editor local state
  const [editStatus, setEditStatus] = useState<EnquiryStatus>('New Enquiry');
  const [editNotes, setEditNotes] = useState<string>('');
  const [editPricing, setEditPricing] = useState<string>('');
  const [editDeliveryDate, setEditDeliveryDate] = useState<string>('');
  const [editConsultationDone, setEditConsultationDone] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const loadEnquiries = useCallback(async (silent = false) => {
    if (!token) return;
    if (!silent) {
      setIsLoading(true);
      setErrorMsg(null);
    }
    const res = await fetchEnquiries(token, {
      service: serviceFilter,
      status: statusFilter,
      search: searchQuery,
      archived: showArchived,
    });
    if (!silent) {
      setIsLoading(false);
    }

    if (res.unauthorized) {
      onUnauthorized();
      return;
    }

    if (!res.success) {
      if (!silent) {
        setErrorMsg(res.error || 'Could not load enquiries.');
      }
      return;
    }

    setEnquiries(res.enquiries);
    if (res.enquiries.length > 0) {
      setSelectedId((prev) =>
        prev && res.enquiries.some((e) => e.id === prev) ? prev : res.enquiries[0].id
      );
    } else {
      setSelectedId(null);
    }
  }, [token, serviceFilter, statusFilter, searchQuery, showArchived, onUnauthorized]);

  useEffect(() => {
    loadEnquiries(false);
  }, [loadEnquiries]);

  useEffect(() => {
    if (refreshSignal > 0) {
      loadEnquiries(true);
    }
  }, [refreshSignal, loadEnquiries]);

  useEffect(() => {
    if (focusEnquiryId) {
      setSelectedId(focusEnquiryId);
      onClearUnread?.();
    }
  }, [focusEnquiryId, onClearUnread]);

  const selectedEnquiry = enquiries.find((e) => e.id === selectedId) || null;

  useEffect(() => {
    if (selectedEnquiry) {
      setEditStatus(selectedEnquiry.status);
      setEditNotes(selectedEnquiry.consultation_notes || '');
      setEditPricing(selectedEnquiry.proposed_pricing || '');
      setEditDeliveryDate(selectedEnquiry.estimated_delivery_date || '');
      setEditConsultationDone(Boolean(selectedEnquiry.consultation_completed));
    }
  }, [selectedEnquiry]);

  const handleSaveDetails = async () => {
    if (!selectedEnquiry) return;
    setIsSaving(true);
    const res = await updateEnquiry(token, {
      id: selectedEnquiry.id,
      status: editStatus,
      consultation_notes: editNotes,
      proposed_pricing: editPricing,
      estimated_delivery_date: editDeliveryDate,
      consultation_completed: editConsultationDone,
    });
    setIsSaving(false);

    if (!res.success || !res.enquiry) {
      onToast(`⚠️ ${res.error || 'Failed to update enquiry'}`);
      return;
    }

    setEnquiries((prev) => prev.map((e) => (e.id === res.enquiry!.id ? res.enquiry! : e)));
    onToast(`✅ Saved updates for ${res.enquiry.id}`);
  };

  const handleQuickPatch = async (
    id: string,
    patch: Parameters<typeof updateEnquiry>[1],
    toastText: string
  ) => {
    const res = await updateEnquiry(token, patch);
    if (!res.success || !res.enquiry) {
      onToast(`⚠️ ${res.error || 'Update failed'}`);
      return;
    }
    onToast(toastText);
    if (patch.archived !== undefined) {
      await loadEnquiries();
    } else {
      setEnquiries((prev) => prev.map((e) => (e.id === res.enquiry!.id ? res.enquiry! : e)));
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(`Permanently delete enquiry ${id}? This cannot be undone.`)) return;
    const res = await deleteEnquiry(token, id);
    if (!res.success) {
      onToast(`⚠️ ${res.error || 'Delete failed'}`);
      return;
    }
    onToast(`🗑️ Deleted enquiry ${id}`);
    await loadEnquiries();
  };

  const inputClass = `w-full px-3.5 py-2.5 text-xs font-sans rounded-xl border outline-none transition-colors ${
    isLight
      ? 'bg-[#F7F6F2] border-[#E2DDD5] text-[#121212] focus:border-[#121212]'
      : 'bg-[#1A1A1A] border-white/10 text-white focus:border-[#FF0054]'
  }`;

  return (
    <div className="space-y-6">
      {/* Filter & Search Toolbar */}
      <div
        className={`p-4 sm:p-5 rounded-3xl border space-y-4 ${
          isLight ? 'bg-white border-[#E2DDD5]' : 'bg-[#121212] border-white/10'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by customer name, email, brand, or ID..."
              className={`w-full pl-10 pr-4 py-2.5 rounded-full text-xs font-mono border outline-none ${
                isLight
                  ? 'bg-[#F7F6F2] border-[#E2DDD5] focus:border-[#121212]'
                  : 'bg-[#181818] border-white/10 text-white focus:border-[#FF0054]'
              }`}
            />
          </div>

          {/* Right Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={`px-3.5 py-2 rounded-full text-xs font-mono border outline-none cursor-pointer ${
                isLight
                  ? 'bg-[#F7F6F2] border-[#E2DDD5] text-[#121212]'
                  : 'bg-[#181818] border-white/10 text-white'
              }`}
            >
              <option value="All">All Statuses</option>
              {ENQUIRY_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowArchived((v) => (v === '0' ? '1' : '0'))}
              className={`px-4 py-2 rounded-full text-xs font-mono uppercase font-bold border inline-flex items-center gap-1.5 cursor-pointer ${
                showArchived === '1'
                  ? 'bg-[#FF0054] text-white border-[#FF0054]'
                  : isLight
                  ? 'bg-[#F7F6F2] border-[#E2DDD5] text-[#121212]'
                  : 'bg-[#181818] border-white/10 text-neutral-300'
              }`}
            >
              <Archive className="w-3.5 h-3.5" />
              <span>{showArchived === '1' ? 'Viewing Archived' : 'Active Pipeline'}</span>
            </button>

            <button
              type="button"
              onClick={() => loadEnquiries(false)}
              className={`p-2.5 rounded-full border cursor-pointer transition-colors ${
                isLight
                  ? 'bg-[#F7F6F2] border-[#E2DDD5] hover:border-[#121212]'
                  : 'bg-[#181818] border-white/10 hover:border-white/30'
              }`}
              title="Refresh enquiries"
              aria-label="Refresh enquiries"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Service Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#E2DDD5]/60 dark:border-white/10">
          {SERVICE_FILTERS.map((svc) => {
            const active = serviceFilter === svc;
            return (
              <button
                key={svc}
                type="button"
                onClick={() => setServiceFilter(svc)}
                className={`px-3.5 py-1.5 rounded-full text-[11px] font-mono uppercase font-bold cursor-pointer transition-colors ${
                  active
                    ? isLight
                      ? 'bg-[#121212] text-white'
                      : 'bg-[#FF0054] text-white'
                    : isLight
                    ? 'bg-[#F7F6F2] text-[#5E5A53] hover:text-[#121212]'
                    : 'bg-[#181818] text-neutral-400 hover:text-white'
                }`}
              >
                {svc}
              </button>
            );
          })}
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl border border-red-500/40 bg-red-500/10 text-red-500 text-xs font-mono">
          {errorMsg}
        </div>
      )}

      {/* Main Split View: Enquiries List (Left) + Full Brief & Controls (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left List */}
        <div className="lg:col-span-5 space-y-3">
          {isLoading ? (
            <div className="p-8 rounded-3xl border border-dashed border-[#E2DDD5] dark:border-white/15 text-center text-xs font-mono text-neutral-400">
              Loading project enquiries...
            </div>
          ) : enquiries.length === 0 ? (
            <div
              className={`p-10 rounded-3xl border border-dashed text-center space-y-2 ${
                isLight ? 'bg-white/60 border-[#E2DDD5]' : 'bg-[#121212] border-white/15'
              }`}
            >
              <Sparkles className="w-8 h-8 mx-auto text-[#FF0054]" />
              <p className="font-heading font-bold uppercase text-sm">
                {showArchived === '1' ? 'No archived enquiries' : 'No matching enquiries yet'}
              </p>
              <p className="text-xs font-mono text-neutral-400">
                Incoming project bookings submitted from the website will appear here.
              </p>
            </div>
          ) : (
            enquiries.map((item) => {
              const isSelected = item.id === selectedId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full text-left p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer space-y-2.5 ${
                    isSelected
                      ? isLight
                        ? 'bg-white border-[#121212] ring-1 ring-[#121212] shadow-md'
                        : 'bg-[#161616] border-[#FF0054] ring-1 ring-[#FF0054]/40'
                      : isLight
                      ? 'bg-white border-[#E2DDD5] hover:border-[#121212]/50'
                      : 'bg-[#121212] border-white/10 hover:border-white/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono font-bold text-[#FF0054]">
                      {item.id}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase ${getStatusBadgeStyle(
                        item.status
                      )}`}
                    >
                      {item.status}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-heading font-extrabold text-sm sm:text-base uppercase tracking-tight">
                      {item.full_name}
                      {item.company_name ? ` — ${item.company_name}` : ''}
                    </h3>
                    <p className="text-xs font-mono text-[#5E5A53] dark:text-neutral-400 mt-0.5">
                      {item.service_type}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[#7D766D] dark:text-neutral-400 pt-1 border-t border-[#E2DDD5]/50 dark:border-white/10">
                    <span>{item.budget}</span>
                    <span>{new Date(item.created_at).toLocaleDateString()}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right Detail Panel */}
        <div className="lg:col-span-7">
          {selectedEnquiry ? (
            <div
              className={`p-6 sm:p-7 rounded-3xl border space-y-6 ${
                isLight ? 'bg-white border-[#E2DDD5]' : 'bg-[#121212] border-white/10'
              }`}
            >
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#E2DDD5] dark:border-white/10">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-xs font-mono font-bold text-[#FF0054]">
                      {selectedEnquiry.id}
                    </span>
                    <span className="text-xs font-mono text-neutral-400">•</span>
                    <span className="text-xs font-mono text-neutral-400">
                      {new Date(selectedEnquiry.created_at).toLocaleString()}
                    </span>
                  </div>
                  <h2 className="font-heading font-extrabold text-xl sm:text-2xl uppercase tracking-tight">
                    {selectedEnquiry.full_name}
                  </h2>
                  <p className="text-xs font-mono uppercase tracking-wider text-[#5E5A53] dark:text-neutral-400 mt-0.5">
                    {selectedEnquiry.client_type}
                    {selectedEnquiry.company_name ? ` • ${selectedEnquiry.company_name}` : ''}
                  </p>
                </div>

                {/* Direct Contact Action Buttons */}
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={buildWhatsAppLink(
                      selectedEnquiry.phone,
                      `Hi ${selectedEnquiry.full_name}, this is ClipsLab Media following up on your ${selectedEnquiry.service_type} enquiry (${selectedEnquiry.id}).`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-2 rounded-full text-[11px] font-mono uppercase font-bold bg-emerald-600 text-white hover:bg-emerald-700 inline-flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>

                  <a
                    href={`mailto:${selectedEnquiry.email}?subject=${encodeURIComponent(
                      `ClipsLab Media — Regarding Your Enquiry (${selectedEnquiry.id})`
                    )}`}
                    className={`px-3.5 py-2 rounded-full text-[11px] font-mono uppercase font-bold border inline-flex items-center gap-1.5 ${
                      isLight
                        ? 'border-[#E2DDD5] hover:border-[#121212]'
                        : 'border-white/15 hover:border-white/40'
                    }`}
                  >
                    <Mail className="w-3.5 h-3.5 text-[#FF0054]" />
                    <span>Email</span>
                  </a>

                  <a
                    href={buildGoogleCalendarUrl(selectedEnquiry)}
                    target="_blank"
                    rel="noreferrer"
                    className={`px-3.5 py-2 rounded-full text-[11px] font-mono uppercase font-bold border inline-flex items-center gap-1.5 ${
                      isLight
                        ? 'border-[#E2DDD5] hover:border-[#121212]'
                        : 'border-white/15 hover:border-white/40'
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#638AFF]" />
                    <span>Calendar</span>
                  </a>
                </div>
              </div>

              {/* Client & Consultation Snapshot */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className={`p-3.5 rounded-2xl border ${isLight ? 'bg-[#F7F6F2] border-[#E2DDD5]' : 'bg-[#181818] border-white/10'}`}>
                  <span className="text-[10px] font-mono uppercase text-neutral-400 flex items-center gap-1 mb-1">
                    <Mail className="w-3 h-3 text-[#FF0054]" /> Email & Phone
                  </span>
                  <p className="font-mono font-bold break-all">{selectedEnquiry.email}</p>
                  <p className="font-mono mt-0.5 flex items-center gap-1">
                    <Phone className="w-3 h-3 text-[#FF0054]" />
                    {selectedEnquiry.phone}
                  </p>
                </div>

                <div className={`p-3.5 rounded-2xl border ${isLight ? 'bg-[#F7F6F2] border-[#E2DDD5]' : 'bg-[#181818] border-white/10'}`}>
                  <span className="text-[10px] font-mono uppercase text-neutral-400 flex items-center gap-1 mb-1">
                    <Clock className="w-3 h-3 text-[#FF0054]" /> Consultation Request
                  </span>
                  <p className="font-heading font-bold">{selectedEnquiry.consultation_method}</p>
                  <p className="font-mono mt-0.5 text-[#5E5A53] dark:text-neutral-400">
                    {selectedEnquiry.preferred_date || 'Date flexible'} •{' '}
                    {selectedEnquiry.preferred_time || 'Time flexible'}
                  </p>
                </div>

                <div className={`p-3.5 rounded-2xl border ${isLight ? 'bg-[#F7F6F2] border-[#E2DDD5]' : 'bg-[#181818] border-white/10'}`}>
                  <span className="text-[10px] font-mono uppercase text-neutral-400 flex items-center gap-1 mb-1">
                    <Briefcase className="w-3 h-3 text-[#FF0054]" /> Service, Budget & Timeline
                  </span>
                  <p className="font-heading font-bold text-[#FF0054]">{selectedEnquiry.service_type}</p>
                  <p className="font-mono mt-0.5">
                    {selectedEnquiry.budget} • {selectedEnquiry.deadline}
                  </p>
                </div>

                <div className={`p-3.5 rounded-2xl border ${isLight ? 'bg-[#F7F6F2] border-[#E2DDD5]' : 'bg-[#181818] border-white/10'}`}>
                  <span className="text-[10px] font-mono uppercase text-neutral-400 flex items-center gap-1 mb-1">
                    <Globe className="w-3 h-3 text-[#FF0054]" /> Website / Profile
                  </span>
                  {selectedEnquiry.website ? (
                    <a
                      href={selectedEnquiry.website}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono underline text-[#FF0054] inline-flex items-center gap-1 break-all"
                    >
                      <span>{selectedEnquiry.website}</span>
                      <ExternalLink className="w-3 h-3 flex-shrink-0" />
                    </a>
                  ) : (
                    <p className="font-mono text-neutral-400">Not provided</p>
                  )}
                </div>
              </div>

              {/* Dynamic Service Requirements */}
              <div className={`p-4 rounded-2xl border space-y-2.5 ${isLight ? 'bg-[#FAF9F6] border-[#E2DDD5]' : 'bg-[#161616] border-white/10'}`}>
                <span className="text-[10px] font-mono uppercase tracking-widest font-bold text-[#FF0054] flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  <span>Service-Specific Project Brief</span>
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  {Object.entries(selectedEnquiry.project_requirements || {}).map(([key, val]) => {
                    const text = Array.isArray(val) ? val.join(', ') : String(val || '');
                    if (!text) return null;
                    return (
                      <div key={key}>
                        <span className="text-[10px] font-mono uppercase text-neutral-400 block">
                          {key.replace(/_/g, ' ')}
                        </span>
                        <span className="font-medium">{text}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-[#E2DDD5]/60 dark:border-white/10 space-y-1">
                  <span className="text-[10px] font-mono uppercase text-neutral-400 block">
                    Project Description
                  </span>
                  <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap">
                    {selectedEnquiry.project_description}
                  </p>
                </div>

                {selectedEnquiry.reference_links && (
                  <div className="pt-2 border-t border-[#E2DDD5]/60 dark:border-white/10">
                    <span className="text-[10px] font-mono uppercase text-neutral-400 block">
                      Reference Links
                    </span>
                    <p className="text-xs font-mono break-all whitespace-pre-wrap">
                      {selectedEnquiry.reference_links}
                    </p>
                  </div>
                )}
              </div>

              {/* Agency Management & Onboarding Controls */}
              <div className="space-y-4 pt-2 border-t border-[#E2DDD5] dark:border-white/10">
                <span className="text-[11px] font-mono uppercase tracking-widest font-bold text-[#FF0054] block">
                  Agency Workflow & Onboarding Management
                </span>

                {/* Quick Action Pills */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleQuickPatch(
                        selectedEnquiry.id,
                        { id: selectedEnquiry.id, consultation_completed: true, status: 'Discussion Completed' },
                        '✅ Marked consultation as completed'
                      )
                    }
                    className="px-3 py-1.5 rounded-full text-[11px] font-mono uppercase font-bold border border-blue-500/40 text-blue-400 hover:bg-blue-500/10 cursor-pointer inline-flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Consultation Done</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleQuickPatch(
                        selectedEnquiry.id,
                        { id: selectedEnquiry.id, status: 'Project Confirmed' },
                        '✅ Project marked as Confirmed'
                      )
                    }
                    className="px-3 py-1.5 rounded-full text-[11px] font-mono uppercase font-bold border border-purple-500/40 text-purple-400 hover:bg-purple-500/10 cursor-pointer"
                  >
                    Confirm Project
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleQuickPatch(
                        selectedEnquiry.id,
                        { id: selectedEnquiry.id, status: 'In Production' },
                        '🎬 Project moved to In Production'
                      )
                    }
                    className="px-3 py-1.5 rounded-full text-[11px] font-mono uppercase font-bold border border-[#FF0054]/40 text-[#FF0054] hover:bg-[#FF0054]/10 cursor-pointer"
                  >
                    Start Production
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleQuickPatch(
                        selectedEnquiry.id,
                        { id: selectedEnquiry.id, status: 'Delivered' },
                        '🚀 Project marked as Delivered'
                      )
                    }
                    className="px-3 py-1.5 rounded-full text-[11px] font-mono uppercase font-bold border border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/10 cursor-pointer"
                  >
                    Mark Delivered
                  </button>
                </div>

                {/* Editable CRM Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-mono uppercase font-bold mb-1">
                      Workflow Status
                    </label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as EnquiryStatus)}
                      className={inputClass}
                    >
                      {ENQUIRY_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono uppercase font-bold mb-1">
                      Proposed Pricing
                    </label>
                    <input
                      type="text"
                      value={editPricing}
                      onChange={(e) => setEditPricing(e.target.value)}
                      placeholder="e.g. ₹25,000 + GST"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono uppercase font-bold mb-1">
                      Est. Delivery Date
                    </label>
                    <input
                      type="date"
                      value={editDeliveryDate}
                      onChange={(e) => setEditDeliveryDate(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-mono uppercase font-bold mb-1">
                    Consultation Notes
                  </label>
                  <textarea
                    rows={3}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Record call notes, scope revisions, asset links, or client feedback..."
                    className={`${inputClass} resize-none`}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickPatch(
                          selectedEnquiry.id,
                          { id: selectedEnquiry.id, archived: !selectedEnquiry.archived },
                          selectedEnquiry.archived ? 'Restored to active pipeline' : 'Enquiry archived'
                        )
                      }
                      className={`px-4 py-2.5 rounded-full text-xs font-mono uppercase font-bold border inline-flex items-center gap-1.5 cursor-pointer ${
                        isLight ? 'border-[#E2DDD5] hover:border-[#121212]' : 'border-white/15 hover:border-white/40'
                      }`}
                    >
                      {selectedEnquiry.archived ? (
                        <>
                          <ArchiveRestore className="w-3.5 h-3.5" />
                          <span>Restore</span>
                        </>
                      ) : (
                        <>
                          <Archive className="w-3.5 h-3.5" />
                          <span>Archive</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(selectedEnquiry.id)}
                      className="px-4 py-2.5 rounded-full text-xs font-mono uppercase font-bold border border-red-500/30 text-red-500 hover:bg-red-500/10 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveDetails}
                    disabled={isSaving}
                    className="px-6 py-2.5 rounded-full text-xs font-heading font-bold uppercase tracking-wider bg-[#FF0054] text-white hover:bg-[#e0004a] inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 shadow-md shadow-[#FF0054]/25"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div
              className={`p-12 rounded-3xl border border-dashed text-center text-xs font-mono text-neutral-400 ${
                isLight ? 'bg-white/60 border-[#E2DDD5]' : 'bg-[#121212] border-white/15'
              }`}
            >
              Select an enquiry on the left to review the project brief and manage its onboarding status.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
