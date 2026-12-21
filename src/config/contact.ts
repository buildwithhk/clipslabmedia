export const STUDIO_CONTACT_EMAIL = 'contact@clipslabmedia.com';

const DEFAULT_GOOGLE_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbyK2m2yffKAVDR6NJOfBuP1XxqvZsW0MfvtUy19-XQV7xJqr7lE8kt2nETR9oezAZ8KjA/exec';

export const GOOGLE_SCRIPT_URL = (
  import.meta.env.VITE_GOOGLE_SCRIPT_URL || DEFAULT_GOOGLE_SCRIPT_URL
).trim();

export const PROJECT_TYPES = [
  'Short-Form Video Editing',
  'Long-Form Video Editing',
  'AI Ad Production',
  'AI Product Commercial',
  'YouTube & Podcast Editing',
  'Social Media Video Content',
  'Other Creative Collaboration',
] as const;
