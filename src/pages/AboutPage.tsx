import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { WhyChooseSection } from '../components/WhyChooseSection';
import { WorkflowSection } from '../components/WorkflowSection';

interface AboutPageProps {
  onStartProject: () => void;
  onExploreWork: () => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({
  onStartProject,
  onExploreWork,
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  return (
    <div
      className={`w-full transition-colors duration-200 ${
        isLight ? 'bg-[#F7F6F2] text-[#121212]' : 'bg-[#080808] text-white'
      }`}
    >
      {/* Agency Overview Hero */}
      <section className="pt-10 sm:pt-14 pb-12 sm:pb-16 border-b border-[#E2DDD5] dark:border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl space-y-4">
            <h1 className="font-heading font-extrabold text-3xl sm:text-5xl md:text-6xl tracking-tight leading-[1.03] uppercase">
              WHERE STORYTELLING MEETS{' '}
              <span className="font-editorial-serif italic font-normal lowercase tracking-normal text-[#FF0054]">
                modern production
              </span>
              <span className="text-[#FF0054]">.</span>
            </h1>

            <p
              className={`text-base sm:text-lg leading-relaxed max-w-3xl ${
                isLight ? 'text-[#3E3A33]' : 'text-neutral-300'
              }`}
            >
              ClipsLab Media is a creative video production and AI advertising agency helping creators, educators, and modern brands turn raw ideas into content worth watching — across short-form social video, long-form storytelling, and AI-powered commercial films.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onStartProject}
                className={`px-7 py-3.5 rounded-full text-xs font-heading font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer transition-all ${
                  isLight
                    ? 'bg-[#121212] text-white hover:bg-[#262626]'
                    : 'bg-[#FF0054] text-white hover:bg-[#e0004a] shadow-lg shadow-[#FF0054]/30'
                }`}
              >
                <span>Start a Project</span>
                <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>

              <button
                type="button"
                onClick={onExploreWork}
                className={`px-7 py-3.5 rounded-full text-xs font-heading font-bold uppercase tracking-wider inline-flex items-center gap-2 border cursor-pointer transition-all ${
                  isLight
                    ? 'bg-white border-[#E2DDD5] text-[#121212] hover:border-[#121212]'
                    : 'bg-[#141414] border-white/15 text-white hover:border-white'
                }`}
              >
                <span>Explore Our Work</span>
              </button>
            </div>
          </div>

          {/* Studio Principles */}
          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className={`p-6 rounded-3xl border ${isLight ? 'bg-white border-[#E2DDD5]' : 'bg-[#121212] border-white/10'}`}>
              <span className="font-mono text-xs font-bold text-[#FF0054] block mb-3">
                01 // STORYTELLING FIRST
              </span>
              <h2 className="font-heading font-bold text-lg uppercase mb-2">
                Pacing With Purpose
              </h2>
              <p className={`text-xs sm:text-sm leading-relaxed ${isLight ? 'text-[#5E5A53]' : 'text-neutral-400'}`}>
                Whether cutting a 30-second vertical Reel or a 20-minute YouTube documentary, every edit is structured around viewer retention and emotional clarity.
              </p>
            </div>

            <div className={`p-6 rounded-3xl border ${isLight ? 'bg-white border-[#E2DDD5]' : 'bg-[#121212] border-white/10'}`}>
              <span className="font-mono text-xs font-bold text-[#FF0054] block mb-3">
                02 // AI AD PRODUCTION
              </span>
              <h2 className="font-heading font-bold text-lg uppercase mb-2">
                Commercials Without Limits
              </h2>
              <p className={`text-xs sm:text-sm leading-relaxed ${isLight ? 'text-[#5E5A53]' : 'text-neutral-400'}`}>
                We blend creative direction and generative AI filmmaking to produce high-concept brand films, product ads, and ad variations at studio quality.
              </p>
            </div>

            <div className={`p-6 rounded-3xl border ${isLight ? 'bg-white border-[#E2DDD5]' : 'bg-[#121212] border-white/10'}`}>
              <span className="font-mono text-xs font-bold text-[#FF0054] block mb-3">
                03 // CONSISTENT EXECUTION
              </span>
              <h2 className="font-heading font-bold text-lg uppercase mb-2">
                Built For Modern Platforms
              </h2>
              <p className={`text-xs sm:text-sm leading-relaxed ${isLight ? 'text-[#5E5A53]' : 'text-neutral-400'}`}>
                From sound design and subtitles to colour grading and format optimization, every deliverable arrives ready to publish.
              </p>
            </div>
          </div>
        </div>
      </section>

      <WorkflowSection />
      <WhyChooseSection onCollaborate={onStartProject} />
    </div>
  );
};
