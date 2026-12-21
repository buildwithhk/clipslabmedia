import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowDown,
  ArrowUpRight,
  Play,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Maximize2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { usePortfolio } from '../context/PortfolioContext';
import { parseVideoUrl, getEffectiveThumbnail } from '../utils/videoUtils';

interface HeroProps {
  onStartProject: () => void;
  onExploreWork: () => void;
  onPlayShowreel?: () => void;
  onPlayVideo?: (videoUrl: string, title: string, format?: '16:9' | '9:16') => void;
}

interface HeroSlide {
  id: string;
  kicker: string;
  title: string;
  videoUrl: string;
  poster: string;
  format: '16:9' | '9:16';
}

const SLIDE_INTERVAL_MS = 10000;

export const Hero: React.FC<HeroProps> = ({
  onStartProject,
  onExploreWork,
  onPlayShowreel,
  onPlayVideo,
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const { showreelVideoUrl, showreelThumbnail, projects, heroSlides } = usePortfolio();

  const slides = useMemo<HeroSlide[]>(() => {
    if (heroSlides.length > 0) {
      return heroSlides
        .filter((s) => !s.hidden && Boolean(s.videoUrl?.trim() || s.thumbnail?.trim()))
        .map((s) => ({
          id: s.id,
          kicker: s.kicker,
          title: s.title,
          videoUrl: s.videoUrl,
          poster: getEffectiveThumbnail(s.videoUrl, s.thumbnail),
          format: s.format,
        }));
    }

    const heroPoster = getEffectiveThumbnail(showreelVideoUrl, showreelThumbnail);
    const items: HeroSlide[] = [
      {
        id: 'studio-showreel',
        kicker: 'WATCH STUDIO REEL',
        title: 'Editing • Storytelling • AI Ads',
        videoUrl: showreelVideoUrl,
        poster: heroPoster,
        format: '16:9',
      },
    ];

    const secondProject = projects.find((p) => (p.fullVideoUrl || p.videoPreviewUrl)?.trim());
    if (secondProject) {
      const videoUrl = secondProject.fullVideoUrl || secondProject.videoPreviewUrl;
      const format: '16:9' | '9:16' =
        secondProject.format === '9:16' ||
        secondProject.aspectRatio === '9:16' ||
        secondProject.aspectRatio === 'portrait'
          ? '9:16'
          : '16:9';

      items.push({
        id: secondProject.id,
        kicker: 'FEATURED WORK',
        title: secondProject.title,
        videoUrl,
        poster: getEffectiveThumbnail(videoUrl, secondProject.thumbnail),
        format,
      });
    }

    return items;
  }, [heroSlides, showreelVideoUrl, showreelThumbnail, projects]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isMuted, setIsMuted] = useState(true);
  const [isHovering, setIsHovering] = useState(false);
  const [slideDurations, setSlideDurations] = useState<Record<string, string>>({});
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const embedIframeRef = useRef<HTMLIFrameElement | null>(null);

  const safeIndex = slides.length > 0 ? activeIndex % slides.length : 0;
  const activeSlide = slides.length > 0 ? slides[safeIndex] : null;
  const parsedActive = activeSlide ? parseVideoUrl(activeSlide.videoUrl, false) : null;
  const parsedHover = activeSlide ? parseVideoUrl(activeSlide.videoUrl, true) : null;

  const hoverEmbedUrl = useMemo(() => {
    if (!parsedHover?.isEmbed || !parsedHover.embedUrl) return '';
    if (parsedHover.type === 'youtube' && parsedHover.videoId) {
      return `${parsedHover.embedUrl}&mute=1&controls=0&loop=1&playlist=${parsedHover.videoId}`;
    }
    if (parsedHover.type === 'vimeo') {
      return `${parsedHover.embedUrl}&muted=1&loop=1&background=1`;
    }
    return parsedHover.embedUrl;
  }, [parsedHover]);

  const formatDuration = (seconds: number): string => {
    if (!Number.isFinite(seconds) || seconds <= 0) return '';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  useEffect(() => {
    const videoEl = previewVideoRef.current;
    if (videoEl) {
      videoEl.muted = isMuted;
      if (isHovering) {
        const playPromise = videoEl.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {});
        }
      } else {
        videoEl.pause();
      }
    }

    if (isHovering && embedIframeRef.current?.contentWindow && parsedActive?.isEmbed) {
      if (parsedActive.type === 'youtube') {
        embedIframeRef.current.contentWindow.postMessage(
          JSON.stringify({
            event: 'command',
            func: isMuted ? 'mute' : 'unMute',
            args: [],
          }),
          '*'
        );
      } else if (parsedActive.type === 'vimeo') {
        embedIframeRef.current.contentWindow.postMessage(
          JSON.stringify({
            method: 'setVolume',
            value: isMuted ? 0 : 1,
          }),
          '*'
        );
      }
    }
  }, [isMuted, isHovering, activeSlide?.id, parsedActive?.isEmbed, parsedActive?.type]);

  useEffect(() => {
    if (slides.length <= 1 || isHovering) return;
    const timer = window.setTimeout(() => {
      setDirection(1);
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, SLIDE_INTERVAL_MS);

    return () => window.clearTimeout(timer);
  }, [safeIndex, slides.length, isHovering]);

  const goToSlide = (nextIdx: number, dir: 1 | -1, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (slides.length === 0) return;
    setDirection(dir);
    setActiveIndex((nextIdx + slides.length) % slides.length);
  };

  const handleToggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsMuted((prev) => !prev);
  };

  const handleFullscreenClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    handlePlayActive();
  };

  const handlePlayActive = () => {
    if (onPlayVideo && activeSlide?.videoUrl) {
      onPlayVideo(activeSlide.videoUrl, activeSlide.title, activeSlide.format);
      return;
    }
    onPlayShowreel?.();
  };

  const activeDurationLabel = activeSlide
    ? slideDurations[activeSlide.id] || `0${safeIndex + 1} / 0${slides.length}`
    : '';
  const hasVideoSection = Boolean(activeSlide && parsedActive);

  return (
    <section
      className={`relative overflow-hidden pt-8 pb-8 sm:pt-10 sm:pb-10 lg:pt-12 lg:pb-12 border-b transition-colors duration-200 ${
        isLight
          ? 'bg-[#F7F6F2] text-[#121212] border-[#E2DDD5]'
          : 'bg-[#080808] text-white border-white/10'
      }`}
    >
      {/* Subtle Studio Grid Background */}
      <div className="absolute inset-0 bg-studio-grid opacity-60 pointer-events-none" />
      <div className="absolute top-10 left-1/2 -translate-x-1/2 w-[650px] h-[480px] bg-radial-ambient pointer-events-none blur-3xl opacity-40" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-8 xl:gap-10 items-center">
          {/* Left Column: Large Editorial Typography & CTAs */}
          <div
            className={
              hasVideoSection
                ? 'lg:col-span-6 space-y-5 sm:space-y-6 text-center lg:text-left flex flex-col items-center lg:items-start'
                : 'lg:col-span-10 lg:col-start-2 space-y-5 sm:space-y-6 text-center flex flex-col items-center'
            }
          >
            {/* Editorial Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="font-heading font-extrabold text-[clamp(2rem,7.8vw,4.35rem)] lg:text-[clamp(2.65rem,4.1vw,4.25rem)] tracking-tight leading-[0.98] uppercase max-w-full"
            >
              <span className="block">
                WE EDIT <span className="text-[#FF0054]">SHORT</span>.
              </span>
              <span className="block mt-1 sm:mt-1.5">
                EDIT <span className="text-[#FF0054]">LONG</span>.
              </span>
              <span className="block mt-1 sm:mt-1.5">
                CREATE <span className="text-[#FF0054]">ADS</span>.
              </span>
            </motion.h1>

            {/* Positioning Copy */}
            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className={`text-base sm:text-lg leading-relaxed max-w-2xl font-normal ${
                isLight ? 'text-[#3E3A33]' : 'text-neutral-300'
              }`}
            >
              From scroll-stopping Reels and Shorts to cinematic YouTube videos and AI-powered product advertisements, we create content that helps creators and brands stand out.
            </motion.p>

            {/* Primary & Secondary CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className={`flex flex-col sm:flex-row items-center ${
                hasVideoSection ? 'justify-center lg:justify-start' : 'justify-center'
              } gap-3 sm:gap-4 w-full sm:w-auto pt-1`}
            >
              <motion.button
                type="button"
                whileHover={{ scale: 1.02, y: -1 }}
                whileTap={{ scale: 0.98 }}
                onClick={onExploreWork}
                className={`w-full sm:w-auto px-7 sm:px-8 py-4 rounded-full text-xs sm:text-sm font-heading font-bold uppercase tracking-wider flex items-center justify-center gap-2.5 cursor-pointer transition-all duration-300 ${
                  isLight
                    ? 'bg-[#121212] text-white hover:bg-[#262626] shadow-md'
                    : 'bg-[#FF0054] text-white hover:bg-[#e0004a] shadow-lg shadow-[#FF0054]/30'
                }`}
              >
                <span>Explore Our Work</span>
                <ArrowDown className="w-4 h-4 stroke-[2.5]" />
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ scale: 1.02, y: -1 }}
                whileTap={{ scale: 0.98 }}
                onClick={onStartProject}
                className={`w-full sm:w-auto px-7 sm:px-8 py-4 rounded-full text-xs sm:text-sm font-heading font-bold uppercase tracking-wider flex items-center justify-center gap-2.5 cursor-pointer transition-all duration-300 border ${
                  isLight
                    ? 'bg-white text-[#121212] border-[#E2DDD5] hover:border-[#121212] shadow-xs'
                    : 'bg-[#141414] text-white border-white/20 hover:border-white hover:bg-white/5'
                }`}
              >
                <span>Start a Project</span>
                <ArrowUpRight className="w-4 h-4 stroke-[2.5] text-[#FF0054]" />
              </motion.button>
            </motion.div>
          </div>

          {/* Right Column: Video Card Showcase with External Arrows & Dots */}
          {activeSlide && parsedActive && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <div className="relative px-4 sm:px-11 lg:px-12">
              {/* External Left Arrow */}
              {slides.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => goToSlide(safeIndex - 1, -1, e)}
                  aria-label="Previous video"
                  className={`absolute left-0 top-1/2 -translate-y-1/2 z-30 w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center border transition-all duration-300 cursor-pointer ${
                    isLight
                      ? 'bg-white/95 text-[#121212] border-[#E2DDD5] shadow-[0_4px_14px_rgba(0,0,0,0.06),0_2px_10px_rgba(255,0,84,0.07)] hover:border-[#FF0054]/40 hover:text-[#FF0054] hover:scale-105'
                      : 'bg-[#161616]/95 text-white border-white/15 shadow-[0_6px_18px_rgba(0,0,0,0.55),0_2px_10px_rgba(255,0,84,0.08)] hover:border-[#FF0054]/45 hover:text-[#FF0054] hover:scale-105'
                  }`}
                >
                  <ChevronLeft className="w-4 h-4 stroke-[2.25]" />
                </button>
              )}

              {/* External Right Arrow */}
              {slides.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => goToSlide(safeIndex + 1, 1, e)}
                  aria-label="Next video"
                  className={`absolute right-0 top-1/2 -translate-y-1/2 z-30 w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center border transition-all duration-300 cursor-pointer ${
                    isLight
                      ? 'bg-white/95 text-[#121212] border-[#E2DDD5] shadow-[0_4px_14px_rgba(0,0,0,0.06),0_2px_10px_rgba(255,0,84,0.07)] hover:border-[#FF0054]/40 hover:text-[#FF0054] hover:scale-105'
                      : 'bg-[#161616]/95 text-white border-white/15 shadow-[0_6px_18px_rgba(0,0,0,0.55),0_2px_10px_rgba(255,0,84,0.08)] hover:border-[#FF0054]/45 hover:text-[#FF0054] hover:scale-105'
                  }`}
                >
                  <ChevronRight className="w-4 h-4 stroke-[2.25]" />
                </button>
              )}

              {/* Subtle Low-#FF0054 Frame & Ambient Elevation */}
              <div
                onClick={handlePlayActive}
                onMouseEnter={() => setIsHovering(true)}
                onMouseLeave={() => setIsHovering(false)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handlePlayActive();
                  }
                }}
                aria-label={`Play ${activeSlide.title}`}
                className={`group relative rounded-[22px] sm:rounded-[24px] p-[2px] cursor-pointer transition-all duration-500 ${
                  isLight
                    ? 'bg-gradient-to-br from-[#FF0054]/25 via-[#181818] to-[#FF0054]/20 shadow-[0_22px_48px_-14px_rgba(0,0,0,0.22),0_10px_28px_-10px_rgba(255,0,84,0.10)] hover:shadow-[0_26px_54px_-14px_rgba(0,0,0,0.26),0_12px_32px_-8px_rgba(255,0,84,0.16)]'
                    : 'bg-gradient-to-br from-[#FF0054]/30 via-white/15 to-[#FF0054]/20 shadow-[0_24px_56px_-14px_rgba(0,0,0,0.85),0_10px_28px_-10px_rgba(255,0,84,0.12)] hover:shadow-[0_26px_60px_-14px_rgba(0,0,0,0.9),0_12px_32px_-8px_rgba(255,0,84,0.18)]'
                }`}
              >
                {/* Inner Video Viewport */}
                <div className="relative aspect-[16/10] w-full rounded-[20px] sm:rounded-[22px] bg-black overflow-hidden ring-1 ring-black/90">
                  <AnimatePresence initial={false} mode="wait" custom={direction}>
                    <motion.div
                      key={activeSlide.id}
                      custom={direction}
                      initial={{ opacity: 0, x: direction * 36 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -direction * 36 }}
                      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-0 w-full h-full"
                    >
                      {!parsedActive.isEmbed && activeSlide.videoUrl ? (
                        <video
                          ref={previewVideoRef}
                          src={activeSlide.videoUrl}
                          poster={activeSlide.poster}
                          muted={isMuted}
                          loop
                          playsInline
                          preload="metadata"
                          onLoadedMetadata={(e) => {
                            const formatted = formatDuration(e.currentTarget.duration);
                            if (formatted) {
                              setSlideDurations((prev) =>
                                prev[activeSlide.id] === formatted
                                  ? prev
                                  : { ...prev, [activeSlide.id]: formatted }
                              );
                            }
                          }}
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      ) : activeSlide.format === '9:16' ? (
                        <div className="relative w-full h-full flex items-center justify-center bg-black overflow-hidden">
                          <img
                            src={activeSlide.poster}
                            alt=""
                            aria-hidden="true"
                            className="absolute inset-0 w-full h-full object-cover blur-xl opacity-45 scale-110"
                          />
                          {isHovering && hoverEmbedUrl ? (
                            <iframe
                              ref={embedIframeRef}
                              src={hoverEmbedUrl}
                              title={activeSlide.title}
                              className="relative z-10 h-full w-auto aspect-[9/16] border-0 pointer-events-none shadow-2xl"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            />
                          ) : (
                            <img
                              src={activeSlide.poster}
                              alt={activeSlide.title}
                              className="relative z-10 h-full w-auto aspect-[9/16] object-cover shadow-2xl transition-transform duration-700 group-hover:scale-105"
                            />
                          )}
                        </div>
                      ) : (
                        <div className="relative w-full h-full bg-black overflow-hidden">
                          <img
                            src={activeSlide.poster}
                            alt={activeSlide.title}
                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                          {isHovering && hoverEmbedUrl && (
                            <iframe
                              ref={embedIframeRef}
                              src={hoverEmbedUrl}
                              title={activeSlide.title}
                              className="absolute inset-0 w-full h-full border-0 pointer-events-none scale-[1.06]"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            />
                          )}
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>

                  {/* Top & Bottom Readability Gradient */}
                  <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/85 via-black/15 to-black/30 transition-opacity duration-300 group-hover:opacity-95 pointer-events-none" />

                  {/* Top Badges Row */}
                  <div className="absolute top-3.5 left-3.5 right-3.5 sm:top-4 sm:right-4 sm:left-4 z-20 flex items-center justify-between gap-2 pointer-events-none">
                    {/* Top-Left Category Pill */}
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-[#FF0054]/25 text-white max-w-[72%]">
                      <Clapperboard className="w-3.5 h-3.5 text-white/90 flex-shrink-0" />
                      <span className="text-[10px] sm:text-[11px] font-heading font-semibold uppercase tracking-wider truncate">
                        {activeSlide.kicker}
                      </span>
                    </div>

                    {/* Top-Right Duration / Counter Pill */}
                    <div className="inline-flex items-center px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-[11px] font-mono font-medium text-white/90 tabular-nums flex-shrink-0">
                      {activeDurationLabel}
                    </div>
                  </div>

                  {/* Center Frosted Glass Play Button (fades out while playing on hover) */}
                  <div
                    className={`absolute inset-0 z-10 flex items-center justify-center pointer-events-none transition-all duration-300 ${
                      isHovering ? 'opacity-0 scale-90' : 'opacity-100 scale-100'
                    }`}
                  >
                    <div className="w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-full bg-white/15 backdrop-blur-md border border-white/30 flex items-center justify-center shadow-[0_10px_30px_rgba(0,0,0,0.45)] transition-all duration-300 group-hover:scale-105 group-hover:border-[#FF0054]/45 group-hover:bg-white/20">
                      <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-black/25 border border-white/20 flex items-center justify-center">
                        <Play className="w-5 h-5 sm:w-6 sm:h-6 text-white fill-white ml-0.5" />
                      </div>
                    </div>
                  </div>

                  {/* Bottom Caption & Action Controls */}
                  <div className="absolute bottom-0 inset-x-0 z-20 px-4 pb-3.5 pt-8 sm:px-5 sm:pb-4 flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-[10px] sm:text-[11px] font-heading font-bold uppercase tracking-wider text-[#FF0054]/85 block truncate">
                        CLIPSLAB MEDIA • {activeSlide.format}
                      </span>
                      <span className="font-heading font-bold text-xs sm:text-sm md:text-[15px] text-white uppercase tracking-wide block truncate mt-0.5">
                        {activeSlide.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        type="button"
                        onClick={handleFullscreenClick}
                        aria-label="Open fullscreen player"
                        title="Expand video"
                        className="w-8 h-8 rounded-full bg-black/45 hover:bg-black/75 border border-white/15 hover:border-[#FF0054]/40 text-white/90 hover:text-white backdrop-blur-md flex items-center justify-center transition-all cursor-pointer"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={handleToggleMute}
                        aria-label={isMuted ? 'Unmute preview' : 'Mute preview'}
                        title={isMuted ? 'Unmute' : 'Mute'}
                        className="w-8 h-8 rounded-full bg-black/45 hover:bg-black/75 border border-white/15 hover:border-[#FF0054]/40 text-white/90 hover:text-white backdrop-blur-md flex items-center justify-center transition-all cursor-pointer"
                      >
                        {isMuted ? (
                          <VolumeX className="w-3.5 h-3.5" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5 text-[#FF0054]" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Centered Pagination Dots Below Card */}
            {slides.length > 1 && (
              <div className="mt-4 flex items-center justify-center gap-2">
                {slides.map((slide, idx) => {
                  const isActive = idx === safeIndex;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={(e) => goToSlide(idx, idx > safeIndex ? 1 : -1, e)}
                      aria-label={`Show video ${idx + 1}: ${slide.title}`}
                      className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                        isActive
                          ? 'w-2.5 bg-[#FF0054] opacity-90 shadow-[0_0_8px_rgba(255,0,84,0.28)]'
                          : isLight
                            ? 'w-2.5 bg-black/15 hover:bg-black/30'
                            : 'w-2.5 bg-white/25 hover:bg-white/45'
                      }`}
                    />
                  );
                })}
              </div>
            )}
          </motion.div>
          )}
        </div>
      </div>
    </section>
  );
};
