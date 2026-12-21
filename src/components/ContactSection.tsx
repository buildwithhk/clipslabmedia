import React, { useState } from 'react';
import { Mail, ArrowUpRight, Copy, Check, Smartphone, Film, Sparkles, Calendar } from 'lucide-react';
import { InstagramIcon, LinkedinIcon, YoutubeIcon } from './SocialIcons';
import { useTheme } from '../context/ThemeContext';
import { STUDIO_CONTACT_EMAIL } from '../config/contact';
import { openDirectEmail } from '../utils/emailUtils';

interface ContactSectionProps {
  onStartProject?: (serviceName?: string) => void;
}

export const ContactSection: React.FC<ContactSectionProps> = ({ onStartProject }) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const [copiedEmail, setCopiedEmail] = useState(false);

  const directEmail = STUDIO_CONTACT_EMAIL;

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(directEmail);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2500);
  };

  const quickServices = [
    {
      label: 'Short-Form Video Editing',
      sub: 'Reels, Shorts & Clips',
      icon: Smartphone,
    },
    {
      label: 'Long-Form Video Editing',
      sub: 'YouTube, Docs & Podcasts',
      icon: Film,
    },
    {
      label: 'AI Ad Production',
      sub: 'AI Commercials & Product Ads',
      icon: Sparkles,
    },
  ];

  return (
    <section
      id="contact-section"
      className={`py-8 sm:py-10 lg:py-12 border-b transition-colors duration-200 relative ${
        isLight ? 'bg-[#EFECE6] border-[#E2DDD5] text-[#121212]' : 'bg-[#0A0A0A] border-white/10 text-white'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="mb-5 sm:mb-6">
          <h2 className="font-heading font-extrabold text-3xl sm:text-5xl lg:text-6xl tracking-tight leading-[1.05] uppercase">
            HAVE A PROJECT{' '}
            <span className="font-editorial-serif italic font-normal lowercase tracking-normal text-[#FF0054]">
              in mind
            </span>
            <span className="text-[#FF0054]">?</span>
          </h2>
        </div>

        {/* 2-Column Grid: Start a Project Card + Direct Links (Height-aligned on both sides) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          
          {/* Left Column: Interactive Start a Project Card */}
          <div className="lg:col-span-7 flex flex-col">
            <div
              className={`p-6 sm:p-9 rounded-3xl border shadow-film transition-colors flex-1 flex flex-col justify-between gap-6 ${
                isLight ? 'bg-white border-[#E2DDD5]' : 'bg-[#121212] border-white/10'
              }`}
            >
              <div className="space-y-3">
                <h3 className="font-heading font-extrabold text-2xl sm:text-4xl uppercase tracking-tight leading-tight">
                  START A{' '}
                  <span className="font-editorial-serif italic font-normal lowercase text-[#FF0054]">
                    project
                  </span>
                  <span className="text-[#FF0054]">.</span>
                </h3>

                <p className={`text-xs sm:text-sm md:text-base leading-relaxed max-w-xl ${isLight ? 'text-[#5E5A53]' : 'text-neutral-300'}`}>
                  Choose a service below or launch the project enquiry form to share your video requirements, budget, timeline, and preferred consultation call time.
                </p>

                {/* Quick Service Select Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  {quickServices.map((svc) => {
                    const IconComp = svc.icon;
                    return (
                      <button
                        key={svc.label}
                        type="button"
                        onClick={() => onStartProject && onStartProject(svc.label)}
                        className={`group p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                          isLight
                            ? 'bg-[#F7F6F2] border-[#E2DDD5] hover:border-[#121212] hover:bg-white'
                            : 'bg-[#181818] border-white/10 hover:border-[#FF0054]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <IconComp className="w-4 h-4 text-[#FF0054]" />
                          <ArrowUpRight className="w-3.5 h-3.5 opacity-50 group-hover:opacity-100 group-hover:text-[#FF0054] transition-all" />
                        </div>
                        <div>
                          <span className="font-heading font-bold text-xs uppercase tracking-tight block leading-snug">
                            {svc.label}
                          </span>
                          <span className={`text-[10px] font-mono block mt-1 ${isLight ? 'text-[#5E5A53]' : 'text-neutral-400'}`}>
                            {svc.sub}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Card Bottom CTA */}
              <div className="pt-5 border-t border-[#E2DDD5]/70 dark:border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-xs font-mono text-[#5E5A53] dark:text-neutral-400">
                  <Calendar className="w-4 h-4 text-[#FF0054] flex-shrink-0" />
                  <span>Consultation request included • Reviewed within 1 business day</span>
                </div>

                <button
                  type="button"
                  onClick={() => onStartProject && onStartProject('')}
                  className={`px-7 py-3.5 rounded-full text-xs font-heading font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer transition-all flex-shrink-0 ${
                    isLight
                      ? 'bg-[#121212] text-white hover:bg-[#262626] shadow-md'
                      : 'bg-[#FF0054] text-white hover:bg-[#e0004a] shadow-lg shadow-[#FF0054]/30'
                  }`}
                >
                  <span>Start a Project</span>
                  <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Direct Founder Contacts (Height-aligned with Left Form Card) */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-4">
            
            {/* Direct Email Card */}
            <div
              className={`p-6 sm:p-7 rounded-3xl border transition-colors flex flex-col justify-between ${
                isLight ? 'bg-white border-[#E2DDD5]' : 'bg-[#141414] border-white/10'
              }`}
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-[#FF0054]/10 text-[#FF0054] flex items-center justify-center flex-shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-widest text-[#5E5A53] dark:text-neutral-400 font-bold">
                    Direct Email
                  </p>
                  <p className="font-heading font-bold text-base sm:text-lg">
                    {directEmail}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1.5">
                <button
                  type="button"
                  onClick={() => openDirectEmail(directEmail)}
                  className={`flex-1 py-2.5 px-4 rounded-full text-xs font-mono uppercase font-bold text-center border transition-all cursor-pointer ${
                    isLight
                      ? 'bg-[#121212] text-white hover:bg-[#262626] shadow-xs'
                      : 'bg-[#FF0054] text-white hover:bg-[#e0004a] shadow-lg shadow-[#FF0054]/30'
                  }`}
                >
                  Send Direct Email
                </button>

                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="p-2.5 rounded-full border border-[#E2DDD5] dark:border-white/10 hover:bg-neutral-100 dark:hover:bg-white/10 cursor-pointer transition-colors"
                  title="Copy email address"
                  aria-label="Copy email address"
                >
                  {copiedEmail ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Social Channels */}
            <div
              className={`p-6 sm:p-7 rounded-3xl border transition-colors flex-1 flex flex-col justify-between ${
                isLight ? 'bg-white border-[#E2DDD5]' : 'bg-[#141414] border-white/10'
              }`}
            >
              <div>
                <p className="text-[10px] font-mono uppercase tracking-widest text-[#5E5A53] dark:text-neutral-400 mb-3.5 font-bold">
                  Agency Channels
                </p>

                <div className="space-y-2.5">
                  <a
                    href="https://instagram.com/clipslab.media"
                    target="_blank"
                    rel="noreferrer"
                    className={`flex items-center justify-between p-3 rounded-2xl border transition-colors ${
                      isLight ? 'bg-[#F7F6F2] border-[#E2DDD5] hover:border-[#121212]' : 'bg-[#181818] border-white/10 hover:border-white/40'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <InstagramIcon className="w-4 h-4 text-[#FF0054]" />
                      <span className="text-xs font-mono uppercase font-bold">Instagram</span>
                    </div>
                    <span className="text-xs font-mono text-[#5E5A53] dark:text-neutral-400 flex items-center gap-1">
                      @clipslab.media
                      <ArrowUpRight className="w-3 h-3" />
                    </span>
                  </a>

                  <a
                    href="https://linkedin.com/in/clipslabmedia"
                    target="_blank"
                    rel="noreferrer"
                    className={`flex items-center justify-between p-3 rounded-2xl border transition-colors ${
                      isLight ? 'bg-[#F7F6F2] border-[#E2DDD5] hover:border-[#121212]' : 'bg-[#181818] border-white/10 hover:border-white/40'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <LinkedinIcon className="w-4 h-4 text-[#638AFF]" />
                      <span className="text-xs font-mono uppercase font-bold">LinkedIn</span>
                    </div>
                    <span className="text-xs font-mono text-[#5E5A53] dark:text-neutral-400 flex items-center gap-1">
                      in/clipslabmedia
                      <ArrowUpRight className="w-3 h-3" />
                    </span>
                  </a>

                  <a
                    href="https://youtube.com/@harsh.aifmve?si=9m6ZnokUic9S8U4f"
                    target="_blank"
                    rel="noreferrer"
                    className={`flex items-center justify-between p-3 rounded-2xl border transition-colors ${
                      isLight ? 'bg-[#F7F6F2] border-[#E2DDD5] hover:border-[#121212]' : 'bg-[#181818] border-white/10 hover:border-white/40'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <YoutubeIcon className="w-4 h-4 text-red-500" />
                      <span className="text-xs font-mono uppercase font-bold">YouTube</span>
                    </div>
                    <span className="text-xs font-mono text-[#5E5A53] dark:text-neutral-400 flex items-center gap-1">
                      @harsh.aifmve
                      <ArrowUpRight className="w-3 h-3" />
                    </span>
                  </a>
                </div>
              </div>
            </div>

          </div>

        </div>
      </div>
    </section>
  );
};
