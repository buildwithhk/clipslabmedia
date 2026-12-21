import React from 'react';
import { Hero } from '../components/Hero';
import { ServicesSection } from '../components/ServicesSection';
import { FeaturedWork } from '../components/FeaturedWork';
import { WorkflowSection } from '../components/WorkflowSection';
import { WhyChooseSection } from '../components/WhyChooseSection';
import { ContactSection } from '../components/ContactSection';
import { ProjectItem, ServiceCategory } from '../types';
import { usePortfolio } from '../context/PortfolioContext';

interface HomePageProps {
  onStartProject: (serviceName?: string) => void;
  onExploreWork: () => void;
  onSelectProject: (project: ProjectItem) => void;
  onPlayVideo: (videoUrl: string, title: string, format?: '16:9' | '9:16') => void;
  onSelectService?: (serviceName: string) => void;
  onExploreService?: (serviceId: string) => void;
  onNavigateToWork: () => void;
  initialWorkCategory?: 'All' | ServiceCategory;
}

export const HomePage: React.FC<HomePageProps> = ({
  onStartProject,
  onExploreWork,
  onSelectProject,
  onPlayVideo,
  onSelectService,
  onExploreService,
  onNavigateToWork,
  initialWorkCategory = 'All',
}) => {
  const { showreelVideoUrl } = usePortfolio();

  return (
    <div className="w-full">
      {/* SECTION 2: HERO */}
      <Hero
        onStartProject={() => onStartProject('')}
        onExploreWork={onExploreWork}
        onPlayShowreel={() =>
          onPlayVideo(showreelVideoUrl, 'ClipsLab Media // Studio Showreel')
        }
        onPlayVideo={onPlayVideo}
      />

      {/* SECTION 3: SERVICES (WHAT WE DO) */}
      <ServicesSection
        onSelectService={onSelectService}
        onExploreService={onExploreService}
      />

      {/* SECTION 4: SELECTED WORK */}
      <FeaturedWork
        onSelectProject={onSelectProject}
        onPlayVideo={onPlayVideo}
        onViewAllWork={onNavigateToWork}
        onStartProject={(serviceName) => onStartProject(serviceName || '')}
        initialCategory={initialWorkCategory}
      />

      {/* SECTION 6: WORKFLOW */}
      <WorkflowSection />

      {/* SECTION 7: WHY CHOOSE CLIPSLAB MEDIA (PARTNER BENEFITS) */}
      <WhyChooseSection onCollaborate={() => onStartProject('')} />

      {/* SECTION 8: CONTACT */}
      <ContactSection onStartProject={(serviceName) => onStartProject(serviceName || '')} />
    </div>
  );
};
