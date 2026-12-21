/**
 * ClipsLab Media — Google Sheets & Email Notification Webhook
 * Synced 1:1 with the 6-Step "Start a Project" Interactive Booking Form
 * and the 27-column layout (A1:AA1) in Sheet1.
 *
 * Target Spreadsheet:
 * https://docs.google.com/spreadsheets/d/1R8ls_lMOL8c-EU45P5wN7Aa9WTI0pwomIarpZbYAtZA/edit
 */

const SPREADSHEET_ID = '1R8ls_lMOL8c-EU45P5wN7Aa9WTI0pwomIarpZbYAtZA';

// Leave empty ('') to write to your main (first) sheet tab (Sheet1).
const SHEET_NAME = '';

// Email ID(s) where submission notifications will be sent.
// Separate multiple email IDs with commas if needed.
const NOTIFICATION_EMAIL = 'contact@clipslabmedia.com';

// Complete column structure matching Sheet1!A1:AA1
const BOOKING_HEADERS = [
  'Your Name',
  'Email Address',
  'Company/Brand',
  'Project Type',
  'Project Brief & Visual Vision',
  'Reference ID',
  'Timestamp',
  'Status',
  'WhatsApp / Phone Number',
  'I Am A',
  'Website or Social Media Profile',
  'Content / Ad Type',
  'Video / Ad Quantity',
  'Raw Footage / Product Assets',
  'Preferred Video / Final Duration',
  'Raw Footage Duration (Long-Form)',
  'Editing Style',
  'Product / Brand Name (AI Ads)',
  'Product Category (AI Ads)',
  'Primary Ad Objective (AI Ads)',
  'Estimated Budget',
  'Project Deadline',
  'Reference Videos / Inspiration Links',
  'Preferred Consultation Method',
  'Preferred Consultation Date',
  'Preferred Consultation Time',
  'Privacy Policy Accepted',
];

function doGet() {
  return jsonResponse_({
    status: 'ok',
    service: 'ClipsLab Media Start-a-Project Webhook',
    spreadsheetId: SPREADSHEET_ID,
  });
}

function doPost(e) {
  try {
    const raw = parsePayload_(e);

    // Ignore honeypot spam submissions silently
    if (
      (raw.website_hp && String(raw.website_hp).trim() !== '') ||
      (raw.honeypot && String(raw.honeypot).trim() !== '')
    ) {
      return jsonResponse_({ status: 'success', ignored: true });
    }

    const reqs =
      raw.project_requirements && typeof raw.project_requirements === 'object'
        ? raw.project_requirements
        : {};

    const bookingPayload = {
      id: String(raw.id || 'CLM-' + Date.now()).trim(),
      status: String(raw.status || 'New Enquiry').trim(),
      service_type: String(raw.service_type || raw.projectType || '').trim(),
      full_name: String(raw.full_name || raw.name || '').trim(),
      email: String(raw.email || '').trim(),
      phone: String(raw.phone || '').trim(),
      client_type: String(raw.client_type || '').trim(),
      company_name: String(raw.company_name || raw.company || '').trim(),
      website: String(raw.website || '').trim(),
      project_requirements: reqs,
      budget: String(raw.budget || '').trim(),
      deadline: String(raw.deadline || '').trim(),
      project_description: String(raw.project_description || raw.brief || '').trim(),
      reference_links: String(raw.reference_links || '').trim(),
      consultation_method: String(raw.consultation_method || '').trim(),
      preferred_date: String(raw.preferred_date || '').trim(),
      preferred_time: String(raw.preferred_time || '').trim(),
      privacy_accepted: raw.privacy_accepted !== false ? 'Yes' : 'No',
    };

    if (!bookingPayload.full_name || !bookingPayload.email || !bookingPayload.service_type) {
      return jsonResponse_({
        status: 'error',
        message: 'Name, email address, and selected service are required.',
      });
    }

    const formattedTimestamp = appendBookingToSheet_(bookingPayload);
    sendBookingOwnerNotification_(bookingPayload, formattedTimestamp);
    sendBookingCustomerAcknowledgement_(bookingPayload);

    return jsonResponse_({
      status: 'success',
      referenceId: bookingPayload.id,
      timestamp: formattedTimestamp,
    });
  } catch (err) {
    return jsonResponse_({
      status: 'error',
      message: err && err.message ? err.message : String(err),
    });
  }
}

/**
 * Run this once inside Apps Script (Run -> testSetup) to verify permissions,
 * sheet appending across all 27 columns, and email notifications.
 */
function testSetup() {
  const samplePayload = {
    id: 'CLM-TEST-' + Math.floor(1000 + Math.random() * 9000),
    status: 'New Enquiry',
    service_type: 'AI Ad Production',
    full_name: 'Test Client (Setup Check)',
    email: NOTIFICATION_EMAIL || Session.getEffectiveUser().getEmail(),
    phone: '+91 98765 43210',
    client_type: 'D2C Brand',
    company_name: 'ClipsLab Test Brand',
    website: 'https://clipslabmedia.com',
    project_requirements: {
      product_name: 'Botanical Glow Serum',
      product_category: 'Beauty and Skincare',
      ad_type: ['AI Product Commercial', 'Social Media Ad Variations'],
      video_quantity: '2-3 Videos',
      product_assets: 'Yes',
      ad_objective: 'Sales and Conversions',
    },
    budget: '₹25,000 - ₹50,000',
    deadline: 'Within 2 Weeks',
    project_description: 'Test submission from Apps Script testSetup() verifying Start-a-Project columns and email notifications.',
    reference_links: 'https://youtube.com/@harsh.aifmve',
    consultation_method: 'Google Meet',
    preferred_date: '2026-12-25',
    preferred_time: '2 PM - 4 PM',
    privacy_accepted: 'Yes',
  };

  const formattedTimestamp = appendBookingToSheet_(samplePayload);
  sendBookingOwnerNotification_(samplePayload, formattedTimestamp);
  sendBookingCustomerAcknowledgement_(samplePayload);
}

function getTargetSheet_() {
  const ss = SPREADSHEET_ID
    ? SpreadsheetApp.openById(SPREADSHEET_ID)
    : SpreadsheetApp.getActiveSpreadsheet();

  let sheet = SHEET_NAME ? ss.getSheetByName(SHEET_NAME) : ss.getSheets()[0];
  if (!sheet && SHEET_NAME) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (!sheet) {
    throw new Error('Target worksheet not found in spreadsheet.');
  }

  return { ss: ss, sheet: sheet };
}

function appendBookingToSheet_(booking) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    const target = getTargetSheet_();
    const ss = target.ss;
    const sheet = target.sheet;

    if (sheet.getLastRow() === 0) {
      sheet.appendRow(BOOKING_HEADERS);
      sheet.getRange(1, 1, 1, BOOKING_HEADERS.length).setFontWeight('bold');
      sheet.setFrozenRows(1);
    }

    const timeZone = ss.getSpreadsheetTimeZone() || 'Asia/Kolkata';
    const formattedTimestamp = Utilities.formatDate(new Date(), timeZone, 'dd MMM yyyy, hh:mm a z');

    const r = booking.project_requirements || {};
    const contentOrAdType = formatVal_(r.content_type || r.ad_type);
    const assetsStatus = formatVal_(r.raw_footage || r.product_assets);
    const finalDuration = formatVal_(r.video_duration || r.final_duration);

    const row = [
      booking.full_name,
      booking.email,
      booking.company_name || 'N/A',
      booking.service_type,
      booking.project_description,
      booking.id,
      formattedTimestamp,
      booking.status,
      booking.phone || 'N/A',
      booking.client_type || 'N/A',
      booking.website || 'N/A',
      contentOrAdType || 'N/A',
      formatVal_(r.video_quantity) || 'N/A',
      assetsStatus || 'N/A',
      finalDuration || 'N/A',
      formatVal_(r.raw_footage_duration) || 'N/A',
      formatVal_(r.editing_style) || 'N/A',
      formatVal_(r.product_name) || 'N/A',
      formatVal_(r.product_category) || 'N/A',
      formatVal_(r.ad_objective) || 'N/A',
      booking.budget || 'N/A',
      booking.deadline || 'N/A',
      booking.reference_links || 'None',
      booking.consultation_method || 'N/A',
      booking.preferred_date || 'Flexible',
      booking.preferred_time || 'Flexible',
      booking.privacy_accepted,
    ];

    sheet.appendRow(row);
    return formattedTimestamp;
  } finally {
    lock.releaseLock();
  }
}

function formatVal_(val) {
  if (Array.isArray(val)) return val.join(', ');
  if (val === undefined || val === null) return '';
  return String(val).trim();
}

function formatRequirementsLines_(reqs) {
  if (!reqs || typeof reqs !== 'object') return [];
  const lines = [];
  Object.keys(reqs).forEach(function (k) {
    const formatted = formatVal_(reqs[k]);
    if (formatted) {
      const label = k.replace(/_/g, ' ').replace(/\b\w/g, function (c) {
        return c.toUpperCase();
      });
      lines.push({ label: label, value: formatted });
    }
  });
  return lines;
}

function sendBookingOwnerNotification_(booking, formattedTimestamp) {
  const recipient = (NOTIFICATION_EMAIL || '').trim() || Session.getEffectiveUser().getEmail();
  if (!recipient) return;

  const sheetUrl = 'https://docs.google.com/spreadsheets/d/' + SPREADSHEET_ID + '/edit';
  const subject = '[' + booking.id + '] New Project Enquiry: ' + booking.service_type + ' — ' + booking.full_name;
  const reqEntries = formatRequirementsLines_(booking.project_requirements);
  const reqText = reqEntries.map(function (e) { return e.label + ': ' + e.value; }).join('\n');

  const plainBody = [
    'New "Start a Project" Enquiry on ClipsLab Media',
    '================================================',
    'Reference ID: ' + booking.id,
    'Submitted At: ' + formattedTimestamp,
    'Selected Service: ' + booking.service_type,
    '',
    'Customer Details:',
    'Name: ' + booking.full_name,
    'Email: ' + booking.email,
    'WhatsApp / Phone: ' + booking.phone,
    'I Am A: ' + booking.client_type,
    'Company / Brand: ' + (booking.company_name || 'N/A'),
    'Website / Profile: ' + (booking.website || 'N/A'),
    '',
    'Service-Specific Answers:',
    reqText || 'Standard requirements',
    '',
    'Budget & Timeline:',
    'Estimated Budget: ' + booking.budget,
    'Project Deadline: ' + booking.deadline,
    '',
    'Additional Project Details:',
    booking.project_description,
    '',
    'Reference Links: ' + (booking.reference_links || 'None'),
    '',
    'Consultation Request:',
    'Method: ' + booking.consultation_method,
    'Preferred Date: ' + (booking.preferred_date || 'Flexible'),
    'Preferred Time: ' + (booking.preferred_time || 'Flexible'),
    '',
    'Open Google Sheet:',
    sheetUrl,
  ].join('\n');

  let reqRowsHtml = '';
  reqEntries.forEach(function (entry) {
    reqRowsHtml += emailRow_(entry.label, entry.value);
  });

  const htmlBody =
    '<div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;padding:24px;background:#121212;color:#ffffff;border-radius:16px;">' +
    '<div style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#FF0054;font-weight:bold;margin-bottom:6px;">ClipsLab Media • ' + escapeHtml_(booking.id) + '</div>' +
    '<h2 style="margin:0 0 18px;font-size:22px;color:#ffffff;">' + escapeHtml_(booking.service_type) + '</h2>' +
    '<table style="width:100%;border-collapse:collapse;background:#181818;border-radius:12px;overflow:hidden;">' +
    emailRow_('Reference ID', booking.id) +
    emailRow_('Submitted At', formattedTimestamp) +
    emailRow_('Your Name', booking.full_name) +
    emailRow_('Email Address', booking.email) +
    emailRow_('WhatsApp / Phone', booking.phone) +
    emailRow_('I Am A', booking.client_type) +
    emailRow_('Company / Brand', booking.company_name || 'N/A') +
    emailRow_('Website / Profile', booking.website || 'N/A') +
    reqRowsHtml +
    emailRow_('Estimated Budget', booking.budget) +
    emailRow_('Project Deadline', booking.deadline) +
    emailRow_('Consultation Method', booking.consultation_method) +
    emailRow_('Preferred Date & Time', (booking.preferred_date || 'Flexible') + ' | ' + (booking.preferred_time || 'Flexible')) +
    emailRow_('Reference Links', booking.reference_links || 'None') +
    '</table>' +
    '<div style="margin-top:18px;padding:16px;background:#181818;border-left:3px solid #FF0054;border-radius:8px;">' +
    '<div style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#a3a3a3;margin-bottom:8px;">Additional Project Details</div>' +
    '<div style="font-size:14px;line-height:1.6;color:#f5f5f5;white-space:pre-wrap;">' + escapeHtml_(booking.project_description) + '</div>' +
    '</div>' +
    '<div style="margin-top:20px;">' +
    '<a href="' + sheetUrl + '" style="display:inline-block;padding:12px 20px;background:#FF0054;color:#ffffff;text-decoration:none;font-weight:bold;font-size:12px;border-radius:999px;text-transform:uppercase;">Open Google Sheet</a>' +
    '</div>' +
    '</div>';

  const mailOptions = {
    to: recipient,
    name: 'ClipsLab Media Booking System',
    subject: subject,
    body: plainBody,
    htmlBody: htmlBody,
  };

  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(booking.email)) {
    mailOptions.replyTo = booking.email;
  }

  MailApp.sendEmail(mailOptions);
}

function sendBookingCustomerAcknowledgement_(booking) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(booking.email)) return;

  const subject = 'Project Enquiry Received (' + booking.id + ') — ClipsLab Media';
  const plainBody = [
    'Hi ' + booking.full_name + ',',
    '',
    'Thank you for reaching out to ClipsLab Media! Your project enquiry has been received.',
    '',
    'Enquiry Reference ID: ' + booking.id,
    'Selected Service: ' + booking.service_type,
    'Preferred Consultation: ' + booking.consultation_method + (booking.preferred_date ? ' (' + booking.preferred_date + ' ' + (booking.preferred_time || '') + ')' : ''),
    '',
    'What Happens Next:',
    '1. Our team will review your project brief and requirements.',
    '2. We will contact you to confirm consultation availability (your preferred time is a request, not a confirmed appointment).',
    '3. After our discussion, we will share scope, pricing, timeline, and project confirmation details.',
    '',
    'Reply to this email anytime with your Reference ID (' + booking.id + ').',
    '',
    'Best regards,',
    'ClipsLab Media',
    'contact@clipslabmedia.com',
  ].join('\n');

  const htmlBody =
    '<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#F7F6F2;color:#121212;border-radius:16px;border:1px solid #E2DDD5;">' +
    '<div style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#FF0054;font-weight:bold;margin-bottom:8px;">ClipsLab Media • Enquiry Confirmation</div>' +
    '<h2 style="margin:0 0 12px;font-size:22px;color:#121212;">Your Project Enquiry Has Been Received</h2>' +
    '<p style="font-size:14px;line-height:1.6;color:#3E3A33;">Hi ' + escapeHtml_(booking.full_name) + ', thank you for contacting ClipsLab Media. Our team is reviewing your brief for <strong>' + escapeHtml_(booking.service_type) + '</strong>.</p>' +
    '<div style="margin:18px 0;padding:16px;background:#FFFFFF;border:1px solid #E2DDD5;border-radius:12px;">' +
    '<div style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#5E5A53;">Enquiry Reference ID</div>' +
    '<div style="font-size:18px;font-weight:bold;color:#FF0054;margin-top:4px;">' + escapeHtml_(booking.id) + '</div>' +
    '<div style="font-size:12px;color:#5E5A53;margin-top:8px;">Consultation Preference: <strong>' + escapeHtml_(booking.consultation_method) + '</strong></div>' +
    '</div>' +
    '<p style="font-size:13px;line-height:1.6;color:#5E5A53;"><strong>Next Step:</strong> We will contact you shortly to arrange a quick consultation call and confirm availability before sharing scope, pricing, and timeline details.</p>' +
    '<p style="font-size:12px;color:#7D766D;margin-top:20px;">ClipsLab Media • Video Editing & AI Ad Production Agency<br/>contact@clipslabmedia.com</p>' +
    '</div>';

  MailApp.sendEmail({
    to: booking.email,
    name: 'ClipsLab Media',
    replyTo: NOTIFICATION_EMAIL,
    subject: subject,
    body: plainBody,
    htmlBody: htmlBody,
  });
}

function parsePayload_(e) {
  if (e && e.postData && e.postData.contents) {
    try {
      return JSON.parse(e.postData.contents);
    } catch (_) {}
  }
  return (e && e.parameter) || {};
}

function emailRow_(label, value) {
  return (
    '<tr>' +
    '<td style="padding:10px 14px;border-bottom:1px solid rgba(255,255,255,0.08);font-size:12px;color:#a3a3a3;width:180px;vertical-align:top;">' +
    escapeHtml_(label) +
    '</td>' +
    '<td style="padding:10px 14px;border-bottom:1px solid rgba(255,255,255,0.08);font-size:13px;color:#ffffff;font-weight:600;">' +
    escapeHtml_(value) +
    '</td>' +
    '</tr>'
  );
}

function escapeHtml_(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
