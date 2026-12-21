import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowDown } from 'lucide-react';
import { WORKFLOW_STAGES } from '../data/workflow';
import { WorkflowStage } from '../types';
import { useTheme } from '../context/ThemeContext';

export const WorkflowSection: React.FC = () => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const [selectedStageId, setSelectedStageId] = useState<string>(WORKFLOW_STAGES[0].id);

  return (
    <section
      id="workflow-section"
      className={`py-12 sm:py-16 lg:py-20 border-b transition-colors duration-200 relative ${
        isLight
          ? 'bg-[#EFECE6] border-[#E2DDD5] text-[#121212]'
          : 'bg-[#0A0A0A] border-white/10 text-white'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-6 sm:mb-7 gap-6">
          <div>
            <h2 className="font-heading font-extrabold text-3xl sm:text-5xl lg:text-6xl tracking-tight leading-[1.05] uppercase">
              FROM IDEA TO{' '}
              <span className="font-editorial-serif italic font-normal lowercase tracking-normal text-[#FF0054]">
                final cut
              </span>
              <span className="text-[#FF0054]">.</span>
            </h2>
          </div>

          <p
            className={`max-w-md text-xs sm:text-sm md:text-base leading-relaxed ${
              isLight ? 'text-[#5E5A53]' : 'text-neutral-400'
            }`}
          >
            A streamlined creative process designed to turn ideas into impactful videos.
          </p>
        </div>

        {/* Connected Step-by-Step Bar (Interactive Step Pills + Arrows) */}
        <div className="hidden sm:flex items-center justify-between gap-2 mb-6 px-2">
          {WORKFLOW_STAGES.map((stage: WorkflowStage, idx: number) => {
            const isSelected = selectedStageId === stage.id;
            return (
              <React.Fragment key={`pill-${stage.id}`}>
                <button
                  type="button"
                  onClick={() => setSelectedStageId(stage.id)}
                  className={`px-4 py-2 rounded-full text-xs font-mono uppercase tracking-wider font-bold border transition-all cursor-pointer flex items-center gap-2 flex-shrink-0 ${
                    isSelected
                      ? isLight
                        ? 'bg-[#121212] text-white border-[#121212] shadow-sm'
                        : 'bg-[#FF0054] text-white border-[#FF0054] shadow-sm'
                      : isLight
                      ? 'bg-white text-[#5E5A53] border-[#E2DDD5] hover:border-[#121212] hover:text-[#121212]'
                      : 'bg-[#141414] text-neutral-400 border-white/10 hover:border-white/30 hover:text-white'
                  }`}
                >
                  <span className={isSelected ? 'text-[#FF0054] dark:text-white' : 'text-[#FF0054]'}>
                    0{idx + 1}
                  </span>
                  <span>{stage.title}</span>
                </button>

                {idx < WORKFLOW_STAGES.length - 1 && (
                  <div className="flex-1 flex items-center gap-1 min-w-[20px]">
                    <div
                      className={`h-[2px] flex-1 rounded-full ${
                        isLight ? 'bg-[#D6CFC3]' : 'bg-white/15'
                      }`}
                    />
                    <ArrowRight className="w-4 h-4 text-[#FF0054] flex-shrink-0 stroke-[2.5]" />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* 4-Step Pipeline Cards with Visible Connecting Arrows */}
        <div className="relative">
          {/* Desktop horizontal connector line behind cards */}
          <div
            aria-hidden="true"
            className={`hidden lg:block absolute top-1/2 left-8 right-8 h-[2px] -translate-y-1/2 pointer-events-none ${
              isLight ? 'bg-[#D8D2C7]' : 'bg-white/10'
            }`}
          />

          <div className="flex flex-col lg:flex-row items-stretch gap-3 lg:gap-0">
            {WORKFLOW_STAGES.map((stage: WorkflowStage, idx: number) => {
              const isSelected = selectedStageId === stage.id;
              return (
                <React.Fragment key={stage.id}>
                  <motion.button
                    type="button"
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-30px' }}
                    transition={{ duration: 0.4, delay: idx * 0.06 }}
                    onClick={() => setSelectedStageId(stage.id)}
                    className={`relative z-10 flex-1 p-6 rounded-3xl text-left transition-all duration-300 border flex flex-col justify-start cursor-pointer ${
                      isSelected
                        ? isLight
                          ? 'bg-white text-[#121212] border-[#121212] ring-1 ring-[#121212] shadow-card-lift'
                          : 'bg-[#151515] text-white border-[#FF0054] ring-1 ring-[#FF0054]/40 shadow-glow-pink'
                        : isLight
                        ? 'bg-[#FAF9F6] text-[#5E5A53] border-[#E2DDD5] hover:border-[#121212] hover:bg-white'
                        : 'bg-[#121212] text-neutral-400 border-white/10 hover:border-white/30 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-widest ${
                          isSelected
                            ? 'bg-[#FF0054] text-white'
                            : isLight
                            ? 'bg-[#EFECE6] text-[#121212]'
                            : 'bg-white/10 text-white'
                        }`}
                      >
                        STEP 0{idx + 1}
                      </span>

                      <span className="text-[10px] font-mono uppercase tracking-widest text-[#FF0054] font-bold">
                        {idx < WORKFLOW_STAGES.length - 1 ? 'NEXT →' : 'FINISH ✓'}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <h3
                        className={`font-heading font-extrabold text-xl uppercase tracking-tight ${
                          isLight ? 'text-[#121212]' : 'text-white'
                        }`}
                      >
                        {stage.title}
                      </h3>
                      <p className="text-xs font-mono uppercase tracking-wider text-[#FF0054] font-semibold">
                        {stage.subtitle}
                      </p>
                      <p
                        className={`text-xs sm:text-sm leading-relaxed pt-1 ${
                          isLight ? 'text-[#5E5A53]' : 'text-neutral-400'
                        }`}
                      >
                        {stage.description}
                      </p>
                    </div>
                  </motion.button>

                  {/* Visible Arrow Connector Between Cards */}
                  {idx < WORKFLOW_STAGES.length - 1 && (
                    <div className="relative z-20 flex items-center justify-center lg:px-2 py-0.5 lg:py-0 flex-shrink-0">
                      {/* Desktop Horizontal Arrow Badge */}
                      <div
                        className={`hidden lg:flex w-8 h-8 rounded-full border items-center justify-center shadow-sm ${
                          isLight
                            ? 'bg-white border-[#121212]/25 text-[#FF0054]'
                            : 'bg-[#181818] border-white/20 text-[#FF0054]'
                        }`}
                        aria-hidden="true"
                      >
                        <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                      </div>

                      {/* Mobile / Tablet Vertical Flow Arrow */}
                      <div
                        className={`flex lg:hidden w-8 h-8 rounded-full border items-center justify-center shadow-xs ${
                          isLight
                            ? 'bg-white border-[#121212]/20 text-[#FF0054]'
                            : 'bg-[#181818] border-white/20 text-[#FF0054]'
                        }`}
                        aria-hidden="true"
                      >
                        <ArrowDown className="w-4 h-4 stroke-[2.5]" />
                      </div>
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
