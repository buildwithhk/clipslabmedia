import React, { useEffect } from 'react';
import { ArrowUpRight, Sparkles, Film, Smartphone, Check } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { SERVICES_DATA } from '../data/services';

interface ServicesPageProps {
  onStartProject: (serviceName?: string) => void;
  focusedServiceId?: string;
}

const iconMap: Record<string, React.ReactNode> = {
  Smartphone: <Smartphone className="w-5 h-5 text-[#FF0054]" />,
  Film: <Film className="w-5 h-5 text-[#638AFF]" />,
  Sparkles: <Sparkles className="w-5 h-5 text-[#FF0054]" />,
};

export const ServicesPage: React.FC<ServicesPageProps> = ({
  onStartProject,
  focusedServiceId,
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  useEffect(() => {
    if (focusedServiceId) {
      const el = document.getElementById(`service-detail-${focusedServiceId}`);
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 100);
      }
    }
  }, [focusedServiceId]);

  return (
    <div
      className={`w-full transition-colors duration-200 pt-8 sm:pt-12 pb-14 sm:pb-16 ${
        isLight ? 'bg-[#F7F6F2] text-[#121212]' : 'bg-[#080808] text-white'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="max-w-3xl mb-7 sm:mb-9">
          <h1 className="font-heading font-extrabold text-3xl sm:text-5xl md:text-6xl tracking-tight leading-[1.02] uppercase mb-4">
            CREATIVE PRODUCTION{' '}
            <span className="font-editorial-serif italic font-normal lowercase tracking-normal text-[#FF0054]">
              services
            </span>
            <span className="text-[#FF0054]">.</span>
          </h1>

          <p
            className={`text-sm sm:text-base md:text-lg leading-relaxed ${
              isLight ? 'text-[#5E5A53]' : 'text-neutral-400'
            }`}
          >
            Creative production built for the way people watch today — spanning high-retention short-form editing, cinematic long-form storytelling, and AI-powered ad production.
          </p>
        </div>

        {/* 3 Core Services */}
        <div className="space-y-6 sm:space-y-8 mb-12 sm:mb-16">
          {SERVICES_DATA.map((service) => {
            const isFocused = focusedServiceId === service.id;

            return (
              <div
                key={service.id}
                id={`service-detail-${service.id}`}
                className={`p-6 sm:p-10 rounded-3xl border transition-all duration-300 ${
                  isFocused
                    ? isLight
                      ? 'bg-white border-[#FF0054]/50 shadow-md ring-1 ring-[#FF0054]/20'
                      : 'bg-[#131313] border-[#FF0054]/55 shadow-lg ring-1 ring-[#FF0054]/25'
                    : isLight
                    ? 'bg-white border-[#E2DDD5] hover:border-[#121212] shadow-sm'
                    : 'bg-[#121212] border-white/10 hover:border-white/30'
                }`}
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  {/* Left col: Title, Tagline, Description & Audience */}
                  <div className="lg:col-span-5 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-base sm:text-lg font-extrabold text-[#FF0054]">
                          {service.number} —
                        </span>
                        <div
                          className={`w-9 h-9 rounded-full border flex items-center justify-center ${
                            isLight ? 'bg-[#F7F6F2] border-[#E2DDD5]' : 'bg-[#181818] border-white/15'
                          }`}
                        >
                          {iconMap[service.iconName]}
                        </div>
                      </div>
                    </div>

                    <div>
                      <h2 className="font-heading font-extrabold text-2xl sm:text-3xl uppercase tracking-tight">
                        {service.title}
                      </h2>
                      <p className="font-editorial-serif italic text-xl text-[#FF0054] mt-1">
                        {service.tagline}
                      </p>
                    </div>

                    <p className={`text-sm sm:text-base leading-relaxed ${isLight ? 'text-[#3E3A33]' : 'text-neutral-300'}`}>
                      {service.extendedDescription}
                    </p>

                    <div className="pt-2 space-y-2">
                      <span className="text-[10px] font-mono uppercase tracking-widest text-[#7D766D] dark:text-neutral-500 block">
                        BUILT FOR
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {service.targetAudience.map((aud) => (
                          <span
                            key={aud}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-mono border ${
                              isLight
                                ? 'bg-[#F7F6F2] border-[#E2DDD5] text-[#3E3A33]'
                                : 'bg-[#181818] border-white/10 text-neutral-300'
                            }`}
                          >
                            {aud}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right col: Deliverables & CTA */}
                  <div className="lg:col-span-7 space-y-6 lg:pl-8 lg:border-l border-[#E2DDD5]/60 dark:border-white/10">
                    <div>
                      <h3 className="text-xs font-mono uppercase tracking-wider font-bold text-[#5E5A53] dark:text-neutral-400 mb-3">
                        Key Deliverables
                      </h3>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {service.keyDeliverables.map((item) => (
                          <li key={item} className="flex items-start gap-2.5 text-xs sm:text-sm">
                            <Check className="w-4 h-4 text-[#FF0054] flex-shrink-0 mt-0.5" />
                            <span className={isLight ? 'text-[#4A453E]' : 'text-neutral-300'}>
                              {item}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-[#E2DDD5]/60 dark:border-white/10">
                      <div>
                        <span className="text-[10px] font-mono uppercase tracking-widest text-[#7D766D] dark:text-neutral-500 block">
                          VISUAL DIRECTION
                        </span>
                        <span className={`text-xs font-sans ${isLight ? 'text-[#5E5A53]' : 'text-neutral-400'}`}>
                          {service.visualDirection}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onStartProject(service.title)}
                        className={`px-6 py-3 rounded-full text-xs font-heading font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-all flex-shrink-0 ${
                          isLight
                            ? 'bg-[#121212] text-white hover:bg-[#262626]'
                            : 'bg-[#FF0054] text-white hover:bg-[#e0004a] shadow-lg shadow-[#FF0054]/30'
                        }`}
                      >
                        <span>Book Now</span>
                        <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5]" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
