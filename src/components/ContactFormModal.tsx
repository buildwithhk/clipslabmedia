import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { BookingWizard } from './booking/BookingWizard';

interface ContactFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialService?: string;
}

export const ContactFormModal: React.FC<ContactFormModalProps> = ({
  isOpen,
  onClose,
  initialService = '',
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 lg:p-8 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className={`relative w-full max-w-3xl rounded-3xl shadow-2xl overflow-hidden my-4 border flex flex-col transition-colors ${
          isLight
            ? 'bg-[#F7F6F2] text-[#121212] border-[#E2DDD5]'
            : 'bg-[#121212] text-white border-white/15'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="px-5 sm:px-7 py-4 border-b border-[#E2DDD5] dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF0054] animate-pulse" />
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#5E5A53] dark:text-neutral-400">
              START A PROJECT // CLIPSLAB MEDIA
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-neutral-200 dark:hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close booking modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Interactive 6-Step Booking Wizard */}
        <div className="p-5 sm:p-7 overflow-y-auto max-h-[82vh]">
          <BookingWizard
            initialService={initialService}
            onClose={onClose}
            isModal={true}
          />
        </div>
      </div>
    </div>
  );
};
