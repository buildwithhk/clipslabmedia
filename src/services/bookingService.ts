import { GOOGLE_SCRIPT_URL, STUDIO_CONTACT_EMAIL } from '../config/contact';
import {
  BookingFormData,
  EnquiryUpdatePayload,
  ProjectEnquiry,
} from '../types/booking';

export interface BookingSubmitResult {
  success: boolean;
  referenceId?: string;
  enquiry?: ProjectEnquiry;
  notifications?: {
    ownerMailSent?: boolean;
    customerMailSent?: boolean;
    googleScriptSent?: boolean;
  };
  error?: string;
}

const ADMIN_TOKEN_KEY = 'clipslab_admin_auth_token';

export function getStoredAdminToken(): string {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredAdminToken(token: string): void {
  try {
    if (token) {
      sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    }
  } catch {}
}

export async function submitBookingEnquiry(
  data: BookingFormData,
  honeypot: string = ''
): Promise<BookingSubmitResult> {
  try {
    const response = await fetch('/api/enquiries.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...data,
        honeypot,
      }),
    });

    const parsed = await response.json().catch(() => null);

    if (!response.ok || !parsed || parsed.status !== 'success') {
      return {
        success: false,
        error:
          parsed?.message ||
          `Unable to submit enquiry (${response.status}). Please email ${STUDIO_CONTACT_EMAIL} directly.`,
      };
    }

    let gasSent = Boolean(parsed.notifications?.googleScriptSent);

    // If backend PHP didn't already forward to Apps Script (or running local Node dev), trigger Google Apps Script backup
    if (!gasSent && GOOGLE_SCRIPT_URL && parsed.enquiry && !parsed.ignored) {
      try {
        const reqEntries = Object.entries(parsed.enquiry.project_requirements || {})
          .map(([k, v]) => {
            const val = Array.isArray(v) ? v.join(', ') : String(v || '');
            return val ? `${k.replace(/_/g, ' ')}: ${val}` : '';
          })
          .filter(Boolean);

        const formattedBrief = [
          `Reference ID: ${parsed.enquiry.id}`,
          `Phone / WhatsApp: ${parsed.enquiry.phone}`,
          `Client Type: ${parsed.enquiry.client_type}`,
          parsed.enquiry.website ? `Website / Profile: ${parsed.enquiry.website}` : '',
          `Budget: ${parsed.enquiry.budget} | Deadline: ${parsed.enquiry.deadline}`,
          `Consultation: ${parsed.enquiry.consultation_method} (${parsed.enquiry.preferred_date || 'Flexible'} ${parsed.enquiry.preferred_time || ''})`,
          ...reqEntries,
          '',
          `Project Details: ${parsed.enquiry.project_description}`,
          parsed.enquiry.reference_links ? `Reference Links: ${parsed.enquiry.reference_links}` : '',
        ]
          .filter((line) => line !== '')
          .join('\n');

        const gasRes = await fetch(GOOGLE_SCRIPT_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'bookingEnquiry',
            ...parsed.enquiry,
            // Legacy-compatible aliases so both existing and updated Apps Script deployments log & email immediately
            name: parsed.enquiry.full_name,
            company: parsed.enquiry.company_name,
            projectType: parsed.enquiry.service_type,
            brief: formattedBrief,
            source: 'Start a Project Booking Form',
          }),
        });
        if (gasRes.ok) {
          gasSent = true;
        }
      } catch {
        // Non-fatal: primary database save already succeeded
      }
    }

    return {
      success: true,
      referenceId: parsed.referenceId || parsed.enquiry?.id,
      enquiry: parsed.enquiry,
      notifications: {
        ownerMailSent: Boolean(parsed.notifications?.ownerMailSent),
        customerMailSent: Boolean(parsed.notifications?.customerMailSent),
        googleScriptSent: gasSent,
      },
    };
  } catch (err) {
    console.error('Booking submission error:', err);
    return {
      success: false,
      error: `Network error submitting your enquiry. Please try again or email ${STUDIO_CONTACT_EMAIL}.`,
    };
  }
}

export async function fetchEnquiries(
  token: string,
  filters?: {
    service?: string;
    status?: string;
    search?: string;
    archived?: '0' | '1' | 'all';
  }
): Promise<{ success: boolean; enquiries: ProjectEnquiry[]; error?: string; unauthorized?: boolean }> {
  const params = new URLSearchParams();
  if (filters?.service) params.set('service', filters.service);
  if (filters?.status) params.set('status', filters.status);
  if (filters?.search) params.set('search', filters.search);
  if (filters?.archived) params.set('archived', filters.archived);

  try {
    const res = await fetch(`/api/enquiries.php?${params.toString()}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Admin-Token': token,
      },
      cache: 'no-store',
    });

    if (res.status === 401) {
      return { success: false, enquiries: [], unauthorized: true, error: 'Session expired. Please log in again.' };
    }

    const data = await res.json().catch(() => null);
    if (!res.ok || !data || data.status !== 'success') {
      return { success: false, enquiries: [], error: data?.message || 'Failed to load enquiries.' };
    }

    return { success: true, enquiries: data.enquiries || [] };
  } catch {
    return { success: false, enquiries: [], error: 'Unable to reach enquiry database API.' };
  }
}

export async function updateEnquiry(
  token: string,
  payload: EnquiryUpdatePayload
): Promise<{ success: boolean; enquiry?: ProjectEnquiry; error?: string }> {
  try {
    const res = await fetch('/api/enquiries.php', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'X-Admin-Token': token,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || data.status !== 'success') {
      return { success: false, error: data?.message || 'Failed to update enquiry.' };
    }
    return { success: true, enquiry: data.enquiry };
  } catch {
    return { success: false, error: 'Network error updating enquiry.' };
  }
}

export async function deleteEnquiry(
  token: string,
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch(`/api/enquiries.php?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Admin-Token': token,
      },
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || data.status !== 'success') {
      return { success: false, error: data?.message || 'Failed to delete enquiry.' };
    }
    return { success: true };
  } catch {
    return { success: false, error: 'Network error deleting enquiry.' };
  }
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const digits = phone.replace(/\D+/g, '');
  const formatted = digits.length === 10 ? `91${digits}` : digits;
  const encoded = encodeURIComponent(message);
  return formatted ? `https://wa.me/${formatted}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export function buildGoogleCalendarUrl(enquiry: ProjectEnquiry): string {
  const title = encodeURIComponent(`ClipsLab Consultation: ${enquiry.full_name} (${enquiry.id})`);
  const details = encodeURIComponent(
    `Service: ${enquiry.service_type}\nClient: ${enquiry.full_name} (${enquiry.client_type})\nPhone: ${enquiry.phone}\nEmail: ${enquiry.email}\nMethod: ${enquiry.consultation_method}\nBudget: ${enquiry.budget}\n\nBrief:\n${enquiry.project_description}`
  );
  const addGuest = encodeURIComponent(enquiry.email);

  let datesParam = '';
  if (enquiry.preferred_date) {
    const ymd = enquiry.preferred_date.replace(/-/g, '');
    const timeMap: Record<string, [string, string]> = {
      '10 AM - 12 PM': ['100000', '103000'],
      '12 PM - 2 PM': ['120000', '123000'],
      '2 PM - 4 PM': ['140000', '143000'],
      '4 PM - 6 PM': ['160000', '163000'],
      '6 PM - 8 PM': ['180000', '183000'],
    };
    const [startT, endT] = timeMap[enquiry.preferred_time] || ['110000', '113000'];
    datesParam = `&dates=${ymd}T${startT}/${ymd}T${endT}`;
  }

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&add=${addGuest}${datesParam}`;
}

export interface PhoneAlertConfig {
  enabled: boolean;
  ntfyServer: string;
  ntfyTopic: string;
  telegramBotToken: string;
  telegramChatId: string;
  webhookUrl: string;
  updatedAt?: string;
}

export interface PhoneAlertDispatchResult {
  skipped?: boolean;
  ntfySent: boolean;
  telegramSent: boolean;
  webhookSent: boolean;
}

export async function fetchPhoneAlertConfig(
  token: string
): Promise<{ success: boolean; config?: PhoneAlertConfig; error?: string }> {
  try {
    const res = await fetch('/api/phone_alerts.php', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Admin-Token': token,
      },
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || data.status !== 'success') {
      return { success: false, error: data?.message || 'Failed to load phone alert settings.' };
    }
    return { success: true, config: data.config };
  } catch {
    return { success: false, error: 'Network error loading phone alert settings.' };
  }
}

export async function savePhoneAlertConfig(
  token: string,
  config: PhoneAlertConfig
): Promise<{ success: boolean; config?: PhoneAlertConfig; error?: string }> {
  try {
    const res = await fetch('/api/phone_alerts.php', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'X-Admin-Token': token,
      },
      body: JSON.stringify({ action: 'save', config }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || data.status !== 'success') {
      return { success: false, error: data?.message || 'Failed to save phone alert settings.' };
    }
    return { success: true, config: data.config };
  } catch {
    return { success: false, error: 'Network error saving phone alert settings.' };
  }
}

export async function sendTestPhoneAlert(
  token: string,
  config: PhoneAlertConfig,
  enquiry?: Partial<ProjectEnquiry>
): Promise<{
  success: boolean;
  config?: PhoneAlertConfig;
  results?: PhoneAlertDispatchResult;
  error?: string;
}> {
  try {
    const res = await fetch('/api/phone_alerts.php', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'X-Admin-Token': token,
      },
      body: JSON.stringify({ action: 'test', config, enquiry }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || data.status !== 'success') {
      return { success: false, error: data?.message || 'Failed to send test phone alert.' };
    }
    return { success: true, config: data.config, results: data.results };
  } catch {
    return { success: false, error: 'Network error sending test phone alert.' };
  }
}
