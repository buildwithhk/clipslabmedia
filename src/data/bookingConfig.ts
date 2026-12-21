import {
  BookingServiceId,
  BookingServiceName,
  DynamicRequirementField,
  EnquiryStatus,
} from '../types/booking';

export const BOOKING_SERVICES: {
  id: BookingServiceId;
  name: BookingServiceName;
  description: string;
  icon: 'vertical-video' | 'widescreen-video' | 'product-ad';
  highlight?: boolean;
}[] = [
  {
    id: 'short_form',
    name: 'Short-Form Video Editing',
    description: 'Reels, Shorts, Podcast Clips and Social Media Videos.',
    icon: 'vertical-video',
  },
  {
    id: 'long_form',
    name: 'Long-Form Video Editing',
    description: 'YouTube Videos, Interviews, Educational Videos and Documentaries.',
    icon: 'widescreen-video',
  },
  {
    id: 'ai_ads',
    name: 'AI Ad Production',
    description: 'AI Commercials, Product Ads and UGC-Style Advertisements.',
    icon: 'product-ad',
  },
];

export const CLIENT_TYPE_OPTIONS = [
  'Content Creator',
  'YouTuber',
  'Influencer',
  'D2C Brand',
  'E-commerce Business',
  'Startup',
  'Marketing Agency',
  'Educator',
  'Other',
];

export const DYNAMIC_REQUIREMENTS_BY_SERVICE: Record<
  BookingServiceId,
  DynamicRequirementField[]
> = {
  short_form: [
    {
      name: 'content_type',
      label: 'What type of content do you need?',
      type: 'multiselect',
      options: [
        'Instagram Reels',
        'YouTube Shorts',
        'Podcast Clips',
        'Talking Head Videos',
        'Promotional Videos',
        'Other',
      ],
    },
    {
      name: 'video_quantity',
      label: 'How many videos do you need?',
      type: 'select',
      options: [
        '1-5 Videos',
        '5-10 Videos',
        '10-20 Videos',
        '20-30 Videos',
        '30+ Videos',
        'Ongoing Monthly Editing',
      ],
    },
    {
      name: 'raw_footage',
      label: 'Do you already have raw footage?',
      type: 'radio',
      options: ['Yes', 'No', 'Partially'],
    },
    {
      name: 'video_duration',
      label: 'Preferred video duration',
      type: 'select',
      options: [
        'Under 30 Seconds',
        '30-60 Seconds',
        '60-90 Seconds',
        'Flexible',
      ],
    },
    {
      name: 'editing_style',
      label: 'Preferred editing style',
      type: 'multiselect',
      options: [
        'Minimal and Clean',
        'Cinematic',
        'Fast-Paced',
        'Podcast Style',
        'Motion Graphics',
        'Reference-Based',
      ],
    },
  ],
  long_form: [
    {
      name: 'content_type',
      label: 'What type of videos do you need?',
      type: 'multiselect',
      options: [
        'YouTube Videos',
        'Interviews',
        'Podcasts',
        'Educational Videos',
        'Documentaries',
        'Brand Videos',
      ],
    },
    {
      name: 'video_quantity',
      label: 'Number of videos',
      type: 'select',
      options: [
        '1 Video',
        '2-4 Videos',
        '5-10 Videos',
        'Ongoing Monthly Editing',
      ],
    },
    {
      name: 'raw_footage_duration',
      label: 'Average raw footage duration',
      type: 'select',
      options: [
        'Under 30 Minutes',
        '30-60 Minutes',
        '1-2 Hours',
        '2-4 Hours',
        '4+ Hours',
      ],
    },
    {
      name: 'final_duration',
      label: 'Expected final video duration',
      type: 'select',
      options: [
        'Under 10 Minutes',
        '10-20 Minutes',
        '20-30 Minutes',
        '30-60 Minutes',
        '60+ Minutes',
      ],
    },
    {
      name: 'editing_style',
      label: 'Preferred editing style',
      type: 'multiselect',
      options: [
        'Cinematic',
        'Documentary',
        'Educational',
        'Talking Head',
        'Motion Graphics',
        'Storytelling',
      ],
    },
  ],
  ai_ads: [
    {
      name: 'product_name',
      label: 'Product / Brand Name',
      type: 'text',
      required: true,
      placeholder: 'e.g. Lumina Botanical Serum',
    },
    {
      name: 'product_category',
      label: 'Product Category',
      type: 'select',
      options: [
        'Beauty and Skincare',
        'Perfume and Fragrance',
        'Fashion and Lifestyle',
        'Food and Beverage',
        'Electronics',
        'Health and Wellness',
        'Home and Living',
        'Other',
      ],
    },
    {
      name: 'ad_type',
      label: 'What type of advertisement do you need?',
      type: 'multiselect',
      options: [
        'AI Product Commercial',
        'AI UGC-Style Advertisement',
        'Cinematic Brand Film',
        'Product Promotional Video',
        'Social Media Ad Variations',
      ],
    },
    {
      name: 'video_quantity',
      label: 'How many advertisements?',
      type: 'select',
      options: [
        '1 Video',
        '2-3 Videos',
        '4-5 Videos',
        '5+ Videos',
        'Ongoing Monthly Campaign',
      ],
    },
    {
      name: 'product_assets',
      label: 'Do you have product photographs or videos?',
      type: 'radio',
      options: ['Yes', 'No', 'Partially'],
    },
    {
      name: 'ad_objective',
      label: 'What is the primary objective?',
      type: 'select',
      options: [
        'Brand Awareness',
        'Product Promotion',
        'Sales and Conversions',
        'Social Media Engagement',
        'Product Launch',
      ],
    },
  ],
};

export const BUDGET_OPTIONS = [
  'Under ₹5,000',
  '₹5,000 - ₹10,000',
  '₹10,000 - ₹25,000',
  '₹25,000 - ₹50,000',
  '₹50,000 - ₹1,00,000',
  'Above ₹1,00,000',
  'Need a Recommendation',
];

export const DEADLINE_OPTIONS = [
  'Within 3 Days',
  'Within 1 Week',
  'Within 2 Weeks',
  'Within 1 Month',
  'Flexible',
];

export const CONSULTATION_METHODS = [
  'WhatsApp Call',
  'Phone Call',
  'Google Meet',
];

export const PREFERRED_TIME_SLOTS = [
  '10 AM - 12 PM',
  '12 PM - 2 PM',
  '2 PM - 4 PM',
  '4 PM - 6 PM',
  '6 PM - 8 PM',
];

export const ENQUIRY_STATUSES: EnquiryStatus[] = [
  'New Enquiry',
  'Contact Pending',
  'Call Scheduled',
  'Discussion Completed',
  'Proposal Sent',
  'Awaiting Client Approval',
  'Project Confirmed',
  'In Production',
  'Review',
  'Delivered',
  'Closed',
  'Not Proceeding',
];

export const BOOKING_STEP_TITLES = [
  { step: 1, short: 'Service', title: 'What Can We Create for You?' },
  { step: 2, short: 'Details', title: "Let's Get to Know You" },
  { step: 3, short: 'Requirements', title: 'Tell Us About Your Project' },
  { step: 4, short: 'Budget', title: 'Project Budget and Timeline' },
  { step: 5, short: 'Consultation', title: "Let's Discuss Your Project" },
  { step: 6, short: 'Review', title: 'Review Your Project Brief' },
];

export function resolveBookingServiceByInput(input?: string): {
  id: BookingServiceId | '';
  name: BookingServiceName | '';
} {
  if (!input) return { id: '', name: '' };
  const s = input.toLowerCase();
  if (s.includes('short')) {
    return { id: 'short_form', name: 'Short-Form Video Editing' };
  }
  if (s.includes('long')) {
    return { id: 'long_form', name: 'Long-Form Video Editing' };
  }
  if (s.includes('ai') || s.includes('ad') || s.includes('commercial') || s.includes('product')) {
    return { id: 'ai_ads', name: 'AI Ad Production' };
  }
  return { id: '', name: '' };
}
