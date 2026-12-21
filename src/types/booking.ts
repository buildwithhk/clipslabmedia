export type BookingServiceId = 'short_form' | 'long_form' | 'ai_ads';

export type BookingServiceName =
  | 'Short-Form Video Editing'
  | 'Long-Form Video Editing'
  | 'AI Ad Production';

export type EnquiryStatus =
  | 'New Enquiry'
  | 'Contact Pending'
  | 'Call Scheduled'
  | 'Discussion Completed'
  | 'Proposal Sent'
  | 'Awaiting Client Approval'
  | 'Project Confirmed'
  | 'In Production'
  | 'Review'
  | 'Delivered'
  | 'Closed'
  | 'Not Proceeding';

export interface DynamicRequirementField {
  name: string;
  label: string;
  type: 'text' | 'select' | 'multiselect' | 'radio';
  options?: string[];
  required?: boolean;
  placeholder?: string;
}

export interface BookingFormData {
  service_id: BookingServiceId | '';
  service_type: BookingServiceName | '';
  full_name: string;
  email: string;
  phone: string;
  company_name: string;
  website: string;
  client_type: string;
  project_requirements: Record<string, string | string[]>;
  budget: string;
  deadline: string;
  project_description: string;
  reference_links: string;
  consultation_method: string;
  preferred_date: string;
  preferred_time: string;
  privacy_accepted: boolean;
}

export interface ProjectEnquiry {
  id: string;
  created_at: string;
  updated_at: string;
  full_name: string;
  email: string;
  phone: string;
  company_name: string;
  website: string;
  client_type: string;
  service_type: BookingServiceName;
  project_requirements: Record<string, string | string[]>;
  budget: string;
  deadline: string;
  project_description: string;
  reference_links: string;
  consultation_method: string;
  preferred_date: string;
  preferred_time: string;
  privacy_accepted: boolean;
  status: EnquiryStatus;
  consultation_notes: string;
  proposed_pricing: string;
  estimated_delivery_date: string;
  consultation_completed: boolean;
  archived: boolean;
}

export interface EnquiryUpdatePayload {
  id: string;
  status?: EnquiryStatus;
  consultation_notes?: string;
  proposed_pricing?: string;
  estimated_delivery_date?: string;
  consultation_completed?: boolean;
  archived?: boolean;
}
