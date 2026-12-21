import React from 'react';
import { useTheme } from '../context/ThemeContext';
import { BookingWizard } from '../components/booking/BookingWizard';

interface BookPageProps {
  initialService?: string;
}

export const BookPage: React.FC<BookPageProps> = ({ initialService = '' }) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  return (
    <div
      className={`w-full min-h-[80vh] transition-colors duration-200 py-10 sm:py-14 ${
        isLight ? 'bg-[#F7F6F2] text-[#121212]' : 'bg-[#080808] text-white'
      }`}
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-2">
          <h1 className="font-heading font-extrabold text-3xl sm:text-5xl uppercase tracking-tight">
            START YOUR{' '}
            <span className="font-editorial-serif italic font-normal lowercase tracking-normal text-[#FF0054]">
              project
            </span>
            <span className="text-[#FF0054]">.</span>
          </h1>
          <p className={`text-sm sm:text-base max-w-2xl mx-auto ${isLight ? 'text-[#5E5A53]' : 'text-neutral-400'}`}>
            Select your service, share your project requirements, and request a consultation call. Our team reviews every brief before confirming scope and timelines.
          </p>
        </div>

        <div
          className={`p-6 sm:p-9 rounded-3xl border shadow-film ${
            isLight ? 'bg-white border-[#E2DDD5]' : 'bg-[#121212] border-white/10'
          }`}
        >
          <BookingWizard initialService={initialService} />
        </div>
      </div>
    </div>
  );
};
