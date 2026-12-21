import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface WhyChooseSectionProps {
  onCollaborate: () => void;
}

interface BenefitItem {
  number: string;
  title: string;
  description: string;
  renderIcon: () => React.ReactNode;
}

const BENEFIT_ITEMS: BenefitItem[] = [
  {
    number: '01',
    title: 'SCALE WITHOUT HIRING',
    description: 'Handle more projects without expanding your in-house team.',
    renderIcon: () => (
      <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5" aria-hidden="true">
        <rect x="3.5" y="7.5" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.6" />
        <rect x="6" y="5" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.6" opacity="0.55" />
        <rect x="8.5" y="2.5" width="12" height="12" rx="2" stroke="#FF0054" strokeWidth="1.6" />
      </svg>
    ),
  },
  {
    number: '02',
    title: 'PROFESSIONAL VIDEO EDITING',
    description: 'Engaging short-form and long-form content, crafted for your audience.',
    renderIcon: () => (
      <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5" aria-hidden="true">
        <line x1="12" y1="3" x2="12" y2="21" stroke="#FF0054" strokeWidth="1.6" strokeLinecap="round" />
        <rect x="3" y="7" width="6.5" height="3.5" rx="1" stroke="currentColor" strokeWidth="1.5" />
        <rect x="14.5" y="7" width="6.5" height="3.5" rx="1" stroke="currentColor" strokeWidth="1.5" />
        <rect x="4.5" y="13.5" width="15" height="3.5" rx="1" stroke="currentColor" strokeWidth="1.5" opacity="0.7" />
      </svg>
    ),
  },
  {
    number: '03',
    title: 'AI VIDEO PRODUCTION',
    description: 'Create cinematic advertisements, product films and AI-powered visuals.',
    renderIcon: () => (
      <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5" aria-hidden="true">
        <rect x="2.5" y="5" width="19" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M12 8.2L13 11L15.8 12L13 13L12 15.8L11 13L8.2 12L11 11L12 8.2Z"
          stroke="#FF0054"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    number: '04',
    title: 'AI-POWERED B-ROLLS',
    description: 'Generate custom visuals for scenes that are difficult or expensive to shoot.',
    renderIcon: () => (
      <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5" aria-hidden="true">
        <rect x="3" y="4.5" width="15" height="11" rx="2" stroke="currentColor" strokeWidth="1.6" />
        <polygon points="9.5,8.2 9.5,11.8 12.8,10" fill="currentColor" />
        <rect x="10" y="11" width="11" height="8.5" rx="2" stroke="#FF0054" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    number: '05',
    title: 'COMPLEX IDEAS, VISUALISED',
    description: 'Turn technical topics and abstract concepts into engaging visual explanations.',
    renderIcon: () => (
      <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5" aria-hidden="true">
        <circle cx="5.5" cy="7.5" r="2" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="5.5" cy="16.5" r="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M7.5 8L11 10.5M7.5 16L11 13.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.65" />
        <rect x="12.5" y="6.5" width="9" height="11" rx="2" stroke="#FF0054" strokeWidth="1.6" />
      </svg>
    ),
  },
  {
    number: '06',
    title: 'WHITE-LABEL PARTNERSHIP',
    description: "We work behind the scenes under your agency's brand.",
    renderIcon: () => (
      <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5" aria-hidden="true">
        <circle cx="9.5" cy="12" r="4.8" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="14.5" cy="12" r="4.8" stroke="#FF0054" strokeWidth="1.6" />
      </svg>
    ),
  },
  {
    number: '07',
    title: 'FLEXIBLE COLLABORATION',
    description: 'Get production support whenever your projects need it.',
    renderIcon: () => (
      <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5" aria-hidden="true">
        <path d="M18 9.5A6.5 6.5 0 0 0 6.5 8.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <polyline points="15.5,9.5 18.5,9.5 18.5,6.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M6 14.5A6.5 6.5 0 0 0 17.5 15.2" stroke="#FF0054" strokeWidth="1.6" strokeLinecap="round" />
        <polyline points="8.5,14.5 5.5,14.5 5.5,17.5" stroke="#FF0054" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
];

export const WhyChooseSection: React.FC<WhyChooseSectionProps> = ({ onCollaborate }) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      id="why-choose-section"
      className={`py-10 sm:py-14 border-b transition-colors duration-200 relative overflow-hidden ${
        isLight
          ? 'bg-[#F7F6F2] border-[#E2DDD5] text-[#121212]'
          : 'bg-[#080808] border-white/10 text-white'
      }`}
    >
      <div className="absolute inset-0 bg-studio-grid opacity-50 pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* SINGLE UNIFIED COMPACT CARD */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className={`rounded-3xl border overflow-hidden shadow-subtle ${
            isLight
              ? 'bg-white border-[#E2DDD5]'
              : 'bg-[#121212] border-white/10'
          }`}
        >
          {/* Card Introduction Header */}
          <div className="p-6 sm:p-8 border-b border-[#E2DDD5] dark:border-white/10 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <span className="block text-[10px] font-mono uppercase tracking-widest font-bold text-[#FF0054]">
                WHY CHOOSE CLIPSLAB MEDIA?
              </span>

              <h2 className="font-heading font-extrabold text-2xl sm:text-4xl tracking-tight leading-[1.06] uppercase">
                Your Creative{' '}
                <span className="font-editorial-serif italic font-normal lowercase tracking-normal text-[#FF0054]">
                  production
                </span>{' '}
                Partner<span className="text-[#FF0054]">.</span>
              </h2>
            </div>

            <p
              className={`max-w-md text-xs sm:text-sm leading-relaxed ${
                isLight ? 'text-[#5E5A53]' : 'text-neutral-300'
              }`}
            >
              We help agencies and brands create more, scale faster and bring ambitious creative ideas to life through professional editing and AI-powered video production.
            </p>
          </div>

          {/* Compact 7-Item Grid Inside the Same Card (3 + 3 + 1 Wide) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {BENEFIT_ITEMS.map((item, idx) => {
              const isWide = item.number === '07';
              return (
                <div
                  key={item.number}
                  className={`group p-4 sm:p-5 border-b border-[#E2DDD5]/70 dark:border-white/10 transition-colors duration-200 ${
                    isWide
                      ? 'sm:col-span-2 lg:col-span-3'
                      : idx % 3 !== 2
                      ? 'lg:border-r'
                      : ''
                  } ${
                    !isWide && idx % 2 === 0 ? 'sm:border-r lg:border-r-0' : ''
                  } ${
                    isLight
                      ? 'hover:bg-[#FAF9F6]'
                      : 'hover:bg-[#171717]'
                  }`}
                >
                  <div
                    className={`flex gap-3.5 ${
                      isWide
                        ? 'flex-col sm:flex-row sm:items-center sm:justify-between'
                        : 'items-start'
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      {/* Compact Icon + Number */}
                      <div
                        className={`w-9 h-9 rounded-xl border flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:scale-105 ${
                          isLight
                            ? 'bg-[#F7F6F2] border-[#E2DDD5] text-[#121212]'
                            : 'bg-[#181818] border-white/10 text-white'
                        }`}
                      >
                        {item.renderIcon()}
                      </div>

                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono font-bold text-[#FF0054] transition-transform duration-200 group-hover:translate-x-0.5">
                            {item.number}
                          </span>
                          <h3 className="font-heading font-extrabold text-xs sm:text-sm uppercase tracking-tight group-hover:text-[#FF0054] transition-colors">
                            {item.title}
                          </h3>
                        </div>
                        <p
                          className={`text-xs leading-relaxed ${
                            isLight ? 'text-[#5E5A53]' : 'text-neutral-400'
                          }`}
                        >
                          {item.description}
                        </p>
                      </div>
                    </div>

                    {isWide && (
                      <span
                        className={`text-[10px] font-mono uppercase tracking-wider px-3 py-1 rounded-full border flex-shrink-0 w-fit ${
                          isLight
                            ? 'bg-[#F7F6F2] border-[#E2DDD5] text-[#3E3A33]'
                            : 'bg-[#181818] border-white/10 text-neutral-300'
                        }`}
                      >
                        Editing + AI Production + Storytelling
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Closing CTA Footer Strip Inside the Same Card */}
          <div
            className={`p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              isLight ? 'bg-[#121212] text-white' : 'bg-[#161616] text-white'
            }`}
          >
            <div className="space-y-1">
              <h3 className="font-heading font-extrabold text-lg sm:text-xl uppercase tracking-tight">
                You Bring the Clients. We Bring the Creative Power<span className="text-[#FF0054]">.</span>
              </h3>
              <p className="text-xs sm:text-sm text-neutral-300">
                Let&apos;s make your next creative project happen.
              </p>
            </div>

            <button
              type="button"
              onClick={onCollaborate}
              className="w-full sm:w-auto px-6 py-3 rounded-full text-xs font-heading font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer transition-all bg-[#FF0054] text-white hover:bg-[#e0004a] flex-shrink-0"
            >
              <span>LET&apos;S COLLABORATE</span>
              <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
