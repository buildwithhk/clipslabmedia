import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, ArrowUpRight, Sun, Moon, ChevronDown } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface NavigationProps {
  currentPage: string;
  onNavigate: (page: string, subTarget?: string) => void;
  onOpenProjectModal: () => void;
}

const SERVICE_SUBLINKS = [
  { id: 'short_form_editing', label: 'Short-Form Video Editing' },
  { id: 'long_form_editing', label: 'Long-Form Video Editing' },
  { id: 'ai_ad_production', label: 'AI Ad Production' },
];

const WORK_SUBLINKS = [
  { id: 'Short-Form Editing', label: 'Short-Form Projects' },
  { id: 'Long-Form Editing', label: 'Long-Form Projects' },
  { id: 'AI Ad Production', label: 'AI Advertisement Projects' },
];

export const Navigation: React.FC<NavigationProps> = ({
  currentPage,
  onNavigate,
  onOpenProjectModal,
}) => {
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === 'light';

  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'services' | 'work' | null>(null);
  const [activeHomeSection, setActiveHomeSection] = useState<string>('home');

  useEffect(() => {
    if (currentPage !== 'home') {
      setActiveHomeSection(currentPage);
      return;
    }

    const updateActiveSectionFromScroll = () => {
      const scrollY = window.scrollY;
      setIsScrolled(scrollY > 15);

      const offset = 160;
      const sections: { id: string; domId: string }[] = [
        { id: 'contact', domId: 'contact-section' },
        { id: 'work', domId: 'work-section' },
        { id: 'services', domId: 'services-section' },
      ];

      let matched = 'home';
      for (const sec of sections) {
        const el = document.getElementById(sec.domId);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= offset) {
            matched = sec.id;
            break;
          }
        }
      }
      setActiveHomeSection(matched);
    };

    updateActiveSectionFromScroll();
    window.addEventListener('scroll', updateActiveSectionFromScroll, { passive: true });
    return () => window.removeEventListener('scroll', updateActiveSectionFromScroll);
  }, [currentPage]);

  const activeNavId = currentPage === 'home' ? activeHomeSection : currentPage;

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setOpenDropdown(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen]);

  const navLinks = [
    { id: 'home', label: 'Home' },
    { id: 'services', label: 'Services', hasDropdown: true },
    { id: 'work', label: 'Our Work', hasDropdown: true },
    { id: 'about', label: 'About' },
    { id: 'contact', label: 'Contact' },
  ];

  const handleLinkClick = (target: string, subTarget?: string) => {
    setMobileMenuOpen(false);
    setOpenDropdown(null);

    if (currentPage === 'home' && !subTarget) {
      if (target === 'home') {
        setActiveHomeSection('home');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const sectionMap: Record<string, string> = {
        services: 'services-section',
        work: 'work-section',
        contact: 'contact-section',
      };
      const sectionId = sectionMap[target];
      if (sectionId) {
        const el = document.getElementById(sectionId);
        if (el) {
          setActiveHomeSection(target);
          el.scrollIntoView({ behavior: 'smooth' });
          return;
        }
      }
    }

    onNavigate(target, subTarget);
  };

  return (
    <>
      {/* Sticky Minimal Navigation */}
      <header className="sticky top-0 z-40 w-full px-3 sm:px-6 lg:px-8 py-3 sm:py-4 transition-all duration-300">
        <div
          className={`max-w-7xl mx-auto rounded-full px-3.5 sm:px-5 lg:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-4 transition-all duration-300 ${
            isLight
              ? isScrolled
                ? 'bg-[#F7F6F2]/90 backdrop-blur-xl border border-[#E2DDD5] shadow-sm text-[#121212]'
                : 'bg-[#FFFFFF]/90 backdrop-blur-md border border-[#E2DDD5] text-[#121212]'
              : isScrolled
              ? 'bg-[#0E0E0E]/90 backdrop-blur-xl border border-white/10 shadow-[0_8px_30px_rgb(0,0,0,0.7)] text-white'
              : 'bg-[#141414]/85 backdrop-blur-md border border-white/10 text-white'
          }`}
        >
          {/* Brand Logo / Wordmark */}
          <button
            type="button"
            onClick={() => handleLinkClick('home')}
            className="flex items-center gap-2 sm:gap-2.5 group text-left focus:outline-none flex-shrink-0 cursor-pointer"
            aria-label="ClipsLab Media Home"
          >
            <div
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden border flex items-center justify-center transition-transform group-hover:scale-105 shadow-xs bg-black ${
                isLight ? 'border-[#E2DDD5]' : 'border-white/20'
              }`}
            >
              <img
                src="/assets/clips-lab-logo.png"
                alt="ClipsLab Media Logo"
                className="w-full h-full object-cover rounded-full"
              />
            </div>
            <div>
              <span
                className={`font-heading font-extrabold text-xs sm:text-sm lg:text-base tracking-tight uppercase block leading-none whitespace-nowrap ${
                  isLight ? 'text-[#121212]' : 'text-white'
                }`}
              >
                CLIPSLAB<span className="text-[#FF0054]">.</span>MEDIA
              </span>
              <span
                className={`hidden lg:block text-[9px] font-mono tracking-widest uppercase ${
                  isLight ? 'text-[#6B665E]' : 'text-neutral-400'
                }`}
              >
                VIDEO & AI AD STUDIO
              </span>
            </div>
          </button>

          {/* Desktop & Tablet Navigation Links (beside CLIPSLAB.MEDIA) */}
          <nav className="hidden sm:flex items-center gap-1 md:gap-2 lg:gap-3 text-[11px] md:text-[13px] lg:text-[14px] font-mono uppercase tracking-wider font-semibold">
            {navLinks.map((link) => {
              const isActive = activeNavId === link.id;
              const isDropdownOpen = openDropdown === link.id;
              const sublinks =
                link.id === 'services'
                  ? SERVICE_SUBLINKS
                  : link.id === 'work'
                  ? WORK_SUBLINKS
                  : null;

              return (
                <div
                  key={link.id}
                  className="relative"
                  onMouseEnter={() => {
                    if (link.hasDropdown) setOpenDropdown(link.id as 'services' | 'work');
                  }}
                  onMouseLeave={() => {
                    if (link.hasDropdown) setOpenDropdown(null);
                  }}
                >
                  <button
                    type="button"
                    onClick={() => handleLinkClick(link.id)}
                    className={`relative px-2.5 md:px-3.5 py-1.5 rounded-full transition-all cursor-pointer inline-flex items-center gap-1 whitespace-nowrap ${
                      isActive
                        ? isLight
                          ? 'bg-[#121212] text-white font-bold shadow-xs'
                          : 'bg-[#FF0054] text-white font-bold shadow-sm'
                        : isLight
                        ? 'text-[#5E5A53] hover:text-[#121212] hover:bg-[#EFECE6]/70'
                        : 'text-neutral-400 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <span>{link.label}</span>
                    {link.hasDropdown && (
                      <ChevronDown
                        className={`w-3 h-3 lg:w-3.5 lg:h-3.5 transition-transform duration-200 ${
                          isDropdownOpen ? 'rotate-180' : ''
                        }`}
                      />
                    )}
                  </button>

                  {/* Dropdown Submenu */}
                  <AnimatePresence>
                    {sublinks && isDropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.98 }}
                        transition={{ duration: 0.16 }}
                        className="absolute top-full left-0 pt-2 w-64 z-50"
                      >
                        <div
                          className={`rounded-2xl border p-2 shadow-xl backdrop-blur-xl ${
                            isLight
                              ? 'bg-white/95 border-[#E2DDD5] text-[#121212]'
                              : 'bg-[#141414]/95 border-white/15 text-white'
                          }`}
                        >
                          {sublinks.map((sub) => (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => handleLinkClick(link.id, sub.id)}
                              className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-mono uppercase tracking-wider flex items-center justify-between transition-colors cursor-pointer ${
                                isLight
                                  ? 'hover:bg-[#EFECE6] text-[#3E3A33] hover:text-[#121212]'
                                  : 'hover:bg-white/10 text-neutral-300 hover:text-white'
                              }`}
                            >
                              <span>{sub.label}</span>
                              <ArrowUpRight className="w-3.5 h-3.5 text-[#FF0054] opacity-80" />
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </nav>

          {/* Right Action Items */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 flex-shrink-0">
            {/* Theme Toggle Button */}
            <button
              type="button"
              onClick={toggleTheme}
              className={`p-2 rounded-full border transition-all cursor-pointer ${
                isLight
                  ? 'bg-white border-[#E2DDD5] text-[#121212] hover:bg-[#EFECE6]'
                  : 'bg-[#181818] border-white/10 text-white hover:bg-white/10'
              }`}
              title={isLight ? 'Switch to Dark Cinematic Theme' : 'Switch to Textured Ivory Theme'}
              aria-label="Toggle theme"
            >
              {isLight ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5 text-[#FF0054]" />}
            </button>

            {/* Primary CTA */}
            <button
              type="button"
              onClick={onOpenProjectModal}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3.5 md:px-4 lg:px-5 py-2 rounded-full text-[11px] lg:text-xs font-heading font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer whitespace-nowrap ${
                isLight
                  ? 'bg-[#121212] text-white hover:bg-[#262626] shadow-sm hover:scale-[1.02]'
                  : 'bg-[#FF0054] text-white hover:bg-[#e0004a] shadow-lg shadow-[#FF0054]/30 hover:scale-[1.02]'
              }`}
            >
              <span>Start a Project</span>
              <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className={`sm:hidden p-2 rounded-full border transition-colors cursor-pointer ${
                isLight
                  ? 'bg-white border-[#E2DDD5] text-[#121212]'
                  : 'bg-[#181818] border-white/10 text-white'
              }`}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Quick 5-Section Strip (visible below sm so the 5 sections stay on the front page) */}
        <nav
          aria-label="Primary sections"
          className={`sm:hidden mt-2 mx-auto rounded-full px-3 py-1.5 flex items-center justify-between gap-1 overflow-x-auto border text-[11px] font-mono uppercase tracking-wider font-semibold ${
            isLight
              ? 'bg-[#FFFFFF]/90 border-[#E2DDD5] text-[#121212]'
              : 'bg-[#141414]/90 border-white/10 text-white'
          }`}
        >
          {navLinks.map((link) => {
            const isActive = activeNavId === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleLinkClick(link.id)}
                className={`px-2.5 py-1 rounded-full whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? isLight
                      ? 'bg-[#121212] text-white font-bold'
                      : 'bg-[#FF0054] text-white font-bold'
                    : isLight
                    ? 'text-[#5E5A53] hover:text-[#121212]'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 sm:hidden animate-in fade-in duration-200">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />

          <div
            className={`fixed top-0 right-0 bottom-0 w-[84%] max-w-sm p-6 shadow-2xl flex flex-col justify-between transition-colors z-50 overflow-y-auto ${
              isLight ? 'bg-[#F7F6F2] text-[#121212] border-l border-[#E2DDD5]' : 'bg-[#0E0E0E] text-white border-l border-white/10'
            }`}
          >
            <div>
              <div className="flex items-center justify-between pb-5 border-b border-[#E2DDD5]/60 dark:border-white/10">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full overflow-hidden border flex items-center justify-center bg-black border-[#E2DDD5] dark:border-white/20">
                    <img src="/assets/clips-lab-logo.png" alt="ClipsLab Media Logo" className="w-full h-full object-cover rounded-full" />
                  </div>
                  <span className="font-heading font-extrabold text-sm uppercase tracking-tight">
                    CLIPSLAB<span className="text-[#FF0054]">.</span>MEDIA
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-full border border-[#E2DDD5] dark:border-white/10 cursor-pointer"
                  aria-label="Close navigation menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="py-5 flex flex-col space-y-2 text-base font-mono uppercase tracking-wider">
                {navLinks.map((link) => {
                  const sublinks =
                    link.id === 'services'
                      ? SERVICE_SUBLINKS
                      : link.id === 'work'
                      ? WORK_SUBLINKS
                      : null;

                  return (
                    <div key={link.id} className="space-y-1">
                      <button
                        type="button"
                        onClick={() => handleLinkClick(link.id)}
                        className={`w-full text-left py-2.5 px-3 rounded-lg transition-colors cursor-pointer flex items-center justify-between ${
                          activeNavId === link.id
                            ? isLight
                              ? 'bg-[#121212] font-bold text-white'
                              : 'bg-[#FF0054] font-bold text-white'
                            : isLight
                            ? 'text-[#5E5A53] hover:text-[#121212]'
                            : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        <span>{link.label}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 opacity-50" />
                      </button>

                      {sublinks && (
                        <div className="pl-4 space-y-1 border-l border-[#E2DDD5] dark:border-white/10 ml-3">
                          {sublinks.map((sub) => (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => handleLinkClick(link.id, sub.id)}
                              className={`w-full text-left py-1.5 px-2.5 rounded-md text-xs font-mono tracking-wider transition-colors cursor-pointer block ${
                                isLight
                                  ? 'text-[#66625B] hover:text-[#121212]'
                                  : 'text-neutral-400 hover:text-white'
                              }`}
                            >
                              {sub.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-5 border-t border-[#E2DDD5]/60 dark:border-white/10 space-y-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenProjectModal();
                }}
                className={`w-full py-3.5 px-4 rounded-full text-xs font-heading font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer ${
                  isLight
                    ? 'bg-[#121212] text-white'
                    : 'bg-[#FF0054] text-white hover:bg-[#e0004a] shadow-lg shadow-[#FF0054]/30'
                }`}
              >
                <span>Start a Project</span>
                <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
              <p className="text-[10px] font-mono text-center uppercase tracking-widest text-[#6B665E] dark:text-neutral-500">
                VIDEO EDITING & AI AD PRODUCTION AGENCY
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
