import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ALLOWED_SERVICES = [
  'Short-Form Video Editing',
  'Long-Form Video Editing',
  'AI Ad Production',
];

const ALLOWED_STATUSES = [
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

function getPaths(rootDir) {
  const dataDir = path.join(rootDir, 'local-data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  return {
    dataDir,
    enquiriesFile: path.join(dataDir, 'enquiries.json'),
    videosFile: path.join(dataDir, 'videos.json'),
    seedVideosFile: path.join(rootDir, 'public', 'api', 'videos.json'),
    phoneAlertsFile: path.join(dataDir, 'phone_alerts.json'),
    secretFile: path.join(dataDir, '.auth_secret'),
    adminUserPhp: path.join(rootDir, 'public', 'api', 'admin_config.user.php'),
    adminDefaultPhp: path.join(rootDir, 'public', 'api', 'admin_config.php'),
  };
}

function getAuthSecret(paths) {
  if (process.env.CLIPSLAB_AUTH_SECRET && process.env.CLIPSLAB_AUTH_SECRET.length >= 24) {
    return process.env.CLIPSLAB_AUTH_SECRET;
  }
  if (fs.existsSync(paths.secretFile)) {
    const val = fs.readFileSync(paths.secretFile, 'utf8').trim();
    if (val.length >= 24) return val;
  }
  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(paths.secretFile, generated, 'utf8');
  return generated;
}

function parsePhpAdminConfig(filePath) {
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, 'utf8');
  const userMatch = raw.match(/'userId'\s*=>\s*'([^']*)'/);
  const passMatch = raw.match(/'password'\s*=>\s*'([^']*)'/);
  if (!passMatch) return null;
  return {
    userId: userMatch ? userMatch[1] : 'harshit@5500',
    password: passMatch[1],
  };
}

function loadAdminCredentials(paths) {
  const envUser = process.env.CLIPSLAB_ADMIN_USER?.trim();
  const envPass = process.env.CLIPSLAB_ADMIN_PASSWORD?.trim();
  const fileCfg = parsePhpAdminConfig(paths.adminUserPhp) || parsePhpAdminConfig(paths.adminDefaultPhp);

  return {
    userId: envUser || fileCfg?.userId || 'harshit@5500',
    password: envPass || fileCfg?.password || 'Harshit@#PUKU8924',
  };
}

function base64UrlEncode(input) {
  return Buffer.from(input).toString('base64url');
}

function issueToken(userId, secret, ttlSeconds = 43200) {
  const payload = {
    sub: userId,
    role: 'owner',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(req, secret, queryToken = '') {
  const auth = req.headers['authorization'] || '';
  const custom = req.headers['x-admin-token'] || '';
  let token = '';
  if (typeof auth === 'string' && auth.toLowerCase().startsWith('bearer ')) {
    token = auth.slice(7).trim();
  } else if (typeof custom === 'string' && custom.trim()) {
    token = custom.trim();
  } else if (typeof queryToken === 'string' && queryToken.trim()) {
    token = queryToken.trim();
  }
  if (!token || !token.includes('.')) return null;

  const [encoded, sig] = token.split('.', 2);
  const expected = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const claims = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!claims || claims.exp < Math.floor(Date.now() / 1000)) return null;
    return claims;
  } catch {
    return null;
  }
}

function readJsonBody(req, maxBytes = 1_000_000) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > maxBytes) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, data) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

function loadEnquiries(filePath) {
  if (!fs.existsSync(filePath)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveEnquiries(filePath, list) {
  fs.writeFileSync(filePath, JSON.stringify(list, null, 2), 'utf8');
}

function getDefaultPhoneAlertConfig() {
  return {
    enabled: false,
    ntfyServer: 'https://ntfy.sh',
    ntfyTopic: '',
    telegramBotToken: '',
    telegramChatId: '',
    webhookUrl: '',
    updatedAt: '',
  };
}

function loadPhoneAlertConfig(filePath) {
  const defaults = getDefaultPhoneAlertConfig();
  if (!fs.existsSync(filePath)) return defaults;
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return {
      ...defaults,
      enabled: Boolean(parsed.enabled),
      ntfyServer: String(parsed.ntfyServer || 'https://ntfy.sh').replace(/\/+$/, '') || 'https://ntfy.sh',
      ntfyTopic: String(parsed.ntfyTopic || '').trim(),
      telegramBotToken: String(parsed.telegramBotToken || '').trim(),
      telegramChatId: String(parsed.telegramChatId || '').trim(),
      webhookUrl: String(parsed.webhookUrl || '').trim(),
      updatedAt: String(parsed.updatedAt || ''),
    };
  } catch {
    return defaults;
  }
}

function savePhoneAlertConfig(filePath, input) {
  let ntfyServer = String(input?.ntfyServer || 'https://ntfy.sh').trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(ntfyServer)) ntfyServer = 'https://ntfy.sh';

  let rawTopic = String(input?.ntfyTopic || '').trim();
  const urlMatch = rawTopic.match(/^(https?:\/\/[^/]+)\/(.+)$/i);
  if (urlMatch) {
    ntfyServer = urlMatch[1].replace(/\/+$/, '');
    rawTopic = urlMatch[2].replace(/^\/+|\/+$/g, '');
  }
  const ntfyTopic = rawTopic.replace(/[^a-zA-Z0-9_-]/g, '');

  let webhookUrl = String(input?.webhookUrl || '').trim();
  if (webhookUrl && !/^https?:\/\//i.test(webhookUrl)) webhookUrl = '';

  const cfg = {
    enabled: Boolean(input?.enabled),
    ntfyServer,
    ntfyTopic,
    telegramBotToken: String(input?.telegramBotToken || '').trim(),
    telegramChatId: String(input?.telegramChatId || '').trim(),
    webhookUrl,
    updatedAt: new Date().toISOString(),
  };

  fs.writeFileSync(filePath, JSON.stringify(cfg, null, 2), 'utf8');
  return cfg;
}

async function dispatchPhoneAlertsNode(enquiry, cfg, forceSend = false) {
  if (!forceSend && !cfg?.enabled) {
    return { skipped: true, ntfySent: false, telegramSent: false, webhookSent: false };
  }

  const fullName = String(enquiry?.full_name || 'New Lead').trim();
  const service = String(enquiry?.service_type || 'Project Enquiry').trim();
  const budget = String(enquiry?.budget || 'TBD').trim();
  const phone = String(enquiry?.phone || '').trim();
  const company = String(enquiry?.company_name || '').trim();
  const method = String(enquiry?.consultation_method || '').trim();
  const refId = String(enquiry?.id || 'CLM').trim();

  const title = `New Enquiry: ${fullName}`;
  const message = [
    `Service: ${service}`,
    `Budget: ${budget}`,
    phone ? `Phone / WhatsApp: ${phone}` : '',
    company ? `Brand: ${company}` : '',
    method ? `Consultation: ${method}` : '',
    `Ref: ${refId}`,
  ]
    .filter(Boolean)
    .join('\n');

  let ntfySent = false;
  let telegramSent = false;
  let webhookSent = false;

  if (cfg.ntfyTopic) {
    try {
      const ntfyUrl = `${cfg.ntfyServer.replace(/\/+$/, '')}/${encodeURIComponent(cfg.ntfyTopic)}`;
      const r = await fetch(ntfyUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          Title: title.replace(/[\r\n]+/g, ' '),
          Priority: 'high',
          Tags: 'bell,clapper',
          Click: 'https://clipslabmedia.com/#admin',
        },
        body: message,
      });
      ntfySent = r.ok;
    } catch {}
  }

  if (cfg.telegramBotToken && cfg.telegramChatId) {
    try {
      const tgUrl = `https://api.telegram.org/bot${encodeURIComponent(cfg.telegramBotToken)}/sendMessage`;
      const r = await fetch(tgUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: cfg.telegramChatId,
          text: `🔔 *${title}*\n\n${message}\n\nOpen Admin: https://clipslabmedia.com/#admin`,
          parse_mode: 'Markdown',
          disable_web_page_preview: true,
        }),
      });
      telegramSent = r.ok;
    } catch {}
  }

  if (cfg.webhookUrl) {
    try {
      const r = await fetch(cfg.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'new_enquiry',
          title,
          message,
          enquiry,
          sentAt: new Date().toISOString(),
        }),
      });
      webhookSent = r.ok;
    } catch {}
  }

  return { skipped: false, ntfySent, telegramSent, webhookSent };
}

export function createLocalApiMiddleware(rootDir) {
  const paths = getPaths(rootDir);
  const rateBuckets = new Map();
  const sseClients = new Set();

  function broadcastSseEvent(eventName, payload) {
    const frame = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const clientRes of sseClients) {
      try {
        clientRes.write(frame);
      } catch {
        sseClients.delete(clientRes);
      }
    }
  }

  return async function localApiMiddleware(req, res, next) {
    const reqUrl = new URL(req.url || '/', 'http://localhost');
    const pathname = reqUrl.pathname;

    if (
      pathname !== '/api/auth.php' &&
      pathname !== '/api/enquiries.php' &&
      pathname !== '/api/videos.php' &&
      pathname !== '/api/phone_alerts.php'
    ) {
      return next();
    }

    const secret = getAuthSecret(paths);

    // Handle /api/auth.php
    if (pathname === '/api/auth.php') {
      const creds = loadAdminCredentials(paths);

      if (req.method === 'GET') {
        const claims = verifyToken(req, secret);
        if (!claims) {
          return sendJson(res, 401, { status: 'error', authenticated: false, message: 'Authentication required.' });
        }
        return sendJson(res, 200, { status: 'success', authenticated: true, userId: creds.userId });
      }

      if (req.method === 'POST') {
        let body;
        try {
          body = await readJsonBody(req);
        } catch {
          return sendJson(res, 400, { status: 'error', message: 'Invalid JSON input' });
        }

        const action = body.action || 'login';
        if (action === 'login') {
          const inputId = String(body.userId || '').trim().toLowerCase();
          const inputPwd = String(body.password || '').trim();
          const validIds = ['admin', 'harsh', 'clipslab', 'harshit@5500', creds.userId.toLowerCase()];

          if (validIds.includes(inputId) && inputPwd === creds.password) {
            const token = issueToken(creds.userId, secret);
            return sendJson(res, 200, {
              status: 'success',
              authenticated: true,
              token,
              userId: creds.userId,
              message: 'Login successful',
            });
          }
          return sendJson(res, 401, {
            status: 'error',
            authenticated: false,
            message: 'Invalid User ID or Password. Please try again.',
          });
        }

        if (action === 'verify') {
          const claims = verifyToken(req, secret);
          if (!claims) return sendJson(res, 401, { status: 'error', message: 'Unauthorized.' });
          return sendJson(res, 200, { status: 'success', authenticated: true, userId: claims.sub });
        }

        if (action === 'get') {
          const claims = verifyToken(req, secret);
          if (!claims) return sendJson(res, 401, { status: 'error', message: 'Unauthorized.' });
          return sendJson(res, 200, { status: 'success', userId: creds.userId });
        }
      }

      return sendJson(res, 405, { status: 'error', message: 'Method not allowed' });
    }

    // Handle /api/videos.php
    if (pathname === '/api/videos.php') {
      if (!fs.existsSync(paths.videosFile) && fs.existsSync(paths.seedVideosFile)) {
        fs.copyFileSync(paths.seedVideosFile, paths.videosFile);
      }

      const loadVideosData = () => {
        const target = fs.existsSync(paths.videosFile) ? paths.videosFile : paths.seedVideosFile;
        if (!target || !fs.existsSync(target)) {
          return { status: 'empty', showreelVideoUrl: '', showreelThumbnail: '', heroSlides: [], projects: [] };
        }
        try {
          return JSON.parse(fs.readFileSync(target, 'utf8'));
        } catch {
          return { status: 'empty', showreelVideoUrl: '', showreelThumbnail: '', heroSlides: [], projects: [] };
        }
      };

      if (req.method === 'GET') {
        return sendJson(res, 200, loadVideosData());
      }

      if (req.method === 'POST') {
        let payload;
        try {
          payload = await readJsonBody(req, 15_000_000);
        } catch {
          return sendJson(res, 400, { status: 'error', message: 'Invalid or oversized JSON input.' });
        }

        const existing = loadVideosData();
        const showreelUrl =
          typeof payload.showreelVideoUrl === 'string' && payload.showreelVideoUrl.trim()
            ? payload.showreelVideoUrl.trim()
            : existing.showreelVideoUrl || '/assets/sample-reel.mp4';
        const showreelThumb =
          typeof payload.showreelThumbnail === 'string' && payload.showreelThumbnail.trim()
            ? payload.showreelThumbnail.trim()
            : existing.showreelThumbnail || '';
        const heroSlides = Array.isArray(payload.heroSlides)
          ? payload.heroSlides
          : existing.heroSlides || [];
        const projects = Array.isArray(payload.projects)
          ? payload.projects
          : existing.projects || [];

        const dataToSave = {
          status: 'success',
          showreelVideoUrl: showreelUrl,
          showreelThumbnail: showreelThumb,
          heroSlides,
          projects,
          updatedAt: new Date().toISOString(),
        };

        fs.writeFileSync(paths.videosFile, JSON.stringify(dataToSave, null, 2), 'utf8');
        return sendJson(res, 200, {
          status: 'success',
          message: 'Videos updated live on website successfully',
          data: dataToSave,
        });
      }

      return sendJson(res, 405, { status: 'error', message: 'Method not allowed' });
    }

    // Handle /api/phone_alerts.php
    if (pathname === '/api/phone_alerts.php') {
      const claims = verifyToken(req, secret);
      if (!claims) {
        return sendJson(res, 401, { status: 'error', message: 'Unauthorized. Owner authentication required.' });
      }

      if (req.method === 'GET') {
        return sendJson(res, 200, {
          status: 'success',
          config: loadPhoneAlertConfig(paths.phoneAlertsFile),
        });
      }

      if (req.method === 'POST') {
        let body;
        try {
          body = await readJsonBody(req);
        } catch {
          return sendJson(res, 400, { status: 'error', message: 'Invalid JSON input.' });
        }
        const action = String(body.action || 'save').trim();
        const incoming = body.config && typeof body.config === 'object' ? body.config : body;

        if (action === 'test') {
          const cfg = savePhoneAlertConfig(paths.phoneAlertsFile, incoming);
          const sampleEnquiry =
            body.enquiry && typeof body.enquiry === 'object'
              ? body.enquiry
              : {
                  id: `TEST-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
                  full_name: 'Test Phone Alert',
                  service_type: 'AI Ad Production',
                  budget: '₹25,000 - ₹50,000',
                  phone: '+91 9876543210',
                  company_name: 'ClipsLab Media',
                  consultation_method: 'Phone Call',
                };
          const results = await dispatchPhoneAlertsNode(sampleEnquiry, cfg, true);
          return sendJson(res, 200, { status: 'success', config: cfg, results });
        }

        const saved = savePhoneAlertConfig(paths.phoneAlertsFile, incoming);
        return sendJson(res, 200, { status: 'success', config: saved, message: 'Phone alert settings saved.' });
      }

      return sendJson(res, 405, { status: 'error', message: 'Method not allowed' });
    }

    // Handle /api/enquiries.php
    if (pathname === '/api/enquiries.php') {
      if (req.method === 'POST') {
        let body;
        try {
          body = await readJsonBody(req);
        } catch {
          return sendJson(res, 400, { status: 'error', message: 'Invalid JSON request body.' });
        }

        if (body.honeypot || body.website_hp) {
          return sendJson(res, 200, { status: 'success', referenceId: 'CLM-IGNORED', ignored: true });
        }

        const ip = req.socket?.remoteAddress || '127.0.0.1';
        const nowMs = Date.now();
        const recent = (rateBuckets.get(ip) || []).filter((ts) => nowMs - ts < 600_000);
        if (recent.length >= 6) {
          return sendJson(res, 429, {
            status: 'error',
            message: 'Too many submissions. Please wait a few minutes or email contact@clipslabmedia.com.',
          });
        }
        recent.push(nowMs);
        rateBuckets.set(ip, recent);

        const fullName = String(body.full_name || '').trim();
        const email = String(body.email || '').trim();
        const phone = String(body.phone || '').trim();
        const companyName = String(body.company_name || '').trim();
        const website = String(body.website || '').trim();
        const clientType = String(body.client_type || '').trim();
        const serviceType = String(body.service_type || '').trim();
        const budget = String(body.budget || '').trim();
        const deadline = String(body.deadline || '').trim();
        const projectDescription = String(body.project_description || '').trim();
        const referenceLinks = String(body.reference_links || '').trim();
        const consultationMethod = String(body.consultation_method || '').trim();
        const preferredDate = String(body.preferred_date || '').trim();
        const preferredTime = String(body.preferred_time || '').trim();
        const privacyAccepted = Boolean(body.privacy_accepted);
        const projectRequirements =
          body.project_requirements && typeof body.project_requirements === 'object'
            ? body.project_requirements
            : {};

        if (fullName.length < 2) return sendJson(res, 422, { status: 'error', message: 'Full name is required.' });
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return sendJson(res, 422, { status: 'error', message: 'A valid email address is required.' });
        if (phone.replace(/\D+/g, '').length < 7) return sendJson(res, 422, { status: 'error', message: 'A valid WhatsApp / phone number is required.' });
        if (!clientType) return sendJson(res, 422, { status: 'error', message: 'Client type is required.' });
        if (!ALLOWED_SERVICES.includes(serviceType)) return sendJson(res, 422, { status: 'error', message: 'Valid service type is required.' });
        if (serviceType === 'AI Ad Production' && !String(projectRequirements.product_name || '').trim()) {
          return sendJson(res, 422, { status: 'error', message: 'Product / Brand Name is required for AI Ad Production.' });
        }
        if (!budget) return sendJson(res, 422, { status: 'error', message: 'Estimated budget is required.' });
        if (!deadline) return sendJson(res, 422, { status: 'error', message: 'Project timeline is required.' });
        if (projectDescription.length < 5) return sendJson(res, 422, { status: 'error', message: 'Please provide additional project details.' });
        if (!consultationMethod) return sendJson(res, 422, { status: 'error', message: 'Preferred consultation method is required.' });
        if (!privacyAccepted) return sendJson(res, 422, { status: 'error', message: 'Privacy policy acceptance is required.' });

        const list = loadEnquiries(paths.enquiriesFile);
        const year = new Date().getFullYear();
        const refId = `CLM-${year}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
        const nowIso = new Date().toISOString();

        const record = {
          id: refId,
          created_at: nowIso,
          updated_at: nowIso,
          full_name: fullName,
          email,
          phone,
          company_name: companyName,
          website,
          client_type: clientType,
          service_type: serviceType,
          project_requirements: projectRequirements,
          budget,
          deadline,
          project_description: projectDescription,
          reference_links: referenceLinks,
          consultation_method: consultationMethod,
          preferred_date: preferredDate,
          preferred_time: preferredTime,
          privacy_accepted: true,
          status: 'New Enquiry',
          consultation_notes: '',
          proposed_pricing: '',
          estimated_delivery_date: '',
          consultation_completed: false,
          archived: false,
        };

        list.unshift(record);
        saveEnquiries(paths.enquiriesFile, list);
        broadcastSseEvent('new_enquiry', { enquiry: record });

        const phoneAlertCfg = loadPhoneAlertConfig(paths.phoneAlertsFile);
        const phoneAlertRes = await dispatchPhoneAlertsNode(record, phoneAlertCfg, false);

        return sendJson(res, 201, {
          status: 'success',
          referenceId: refId,
          enquiry: record,
          notifications: {
            ownerMailSent: false,
            customerMailSent: false,
            googleScriptSent: false,
            phoneAlertSent: Boolean(
              phoneAlertRes.ntfySent || phoneAlertRes.telegramSent || phoneAlertRes.webhookSent
            ),
          },
        });
      }

      // Protected Admin Operations
      const queryToken = reqUrl.searchParams.get('token') || '';
      const claims = verifyToken(req, secret, queryToken);
      if (!claims) {
        return sendJson(res, 401, { status: 'error', message: 'Unauthorized. Owner authentication required.' });
      }

      if (req.method === 'GET' && reqUrl.searchParams.get('stream') === '1') {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, no-transform');
        res.setHeader('Connection', 'keep-alive');
        res.flushHeaders?.();
        res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, time: new Date().toISOString() })}\n\n`);

        sseClients.add(res);
        const heartbeat = setInterval(() => {
          try {
            res.write(': ping\n\n');
          } catch {
            clearInterval(heartbeat);
            sseClients.delete(res);
          }
        }, 25000);

        req.on('close', () => {
          clearInterval(heartbeat);
          sseClients.delete(res);
        });
        return;
      }

      if (req.method === 'GET') {
        const service = reqUrl.searchParams.get('service') || '';
        const status = reqUrl.searchParams.get('status') || '';
        const search = (reqUrl.searchParams.get('search') || '').trim().toLowerCase();
        const archivedParam = reqUrl.searchParams.get('archived') || '0';

        let list = loadEnquiries(paths.enquiriesFile);
        if (archivedParam === '1' || archivedParam === 'true') {
          list = list.filter((item) => Boolean(item.archived));
        } else if (archivedParam !== 'all') {
          list = list.filter((item) => !item.archived);
        }
        if (service && service !== 'All') {
          list = list.filter((item) => item.service_type === service);
        }
        if (status && status !== 'All') {
          list = list.filter((item) => item.status === status);
        }
        if (search) {
          list = list.filter(
            (item) =>
              item.full_name.toLowerCase().includes(search) ||
              item.email.toLowerCase().includes(search) ||
              (item.company_name || '').toLowerCase().includes(search) ||
              item.id.toLowerCase().includes(search)
          );
        }

        return sendJson(res, 200, { status: 'success', enquiries: list, total: list.length });
      }

      if (req.method === 'PATCH') {
        let body;
        try {
          body = await readJsonBody(req);
        } catch {
          return sendJson(res, 400, { status: 'error', message: 'Invalid JSON.' });
        }
        if (!body.id) return sendJson(res, 400, { status: 'error', message: 'Enquiry ID is required.' });

        const list = loadEnquiries(paths.enquiriesFile);
        const idx = list.findIndex((item) => item.id === body.id);
        if (idx === -1) return sendJson(res, 404, { status: 'error', message: 'Enquiry not found.' });

        if (body.status !== undefined) {
          if (!ALLOWED_STATUSES.includes(body.status)) {
            return sendJson(res, 422, { status: 'error', message: 'Invalid status value.' });
          }
          list[idx].status = body.status;
        }
        if (body.consultation_notes !== undefined) list[idx].consultation_notes = String(body.consultation_notes);
        if (body.proposed_pricing !== undefined) list[idx].proposed_pricing = String(body.proposed_pricing);
        if (body.estimated_delivery_date !== undefined) list[idx].estimated_delivery_date = String(body.estimated_delivery_date);
        if (body.consultation_completed !== undefined) list[idx].consultation_completed = Boolean(body.consultation_completed);
        if (body.archived !== undefined) list[idx].archived = Boolean(body.archived);
        list[idx].updated_at = new Date().toISOString();

        saveEnquiries(paths.enquiriesFile, list);
        return sendJson(res, 200, { status: 'success', enquiry: list[idx] });
      }

      if (req.method === 'DELETE') {
        const id = reqUrl.searchParams.get('id') || '';
        if (!id) return sendJson(res, 400, { status: 'error', message: 'Enquiry ID is required.' });
        const list = loadEnquiries(paths.enquiriesFile);
        const next = list.filter((item) => item.id !== id);
        saveEnquiries(paths.enquiriesFile, next);
        return sendJson(res, 200, { status: 'success', deletedId: id });
      }

      return sendJson(res, 405, { status: 'error', message: 'Method not allowed' });
    }

    return next();
  };
}
