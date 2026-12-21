import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { ProjectItem, ServiceCategory } from '../types';
import { ProjectCard } from './ProjectCard';
import { usePortfolio } from '../context/PortfolioContext';
import { useTheme } from '../context/ThemeContext';
import {
  PORTFOLIO_SECTIONS,
  SERVICE_PORTFOLIO_CATEGORIES,
  normalizeProjectCategory,
} from '../utils/categoryUtils';

interface FeaturedWorkProps {
  onSelectProject: (project: ProjectItem) => void;
  onPlayVideo: (videoUrl: string, title: string, format?: '16:9' | '9:16') => void;
  onViewAllWork?: () => void;
  onStartProject?: (serviceName?: string) => void;
  initialCategory?: 'All' | ServiceCategory;
}

export const FeaturedWork: React.FC<FeaturedWorkProps> = ({
  onSelectProject,
  onPlayVideo,
  onViewAllWork,
  onStartProject,
  initialCategory = 'All',
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const { projects } = usePortfolio();

  const [selectedCategory, setSelectedCategory] = useState<'All' | ServiceCategory>(
    initialCategory
  );

  useEffect(() => {
    setSelectedCategory(initialCategory);
  }, [initialCategory]);

  const getCategoryCount = (catId: 'All' | ServiceCategory) => {
    if (catId === 'All') return projects.length;
    return projects.filter((p) => normalizeProjectCategory(p.category) === catId).length;
  };

  const sectionsToRender =
    selectedCategory === 'All'
      ? PORTFOLIO_SECTIONS
      : PORTFOLIO_SECTIONS.filter((sec) => sec.id === selectedCategory);

  const isProjectVertical = (p: ProjectItem) =>
    p.format === '9:16' || p.aspectRatio === '9:16' || p.aspectRatio === 'portrait';

  return (
    <section
      id="work-section"
      className={`py-12 sm:py-16 lg:py-20 border-b transition-colors duration-200 relative ${
        isLight
          ? 'bg-[#F7F6F2] border-[#E2DDD5] text-[#121212]'
          : 'bg-[#080808] border-white/10 text-white'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-5 sm:mb-7 gap-4">
          <div>
            <h2 className="font-heading font-extrabold text-3xl sm:text-5xl lg:text-6xl tracking-tight leading-[1.05] uppercase">
              SELECTED{' '}
              <span className="font-editorial-serif italic font-normal lowercase tracking-normal text-[#FF0054]">
                work
              </span>
              <span className="text-[#FF0054]">.</span>
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <p
              className={`max-w-md text-xs sm:text-sm md:text-base leading-relaxed ${
                isLight ? 'text-[#5E5A53]' : 'text-neutral-400'
              }`}
            >
              Explore our creative work across Short-Form Reels, Long-Form Videos, and AI Ads.
            </p>
            {onViewAllWork && (
              <button
                type="button"
                onClick={onViewAllWork}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-mono uppercase tracking-wider font-bold border transition-all cursor-pointer flex-shrink-0 ${
                  isLight
                    ? 'bg-white border-[#E2DDD5] text-[#121212] hover:border-[#121212]'
                    : 'bg-[#141414] border-white/15 text-white hover:border-[#FF0054]'
                }`}
              >
                <span>Full Archive</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#FF0054]" />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          className={`relative mb-8 sm:mb-10 p-1.5 rounded-2xl border flex flex-wrap items-center gap-1.5 sm:gap-2 max-w-full sm:max-w-fit shadow-xs transition-colors backdrop-blur-md ${
            isLight
              ? 'bg-white/80 border-[#E2DDD5]'
              : 'bg-[#121212]/90 border-white/10'
          }`}
        >
          {SERVICE_PORTFOLIO_CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat.id;
            const count = getCategoryCount(cat.id);

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`relative px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-xs font-mono tracking-wider uppercase font-bold cursor-pointer flex items-center gap-2 z-10 transition-colors ${
                  isActive
                    ? 'text-white'
                    : isLight
                    ? 'text-[#5E5A53] hover:text-[#121212]'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="featuredWorkCategoryActive"
                    className={`absolute inset-0 rounded-xl -z-10 ${
                      isLight ? 'bg-[#121212] shadow-md' : 'bg-[#FF0054] shadow-glow-pink'
                    }`}
                    transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                  />
                )}
                <span>{cat.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : isLight
                      ? 'bg-black/5 text-[#5E5A53]'
                      : 'bg-white/10 text-neutral-300'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Three Dedicated Work Sections (Short-Form Reels, Long-Form Videos, AI Ads) */}
        <div className="space-y-12 sm:space-y-14">
          {sectionsToRender.map((section) => {
            const sectionProjects = projects.filter(
              (p) => normalizeProjectCategory(p.category) === section.id
            );
            const hasOnlyVertical =
              sectionProjects.length > 0 && sectionProjects.every(isProjectVertical);

            return (
              <div key={section.id} className="space-y-5">
                {/* Section Header */}
                <div
                  className={`flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3.5 border-b ${
                    isLight ? 'border-[#E2DDD5]' : 'border-white/10'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#FF0054]">
                        {section.code} // SECTION
                      </span>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                          isLight
                            ? 'bg-black/5 text-[#5E5A53]'
                            : 'bg-white/10 text-neutral-300'
                        }`}
                      >
                        {sectionProjects.length} {sectionProjects.length === 1 ? 'Video' : 'Videos'}
                      </span>
                    </div>
                    <h3 className="font-heading font-extrabold text-xl sm:text-2xl lg:text-3xl tracking-tight uppercase">
                      {section.label}
                    </h3>
                  </div>

                  <div className="flex items-center gap-3">
                    <p
                      className={`text-xs sm:text-sm max-w-md ${
                        isLight ? 'text-[#5E5A53]' : 'text-neutral-400'
                      }`}
                    >
                      {section.description}
                    </p>
                    {selectedCategory === 'All' && sectionProjects.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedCategory(section.id)}
                        className={`hidden md:inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-mono uppercase font-bold border transition-colors cursor-pointer flex-shrink-0 ${
                          isLight
                            ? 'bg-white border-[#E2DDD5] text-[#121212] hover:border-[#FF0054]/40 hover:text-[#FF0054]'
                            : 'bg-[#141414] border-white/15 text-neutral-200 hover:border-[#FF0054]/45 hover:text-[#FF0054]'
                        }`}
                      >
                        <span>Filter</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Section Grid or Compact Empty State */}
                {sectionProjects.length > 0 ? (
                  <motion.div
                    layout
                    className={
                      hasOnlyVertical
                        ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6'
                        : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8'
                    }
                  >
                    <AnimatePresence mode="popLayout">
                      {sectionProjects.map((project) => (
                        <motion.div
                          key={project.id}
                          layout
                          initial={{ opacity: 0, scale: 0.95, y: 16 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.93, y: -16 }}
                          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                        >
                          <ProjectCard
                            project={project}
                            onSelectProject={onSelectProject}
                            onPlayVideo={onPlayVideo}
                            isVerticalGrid={hasOnlyVertical}
                          />
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </motion.div>
                ) : (
                  <div
                    className={`p-8 sm:p-10 text-center rounded-3xl border border-dashed ${
                      isLight
                        ? 'bg-white/60 border-[#E2DDD5]'
                        : 'bg-[#121212]/60 border-white/15'
                    }`}
                  >
                    <p className="font-heading font-bold uppercase text-sm sm:text-base mb-1.5">
                      {section.label} Showcase Updating
                    </p>
                    <p className="text-xs sm:text-sm font-mono text-[#5E5A53] dark:text-neutral-400 max-w-md mx-auto mb-4">
                      We are curating our latest {section.label.toLowerCase()} for this section. Request private samples or explore other sections below.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3">
                      {selectedCategory !== 'All' && (
                        <button
                          type="button"
                          onClick={() => setSelectedCategory('All')}
                          className={`px-5 py-2.5 rounded-full text-xs font-mono uppercase cursor-pointer font-bold ${
                            isLight
                              ? 'bg-[#121212] text-white'
                              : 'bg-[#FF0054] text-white'
                          }`}
                        >
                          View All Sections
                        </button>
                      )}
                      {onStartProject && (
                        <button
                          type="button"
                          onClick={() => onStartProject(section.id)}
                          className={`px-5 py-2.5 rounded-full text-xs font-mono uppercase border cursor-pointer font-bold ${
                            isLight
                              ? 'bg-white border-[#E2DDD5] text-[#121212] hover:border-[#121212]'
                              : 'bg-[#181818] border-white/15 text-white hover:border-white'
                          }`}
                        >
                          Request Samples
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
