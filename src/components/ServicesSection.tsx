import React from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Smartphone, Film, Sparkles, Check } from 'lucide-react';
import { SERVICES_DATA } from '../data/services';
import { useTheme } from '../context/ThemeContext';
import { ServiceItem } from '../types';

interface ServicesSectionProps {
  onSelectService?: (serviceName: string) => void;
  onExploreService?: (serviceId: string) => void;
}

const iconMap: Record<string, React.ReactNode> = {
  Smartphone: <Smartphone className="w-4 h-4 stroke-[2.2]" />,
  Film: <Film className="w-4 h-4 stroke-[2.2]" />,
  Sparkles: <Sparkles className="w-4 h-4 stroke-[2.2]" />,
};

const SERVICE_PREVIEW_IMAGES: Record<string, { src: string; alt: string }> = {
  short_form_editing: {
    src: '/assets/service-short-form.jpg',
    alt: 'Short-Form Video Editing preview',
  },
  long_form_editing: {
    src: '/assets/service-long-form.jpg',
    alt: 'Long-Form Video Editing preview',
  },
  ai_ad_production: {
    src: '/assets/service-ai-ad.jpg',
    alt: 'AI Ad Production preview',
  },
};

const ServiceVisualPreview: React.FC<{ service: ServiceItem; isLight: boolean }> = ({
  service,
  isLight,
}) => {
  const preview = SERVICE_PREVIEW_IMAGES[service.id];
  if (!preview) return null;

  return (
    <div
      className={`relative aspect-video w-full overflow-hidden border-b ${
        isLight ? 'bg-[#FAF9F6] border-[#E2DDD5]' : 'bg-[#0A0A0A] border-white/10'
      }`}
    >
      <img
        src={preview.src}
        alt={preview.alt}
        loading="lazy"
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
      />
    </div>
  );
};

export const ServicesSection: React.FC<ServicesSectionProps> = ({
  onSelectService,
  onExploreService,
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  return (
    <section
      id="services-section"
      className={`py-12 sm:py-16 lg:py-20 border-b transition-colors duration-200 relative ${
        isLight ? 'bg-[#F7F6F2] border-[#E2DDD5] text-[#121212]' : 'bg-[#080808] border-white/10 text-white'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-7 sm:mb-9 gap-6">
          <div>
            <h2 className="font-heading font-extrabold text-3xl sm:text-5xl lg:text-6xl tracking-tight leading-[1.05] uppercase">
              WHAT WE{' '}
              <span className="font-editorial-serif italic font-normal lowercase tracking-normal text-[#FF0054]">
                do
              </span>
              <span className="text-[#FF0054]">.</span>
            </h2>
          </div>

          <p
            className={`max-w-md text-xs sm:text-sm md:text-base leading-relaxed ${
              isLight ? 'text-[#5E5A53]' : 'text-neutral-400'
            }`}
          >
            Creative production built for the way people watch today.
          </p>
        </div>

        {/* 3 Service Cards — Equal Importance */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-7 items-stretch">
          {SERVICES_DATA.map((service, index) => {
            return (
              <motion.article
                key={service.id}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.5, delay: index * 0.08, ease: [0.16, 1, 0.3, 1] }}
                className={`group rounded-3xl border transition-all duration-300 flex flex-col justify-between overflow-hidden ${
                  isLight
                    ? 'bg-white border-[#E2DDD5] shadow-subtle hover:border-[#121212] hover:shadow-card-lift hover:-translate-y-1'
                    : 'bg-[#121212] border-white/10 hover:border-white/30 hover:-translate-y-1'
                }`}
              >
                <div>
                  {/* Visual Preview */}
                  <ServiceVisualPreview service={service} isLight={isLight} />

                  {/* Card Body */}
                  <div className="p-6 sm:p-7 space-y-5">
                    {/* Number & Icon Header */}
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs sm:text-sm font-bold tracking-widest text-[#FF0054]">
                        {service.number} // PRODUCTION
                      </span>
                      <div
                        className={`w-9 h-9 rounded-full border flex items-center justify-center transition-transform duration-300 group-hover:scale-110 ${
                          isLight
                            ? 'bg-[#F7F6F2] border-[#E2DDD5] text-[#121212]'
                            : 'bg-[#1A1A1A] border-white/15 text-[#FF0054]'
                        }`}
                      >
                        {iconMap[service.iconName]}
                      </div>
                    </div>

                    {/* Title & Tagline */}
                    <div>
                      <h3 className="font-heading font-extrabold text-xl sm:text-2xl uppercase tracking-tight group-hover:text-[#FF0054] transition-colors">
                        {service.title}
                      </h3>
                      <p className="font-editorial-serif italic text-lg text-[#FF0054] mt-0.5">
                        {service.tagline}
                      </p>
                    </div>

                    {/* Description */}
                    <p
                      className={`text-xs sm:text-sm leading-relaxed ${
                        isLight ? 'text-[#5E5A53]' : 'text-neutral-300'
                      }`}
                    >
                      {service.shortDescription}
                    </p>

                    {/* Relevant Deliverables */}
                    <div className="pt-1 space-y-2.5">
                      <p className="text-[10px] font-mono uppercase tracking-widest font-bold text-[#7D766D] dark:text-neutral-400">
                        Key Deliverables
                      </p>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {service.keyDeliverables.slice(0, 6).map((item) => (
                          <li
                            key={item}
                            className={`flex items-center gap-1.5 text-[11px] sm:text-xs ${
                              isLight ? 'text-[#3E3A33]' : 'text-neutral-300'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5 text-[#FF0054] flex-shrink-0" />
                            <span className="truncate">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Card Footer CTA */}
                <div className="px-6 sm:px-7 pb-6 sm:pb-7 pt-4 border-t border-[#E2DDD5]/70 dark:border-white/10 space-y-3">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-[#7D766D] dark:text-neutral-500 line-clamp-1">
                    For: {service.targetAudience.slice(0, 3).join(' • ')}
                  </p>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectService && onSelectService(service.title)}
                      className={`flex-1 py-3 px-4 rounded-full text-xs font-heading font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                        isLight
                          ? 'bg-[#121212] text-white hover:bg-[#262626]'
                          : 'bg-[#FF0054] text-white hover:bg-[#e0004a]'
                      }`}
                    >
                      <span>Book This Service</span>
                      <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5]" />
                    </button>

                    {onExploreService && (
                      <button
                        type="button"
                        onClick={() => onExploreService(service.id)}
                        className={`py-3 px-4 rounded-full text-xs font-mono font-bold uppercase tracking-wider border cursor-pointer transition-colors ${
                          isLight
                            ? 'bg-[#F7F6F2] border-[#E2DDD5] text-[#121212] hover:border-[#121212]'
                            : 'bg-[#181818] border-white/15 text-neutral-200 hover:border-white/40'
                        }`}
                      >
                        Details
                      </button>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
