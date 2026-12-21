import { ServiceCategory, VideoFormat } from '../types';

export interface PortfolioSectionMeta {
  id: ServiceCategory;
  code: string;
  label: string;
  workLabel: string;
  description: string;
  defaultFormat: VideoFormat;
  slug: string;
}

export const PORTFOLIO_SECTIONS: PortfolioSectionMeta[] = [
  {
    id: 'Short-Form Editing',
    code: '01',
    label: 'Short-Form Reels',
    workLabel: 'Short-Form Reels',
    description: 'High-retention vertical Reels, Shorts, and TikTok edits engineered to hook viewers.',
    defaultFormat: '9:16',
    slug: 'short-form',
  },
  {
    id: 'Long-Form Editing',
    code: '02',
    label: 'Long-Form Videos',
    workLabel: 'Long-Form Videos',
    description: 'Cinematic 16:9 YouTube storytelling, documentaries, and creator episodes.',
    defaultFormat: '16:9',
    slug: 'long-form',
  },
  {
    id: 'AI Ad Production',
    code: '03',
    label: 'AI Ads',
    workLabel: 'AI Ads',
    description: 'AI-powered product commercials, UGC spec ads, and brand campaigns.',
    defaultFormat: '9:16',
    slug: 'ai-ads',
  },
];

export const SERVICE_PORTFOLIO_CATEGORIES: {
  id: 'All' | ServiceCategory;
  label: string;
  workLabel: string;
  slug: string;
}[] = [
  { id: 'All', label: 'All Sections', workLabel: 'All Sections', slug: 'all' },
  ...PORTFOLIO_SECTIONS.map((s) => ({
    id: s.id,
    label: s.label,
    workLabel: s.workLabel,
    slug: s.slug,
  })),
];

/**
 * Maps both new service categories and legacy portfolio categories
 * to the three core ClipsLab Media service categories.
 */
export function normalizeProjectCategory(category?: string): ServiceCategory {
  if (!category) return 'AI Ad Production';
  const normalized = category.trim().toLowerCase();

  if (
    normalized === 'short-form editing' ||
    normalized === 'short-form video editing' ||
    normalized === 'short-form projects' ||
    normalized === 'short-form reels' ||
    normalized === 'social media creatives' ||
    normalized.includes('short-form') ||
    normalized.includes('short form') ||
    normalized.includes('reel') ||
    normalized.includes('shorts') ||
    normalized.includes('social media')
  ) {
    return 'Short-Form Editing';
  }

  if (
    normalized === 'long-form editing' ||
    normalized === 'long-form video editing' ||
    normalized === 'long-form projects' ||
    normalized === 'long-form videos' ||
    normalized.includes('long-form') ||
    normalized.includes('long form') ||
    normalized.includes('youtube') ||
    normalized.includes('documentar') ||
    normalized.includes('podcast') ||
    normalized.includes('vlog')
  ) {
    return 'Long-Form Editing';
  }

  return 'AI Ad Production';
}
