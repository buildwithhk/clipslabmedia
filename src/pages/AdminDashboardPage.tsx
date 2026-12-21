import React, { useState, useEffect, useRef, useCallback } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { useTheme } from '../context/ThemeContext';
import { parseVideoUrl, getEffectiveThumbnail } from '../utils/videoUtils';
import { PORTFOLIO_SECTIONS, normalizeProjectCategory } from '../utils/categoryUtils';
import { VideoFormat, ProjectCategory, ProjectItem, HeroSlideItem, ServiceCategory } from '../types';
import { ProjectEnquiry } from '../types/booking';
import { EnquiriesManager } from '../components/admin/EnquiriesManager';
import {
  fetchEnquiries,
  getStoredAdminToken,
  setStoredAdminToken,
  PhoneAlertConfig,
  fetchPhoneAlertConfig,
  savePhoneAlertConfig,
  sendTestPhoneAlert,
} from '../services/bookingService';
import {
  playEnquiryAlertSound,
  getBrowserNotificationPermission,
  requestBrowserNotificationPermission,
  triggerBrowserNotification,
  registerAlertServiceWorker,
} from '../utils/notificationAlert';
import {
  Video,
  Play,
  Save,
  Trash2,
  Plus,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Check,
  AlertCircle,
  ExternalLink,
  Copy,
  RotateCcw,
  Film,
  Smartphone,
  Monitor,
  Sparkles,
  Link2,
  Layers,
  Settings,
  Lock,
  Unlock,
  KeyRound,
  Eye,
  EyeOff,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  Edit3,
  Upload,
  Image as ImageIcon,
  Download,
  Code,
  Terminal,
  CheckCircle2,
  ClipboardList,
  Bell,
  BellRing,
  Volume2,
  VolumeX,
  X,
  ArrowUpRight,
} from 'lucide-react';

interface AdminDashboardPageProps {
  onExit: () => void;
  onPlayVideo: (videoUrl: string, title: string, format?: '16:9' | '9:16') => void;
}

const CATEGORIES: ProjectCategory[] = [
  'Short-Form Editing',
  'Long-Form Editing',
  'AI Ad Production',
  'AI Commercials & Advertisements',
  'Product Films',
  'Cinematic Brand Films',
  'AI Filmmaking Experiments',
  'Short Films & Microdramas',
  'Social Media Creatives',
];

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  onExit,
  onPlayVideo,
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const {
    projects,
    updateProject,
    deleteProject,
    moveProject,
    swapProjects,
    addProject,
    resetProjects,
    showreelVideoUrl,
    setShowreelVideoUrl,
    showreelThumbnail,
    setShowreelThumbnail,
    heroSlides,
    setHeroSlides,
    exportProjectsJSON,
    syncToServer,
    isSyncing,
    lastSyncedAt,
  } = usePortfolio();

  const [adminSection, setAdminSection] = useState<'enquiries' | 'videos'>('enquiries');
  const [adminToken, setAdminToken] = useState<string>(() => getStoredAdminToken());
  const [activeTab, setActiveTab] = useState<
    'all' | 'short-form' | 'long-form' | 'ai-ads' | 'showreel' | 'add' | 'export'
  >('all');
  const [formatFilter, setFormatFilter] = useState<'all' | '9:16' | '16:9'>('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Hero 2-video slider edit state
  const ensureTwoSlides = (slides: HeroSlideItem[]): HeroSlideItem[] => {
    const first: HeroSlideItem = slides[0] || {
      id: 'hero-slide-1',
      kicker: 'WATCH STUDIO REEL',
      title: 'Editing • Storytelling • AI Ads',
      videoUrl: showreelVideoUrl || '/assets/sample-reel.mp4',
      thumbnail: showreelThumbnail,
      format: '16:9',
    };
    const second: HeroSlideItem = slides[1] || {
      id: 'hero-slide-2',
      kicker: 'FEATURED WORK',
      title: projects[0]?.title || 'Featured Production',
      videoUrl: projects[0]?.fullVideoUrl || projects[0]?.videoPreviewUrl || '',
      thumbnail: projects[0]?.thumbnail || '',
      format: projects[0]?.format === '9:16' ? '9:16' : '16:9',
    };
    return [first, second];
  };

  const [tempHeroSlides, setTempHeroSlides] = useState<HeroSlideItem[]>(() =>
    ensureTwoSlides(heroSlides)
  );

  useEffect(() => {
    setTempHeroSlides(ensureTwoSlides(heroSlides));
  }, [heroSlides]);

  // New Video Form state
  const [newTitle, setNewTitle] = useState('');
  const [newFormat, setNewFormat] = useState<VideoFormat>('9:16');
  const [newCategory, setNewCategory] = useState<ProjectCategory>('AI Ad Production');
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const [newThumbnail, setNewThumbnail] = useState('');
  const [newDescription, setNewDescription] = useState('');

  // Per-project editing video URLs, Titles, Thumbnails, Categories (Section), and Formats
  const [editingUrls, setEditingUrls] = useState<Record<string, string>>({});
  const [editingTitles, setEditingTitles] = useState<Record<string, string>>({});
  const [editingThumbs, setEditingThumbs] = useState<Record<string, string>>({});
  const [editingCategories, setEditingCategories] = useState<Record<string, ServiceCategory>>({});
  const [editingFormats, setEditingFormats] = useState<Record<string, VideoFormat>>({});
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedTS, setCopiedTS] = useState(false);
  const [exportView, setExportView] = useState<'ts' | 'json'>('ts');

  // Administrator Authentication State — strictly verified by server-issued signed token
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('clipslab_admin_auth');
        localStorage.removeItem('clipslab_admin_pwd');
      }
      return Boolean(getStoredAdminToken());
    } catch {
      return false;
    }
  });
  const [loginUserId, setLoginUserId] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isSavingCreds, setIsSavingCreds] = useState(false);

  // Security Credentials Update Modal State
  const [isCredsModalOpen, setIsCredsModalOpen] = useState(false);
  const [newUserId, setNewUserId] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Verify existing session token against backend on mount
  useEffect(() => {
    const tok = getStoredAdminToken();
    if (!tok) {
      setIsAuthenticated(false);
      return;
    }
    fetch('/api/auth.php', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${tok}`,
        'X-Admin-Token': tok,
      },
    })
      .then((res) => {
        if (!res.ok) {
          setStoredAdminToken('');
          setAdminToken('');
          sessionStorage.removeItem('clipslab_admin_device_session');
          setIsAuthenticated(false);
        }
      })
      .catch(() => {});
  }, []);

  // =========================================================================
  // REAL-TIME ENQUIRY NOTIFICATIONS (SSE Stream + 5s Background Poll)
  // =========================================================================
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('clipslab_admin_sound') !== 'off';
    } catch {
      return true;
    }
  });
  const [desktopPermission, setDesktopPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    getBrowserNotificationPermission()
  );
  const [liveStatus, setLiveStatus] = useState<'stream' | 'polling' | 'connecting'>('connecting');
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [liveAlertEnquiry, setLiveAlertEnquiry] = useState<ProjectEnquiry | null>(null);
  const [enquiriesRefreshSignal, setEnquiriesRefreshSignal] = useState<number>(0);
  const [focusEnquiryId, setFocusEnquiryId] = useState<string | null>(null);

  // Phone Push Alert Settings State (ntfy / Telegram / Custom Webhook)
  const [isPhoneAlertModalOpen, setIsPhoneAlertModalOpen] = useState(false);
  const [isSavingPhoneAlerts, setIsSavingPhoneAlerts] = useState(false);
  const [isTestingPhoneAlert, setIsTestingPhoneAlert] = useState(false);
  const [copiedNtfyTopic, setCopiedNtfyTopic] = useState(false);
  const [phoneAlertConfig, setPhoneAlertConfig] = useState<PhoneAlertConfig>({
    enabled: false,
    ntfyServer: 'https://ntfy.sh',
    ntfyTopic: '',
    telegramBotToken: '',
    telegramChatId: '',
    webhookUrl: '',
  });

  const seenEnquiryIdsRef = useRef<Set<string>>(new Set());
  const baselineLoadedRef = useRef<boolean>(false);
  const soundEnabledRef = useRef<boolean>(soundEnabled);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
    try {
      localStorage.setItem('clipslab_admin_sound', soundEnabled ? 'on' : 'off');
    } catch {}
  }, [soundEnabled]);

  useEffect(() => {
    if (!isAuthenticated) {
      document.title = 'ClipsLab Media | Video Editing & AI Ad Production Agency';
      return;
    }
    if (unreadCount > 0) {
      document.title = `(${unreadCount}) New Enquiry! • ClipsLab Admin`;
    } else {
      document.title = 'Owner Dashboard • ClipsLab Media';
    }
    return () => {
      document.title = 'ClipsLab Media | Video Editing & AI Ad Production Agency';
    };
  }, [isAuthenticated, unreadCount]);

  const handleIncomingEnquiry = useCallback((enquiry: ProjectEnquiry) => {
    if (!enquiry || !enquiry.id) return;
    if (seenEnquiryIdsRef.current.has(enquiry.id)) return;
    seenEnquiryIdsRef.current.add(enquiry.id);

    setUnreadCount((c) => c + 1);
    setLiveAlertEnquiry(enquiry);
    setEnquiriesRefreshSignal((n) => n + 1);

    if (soundEnabledRef.current) {
      playEnquiryAlertSound();
    }

    triggerBrowserNotification(
      `New Enquiry: ${enquiry.full_name}`,
      `${enquiry.service_type} • ${enquiry.budget} • ${enquiry.consultation_method}`,
      `enquiry-${enquiry.id}`,
      () => {
        setAdminSection('enquiries');
        setFocusEnquiryId(enquiry.id);
        setUnreadCount(0);
        setLiveAlertEnquiry(null);
      },
      enquiry.id
    );
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !adminToken) return;
    registerAlertServiceWorker();
    fetchPhoneAlertConfig(adminToken).then((res) => {
      if (res.success && res.config) {
        setPhoneAlertConfig(res.config);
      }
    });
  }, [isAuthenticated, adminToken]);

  useEffect(() => {
    if (!isAuthenticated || !adminToken) {
      seenEnquiryIdsRef.current.clear();
      baselineLoadedRef.current = false;
      setLiveStatus('connecting');
      return;
    }

    let cancelled = false;
    let eventSource: EventSource | null = null;
    let pollTimer: number | null = null;

    const syncSnapshot = async (isInitialSeed: boolean) => {
      const res = await fetchEnquiries(adminToken, { archived: 'all' });
      if (cancelled) return;
      if (res.unauthorized) {
        handleLogout();
        return;
      }
      if (!res.success) return;

      if (isInitialSeed || !baselineLoadedRef.current) {
        res.enquiries.forEach((item) => seenEnquiryIdsRef.current.add(item.id));
        baselineLoadedRef.current = true;
        return;
      }

      const incoming = res.enquiries.filter((item) => !seenEnquiryIdsRef.current.has(item.id));
      if (incoming.length > 0) {
        incoming.reverse().forEach((item) => handleIncomingEnquiry(item));
      }
    };

    syncSnapshot(true);

    // Connect Server-Sent Events stream (instant 0ms push in Node preview/dev)
    if (typeof EventSource !== 'undefined') {
      try {
        eventSource = new EventSource(
          `/api/enquiries.php?stream=1&token=${encodeURIComponent(adminToken)}`
        );
        eventSource.addEventListener('connected', () => {
          if (!cancelled) setLiveStatus('stream');
        });
        eventSource.addEventListener('new_enquiry', (ev) => {
          try {
            const parsed = JSON.parse((ev as MessageEvent).data);
            if (parsed?.enquiry) {
              baselineLoadedRef.current = true;
              handleIncomingEnquiry(parsed.enquiry);
            }
          } catch {}
        });
        eventSource.onerror = () => {
          if (!cancelled) setLiveStatus('polling');
          eventSource?.close();
        };
      } catch {
        setLiveStatus('polling');
      }
    } else {
      setLiveStatus('polling');
    }

    // Always keep 5-second background sync active (works on Apache/PHP too)
    pollTimer = window.setInterval(() => {
      syncSnapshot(false);
    }, 5000);

    return () => {
      cancelled = true;
      eventSource?.close();
      if (pollTimer !== null) window.clearInterval(pollTimer);
    };
  }, [isAuthenticated, adminToken, handleIncomingEnquiry]);

  const isPhonePushConfigured = Boolean(
    phoneAlertConfig.enabled &&
      (phoneAlertConfig.ntfyTopic.trim() ||
        (phoneAlertConfig.telegramBotToken.trim() && phoneAlertConfig.telegramChatId.trim()) ||
        phoneAlertConfig.webhookUrl.trim())
  );

  const handleEnableDesktopAlerts = async () => {
    const perm = await requestBrowserNotificationPermission();
    setDesktopPermission(perm);
    if (perm === 'granted') {
      if (soundEnabled) playEnquiryAlertSound();
      triggerBrowserNotification(
        'ClipsLab Live Alerts Active',
        'Phone & desktop alerts are active for new project enquiries.',
        'clipslab-test-enable'
      );
      showToast('🔔 Phone & desktop browser alerts enabled!');
    } else if (perm === 'denied') {
      showToast('⚠️ Notifications are blocked in browser settings. Allow them for this site or use Phone Push Alerts.');
    }
  };

  const handleGenerateNtfyTopic = () => {
    const randomPart = Math.random().toString(36).slice(2, 8);
    setPhoneAlertConfig((prev) => ({
      ...prev,
      enabled: true,
      ntfyServer: prev.ntfyServer || 'https://ntfy.sh',
      ntfyTopic: `clipslab-alerts-${randomPart}`,
    }));
  };

  const handleSavePhoneAlerts = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setIsSavingPhoneAlerts(true);
    const res = await savePhoneAlertConfig(adminToken, phoneAlertConfig);
    setIsSavingPhoneAlerts(false);
    if (res.success && res.config) {
      setPhoneAlertConfig(res.config);
      setIsPhoneAlertModalOpen(false);
      showToast(
        res.config.enabled
          ? '📱 Phone alerts saved & active! You will get notified on your phone for every new enquiry.'
          : '📱 Phone alert settings saved (paused).'
      );
    } else {
      showToast(`⚠️ ${res.error || 'Could not save phone alert settings.'}`);
    }
  };

  const handleTriggerPhoneTestPush = async (openToastOnEmpty = true) => {
    if (!adminToken) return;
    const hasChannel = Boolean(
      phoneAlertConfig.ntfyTopic.trim() ||
        (phoneAlertConfig.telegramBotToken.trim() && phoneAlertConfig.telegramChatId.trim()) ||
        phoneAlertConfig.webhookUrl.trim()
    );
    if (!hasChannel) {
      if (openToastOnEmpty) {
        showToast('⚠️ Add an ntfy topic, Telegram Bot, or Webhook URL first.');
      }
      return;
    }

    setIsTestingPhoneAlert(true);
    const res = await sendTestPhoneAlert(adminToken, {
      ...phoneAlertConfig,
      enabled: true,
    });
    setIsTestingPhoneAlert(false);

    if (res.success && res.config) {
      setPhoneAlertConfig(res.config);
      const r = res.results;
      if (r?.ntfySent || r?.telegramSent || r?.webhookSent) {
        const sentVia = [
          r.ntfySent ? 'ntfy' : '',
          r.telegramSent ? 'Telegram' : '',
          r.webhookSent ? 'Webhook' : '',
        ]
          .filter(Boolean)
          .join(' & ');
        showToast(`📱 Phone push test sent via ${sentVia}! Check your phone.`);
      } else {
        showToast('⚠️ Could not reach push provider. Double-check your ntfy topic / Telegram credentials.');
      }
    } else {
      showToast(`⚠️ ${res.error || 'Failed to send test phone alert.'}`);
    }
  };

  const handleTestLiveNotification = () => {
    if (soundEnabled) {
      playEnquiryAlertSound();
    }
    const sample: ProjectEnquiry = {
      id: `TEST-${Date.now().toString().slice(-4)}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      full_name: 'Test Notification Preview',
      email: 'client@example.com',
      phone: '+91 9876543210',
      company_name: 'Demo Brand',
      website: '',
      client_type: 'D2C Brand',
      service_type: 'AI Ad Production',
      project_requirements: {},
      budget: '₹25,000 - ₹50,000',
      deadline: 'Within 1 Week',
      project_description: 'Simulated real-time notification preview.',
      reference_links: '',
      consultation_method: 'Google Meet',
      preferred_date: '',
      preferred_time: '',
      privacy_accepted: true,
      status: 'New Enquiry',
      consultation_notes: '',
      proposed_pricing: '',
      estimated_delivery_date: '',
      consultation_completed: false,
      archived: false,
    };
    setLiveAlertEnquiry(sample);
    if (desktopPermission === 'granted') {
      triggerBrowserNotification(
        `New Enquiry: ${sample.full_name}`,
        `${sample.service_type} • ${sample.budget}`,
        sample.id
      );
    }
    if (isPhonePushConfigured) {
      handleTriggerPhoneTestPush(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    const inputId = loginUserId.trim().toLowerCase();
    const inputPwd = loginPassword.trim();

    setIsLoggingIn(true);
    try {
      const res = await fetch('/api/auth.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'login',
          userId: inputId,
          password: inputPwd,
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok || !data || data.status !== 'success' || !data.token) {
        setIsLoggingIn(false);
        setLoginError(data?.message || 'Invalid User ID or Password. Please try again.');
        return;
      }

      setStoredAdminToken(data.token);
      setAdminToken(data.token);
      if (data.userId) {
        localStorage.setItem('clipslab_admin_uid', data.userId);
      }
      sessionStorage.setItem('clipslab_admin_device_session', 'true');
      localStorage.removeItem('clipslab_admin_auth');
      localStorage.removeItem('clipslab_admin_pwd');
      setIsLoggingIn(false);
      setIsAuthenticated(true);
      setLoginPassword('');
      setToastMessage('🔓 Owner access unlocked. Welcome to ClipsLab Admin.');
      setTimeout(() => setToastMessage(null), 3500);
    } catch {
      setIsLoggingIn(false);
      setLoginError('Authentication service unreachable. Ensure the backend server is running.');
    }
  };

  const handleLogout = () => {
    setStoredAdminToken('');
    setAdminToken('');
    sessionStorage.removeItem('clipslab_admin_device_session');
    sessionStorage.removeItem('clipslab_admin_auth');
    localStorage.removeItem('clipslab_admin_auth');
    localStorage.removeItem('clipslab_admin_pwd');
    setIsAuthenticated(false);
    onExit();
  };

  const handleSaveNewCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPwd = newPassword.trim();
    const cleanUid = (newUserId.trim() || 'harshit@5500').toLowerCase();

    if (cleanPwd.length < 6) {
      showToast('⚠️ Password must be at least 6 characters.');
      return;
    }

    const isConfirmed = window.confirm(
      `⚠️ CONFIRM CREDENTIAL UPDATE:\n\nAre you sure you want to update administrator credentials?\n\n• New User ID: ${cleanUid}`
    );

    if (!isConfirmed) {
      return;
    }

    setIsSavingCreds(true);
    showToast('💾 Saving credentials to backend server...');

    try {
      const res = await fetch('/api/auth.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
          'X-Admin-Token': adminToken,
        },
        body: JSON.stringify({
          action: 'update',
          newUserId: cleanUid,
          newPassword: cleanPwd,
        }),
      });

      const data = await res.json().catch(() => null);
      if (res.ok && data && data.status === 'success') {
        if (data.token) {
          setStoredAdminToken(data.token);
          setAdminToken(data.token);
        }
        localStorage.setItem('clipslab_admin_uid', cleanUid);
        setNewUserId(cleanUid);
        setNewPassword('');
        setIsSavingCreds(false);
        setIsCredsModalOpen(false);
        showToast('🚀 Administrator credentials updated on backend server!');
        return;
      }

      setIsSavingCreds(false);
      showToast(`⚠️ ${data?.message || 'Could not save credentials on server.'}`);
    } catch {
      setIsSavingCreds(false);
      showToast('⚠️ Backend server unreachable.');
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Get current editing URL for project, or fallback to saved project URL
  const getProjectUrl = (proj: ProjectItem) => {
    if (editingUrls[proj.id] !== undefined) {
      return editingUrls[proj.id];
    }
    return proj.fullVideoUrl || proj.videoPreviewUrl || '';
  };

  const handleUrlInputChange = (id: string, val: string) => {
    setEditingUrls((prev) => ({ ...prev, [id]: val }));
    const parsed = parseVideoUrl(val);
    if (parsed.type === 'youtube' && parsed.videoId) {
      const currentThumb = editingThumbs[id] !== undefined ? editingThumbs[id] : (projects.find((p) => p.id === id)?.thumbnail || '');
      // If not a manually uploaded base64 image from website, automatically fetch YouTube thumbnail
      if (!currentThumb.startsWith('data:image')) {
        const ytThumb = `https://img.youtube.com/vi/${parsed.videoId}/hqdefault.jpg`;
        setEditingThumbs((prev) => ({ ...prev, [id]: ytThumb }));
      }
    }
  };

  // Get current editing Title for project, or fallback to saved project title
  const getProjectTitle = (proj: ProjectItem) => {
    if (editingTitles[proj.id] !== undefined) {
      return editingTitles[proj.id];
    }
    return proj.title || '';
  };

  const handleTitleInputChange = (id: string, val: string) => {
    setEditingTitles((prev) => ({ ...prev, [id]: val }));
  };

  // Get current editing Thumbnail for project, or fallback to saved project thumbnail (auto-resolving YouTube if not manually uploaded)
  const getProjectThumbnail = (proj: ProjectItem) => {
    if (editingThumbs[proj.id] !== undefined) {
      return editingThumbs[proj.id];
    }
    const currentUrl = editingUrls[proj.id] !== undefined ? editingUrls[proj.id] : (proj.fullVideoUrl || proj.videoPreviewUrl || '');
    return getEffectiveThumbnail(currentUrl, proj.thumbnail);
  };

  const handleThumbChange = (id: string, val: string) => {
    setEditingThumbs((prev) => ({ ...prev, [id]: val }));
  };

  const getProjectSection = (proj: ProjectItem): ServiceCategory => {
    if (editingCategories[proj.id] !== undefined) {
      return editingCategories[proj.id];
    }
    return normalizeProjectCategory(proj.category);
  };

  const handleSectionChange = (id: string, val: ServiceCategory) => {
    setEditingCategories((prev) => ({ ...prev, [id]: val }));
  };

  const getProjectFormat = (proj: ProjectItem): VideoFormat => {
    if (editingFormats[proj.id] !== undefined) {
      return editingFormats[proj.id];
    }
    return proj.format === '9:16' || proj.aspectRatio === '9:16' || proj.aspectRatio === 'portrait'
      ? '9:16'
      : '16:9';
  };

  const handleFormatChange = (id: string, val: VideoFormat) => {
    setEditingFormats((prev) => ({ ...prev, [id]: val }));
  };

  // Client-side image upload helper with Canvas optimization to prevent quota issues
  const handleImageFileUpload = (file: File, callback: (base64Url: string) => void) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('⚠️ Please upload a valid image file (JPG, PNG, WebP).');
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      showToast('⚠️ Image file is too large (max 25MB).');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const rawResult = e.target?.result as string;
      if (!rawResult) return;

      const img = new window.Image();
      img.onload = () => {
        const maxDim = 1280;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const optimized = canvas.toDataURL('image/jpeg', 0.85);
          callback(optimized);
        } else {
          callback(rawResult);
        }
      };
      img.onerror = () => {
        callback(rawResult);
      };
      img.src = rawResult;
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProject = async (proj: ProjectItem) => {
    const url = (editingUrls[proj.id] !== undefined ? editingUrls[proj.id] : proj.fullVideoUrl || proj.videoPreviewUrl || '').trim();
    const title = (editingTitles[proj.id] !== undefined ? editingTitles[proj.id] : proj.title || '').trim();
    let thumb = (editingThumbs[proj.id] !== undefined ? editingThumbs[proj.id] : proj.thumbnail || '').trim();
    const section = getProjectSection(proj);
    const format = getProjectFormat(proj);

    if (!title) {
      showToast('⚠️ Video title / name cannot be empty');
      return;
    }

    if (!url) {
      showToast('⚠️ Please enter a valid video or YouTube URL');
      return;
    }

    // Automatically resolve effective thumbnail if not manually uploaded via website
    thumb = getEffectiveThumbnail(url, thumb);

    const updatedFields: Partial<ProjectItem> = {
      title,
      category: section,
      format,
      aspectRatio: format,
      accentColor: format === '9:16' ? '#FF0054' : '#AAFF00',
      fullVideoUrl: url,
      videoPreviewUrl: url,
      thumbnail: thumb,
    };

    const newSlug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    if (newSlug) {
      updatedFields.slug = newSlug;
    }

    updateProject(proj.id, updatedFields);

    const updatedProjects = projects.map((p) => {
      if (p.id !== proj.id) return p;
      return { ...p, ...updatedFields };
    });

    showToast('💾 Saving live to website...');
    const ok = await syncToServer(showreelVideoUrl, showreelThumbnail, updatedProjects);
    if (ok) {
      showToast(`🚀 Saved "${title}" live to website for all visitors!`);
    } else {
      showToast(`✅ Saved changes & thumbnail for "${title}"!`);
    }
  };

  // Backward compatibility alias
  const handleSaveProjectVideoUrl = handleSaveProject;

  const updateTempHeroSlide = (index: number, patch: Partial<HeroSlideItem>) => {
    setTempHeroSlides((prev) =>
      prev.map((slide, idx) => (idx === index ? { ...slide, ...patch } : slide))
    );
  };

  const cleanHeroSlidesForSave = (slidesToClean: HeroSlideItem[]): HeroSlideItem[] => {
    return slidesToClean.map((slide, idx) => {
      const videoUrl = slide.videoUrl.trim();
      const thumb = getEffectiveThumbnail(videoUrl, slide.thumbnail.trim() || undefined);
      return {
        ...slide,
        id: slide.id || `hero-slide-${idx + 1}`,
        kicker: slide.kicker.trim() || (idx === 0 ? 'WATCH STUDIO REEL' : 'FEATURED WORK'),
        title: slide.title.trim() || (idx === 0 ? 'Studio Showreel' : 'Featured Work'),
        videoUrl,
        thumbnail: thumb,
        hidden: Boolean(slide.hidden),
      };
    });
  };

  const handleToggleHeroSlideHidden = async (index: number) => {
    const nextRaw = tempHeroSlides.map((slide, idx) =>
      idx === index ? { ...slide, hidden: !slide.hidden } : slide
    );
    const cleaned = cleanHeroSlidesForSave(nextRaw);
    const toggledSlide = cleaned[index];

    setTempHeroSlides(cleaned);
    setHeroSlides(cleaned);

    const primaryVisible = cleaned.find((s) => !s.hidden && s.videoUrl) || cleaned[0];
    if (primaryVisible?.videoUrl) {
      setShowreelVideoUrl(primaryVisible.videoUrl);
      setShowreelThumbnail(primaryVisible.thumbnail);
    }

    const actionWord = toggledSlide.hidden ? 'hidden on homepage' : 'visible on homepage';
    showToast(`💾 Hero Card 0${index + 1} is now ${actionWord}. Syncing...`);
    const ok = await syncToServer(
      primaryVisible?.videoUrl || showreelVideoUrl,
      primaryVisible?.thumbnail || showreelThumbnail,
      projects,
      cleaned
    );
    if (ok) {
      showToast(
        toggledSlide.hidden
          ? `🙈 Hero Card 0${index + 1} hidden live on homepage`
          : `👁️ Hero Card 0${index + 1} is live on homepage`
      );
    } else {
      showToast(
        toggledSlide.hidden
          ? `🙈 Hero Card 0${index + 1} hidden locally`
          : `👁️ Hero Card 0${index + 1} visible locally`
      );
    }
  };

  const handleSaveHeroSlides = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = cleanHeroSlidesForSave(tempHeroSlides);

    if (!cleaned[0]?.videoUrl && !cleaned[0]?.hidden) {
      showToast('⚠️ Please enter a valid video URL for Hero Slide 01 (or hide it)');
      return;
    }

    setHeroSlides(cleaned);
    const primaryVisible = cleaned.find((s) => !s.hidden && s.videoUrl) || cleaned[0];
    if (primaryVisible?.videoUrl) {
      setShowreelVideoUrl(primaryVisible.videoUrl);
      setShowreelThumbnail(primaryVisible.thumbnail);
    }

    showToast('💾 Saving Hero video slider live to website...');
    const ok = await syncToServer(
      primaryVisible?.videoUrl || showreelVideoUrl,
      primaryVisible?.thumbnail || showreelThumbnail,
      projects,
      cleaned
    );
    if (ok) {
      showToast('🚀 Hero 2-video slider updated live on website!');
    } else {
      showToast('✅ Hero video slider saved locally!');
    }
  };

  const handleCreateNewVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newVideoUrl.trim()) {
      showToast('⚠️ Title and Video URL are required');
      return;
    }

    let thumb = newThumbnail.trim();
    thumb = getEffectiveThumbnail(newVideoUrl.trim(), thumb);

    const id = `project-${Date.now()}`;
    const slug = newTitle.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

    const newProjItem: ProjectItem = {
      id,
      slug: slug || id,
      title: newTitle.trim(),
      format: newFormat,
      aspectRatio: newFormat,
      category: newCategory,
      year: new Date().getFullYear().toString(),
      shortDescription: newDescription.trim() || `Cinematic ${newFormat} production by ClipsLab Media.`,
      creativeConcept: 'Engineered through AI filmmaking pipelines with custom creative direction.',
      productionApproach: 'Neural rendering with surgical editorial pacing in Premiere Pro.',
      toolsUsed: ['Kling AI', 'Google Flow', 'Adobe Premiere Pro'],
      role: 'Founder, Creative Director & AI Filmmaker — Harsh Kumar',
      fullVideoUrl: newVideoUrl.trim(),
      videoPreviewUrl: newVideoUrl.trim(),
      thumbnail: thumb,
      featured: true,
      accentColor: newFormat === '9:16' ? '#FF0054' : '#AAFF00',
    };

    addProject(newProjItem);
    const nextList = [newProjItem, ...projects];
    syncToServer(showreelVideoUrl, showreelThumbnail, nextList);

    showToast(`🎉 Added new ${newFormat} video: "${newTitle}"!`);
    const addedSection = normalizeProjectCategory(newCategory);
    setNewTitle('');
    setNewVideoUrl('');
    setNewThumbnail('');
    setNewDescription('');
    setFormatFilter('all');
    setActiveTab(
      addedSection === 'Short-Form Editing'
        ? 'short-form'
        : addedSection === 'Long-Form Editing'
        ? 'long-form'
        : 'ai-ads'
    );
  };

  const generateProjectsTS = (): string => {
    return `import { ProjectItem } from '../types';\n\nexport const INITIAL_PROJECTS: ProjectItem[] = ${JSON.stringify(
      projects,
      null,
      2
    )};\n\nexport const PROJECTS_DATA = INITIAL_PROJECTS;\n`;
  };

  const handleCopyTS = () => {
    navigator.clipboard.writeText(generateProjectsTS());
    setCopiedTS(true);
    showToast('📋 Copied projects.ts TypeScript code to clipboard!');
    setTimeout(() => setCopiedTS(false), 2500);
  };

  const handleCopyCode = () => {
    const json = exportProjectsJSON();
    navigator.clipboard.writeText(json);
    setCopiedCode(true);
    showToast('📋 Copied full project configuration to clipboard!');
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const handleDownloadFile = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`💾 Downloaded ${filename}!`);
  };

  const handleDeleteProject = async (projId: string, currentTitle: string) => {
    const nextProjects = projects.filter((p) => p.id !== projId);
    deleteProject(projId);
    setConfirmDeleteId(null);
    showToast(`🗑️ Removing "${currentTitle}"... Syncing to website...`);
    await syncToServer(showreelVideoUrl, showreelThumbnail, nextProjects);
    showToast(`🚀 Removed "${currentTitle}" and updated website live!`);
  };

  const shortFormProjects = projects.filter(
    (p) => normalizeProjectCategory(p.category) === 'Short-Form Editing'
  );
  const longFormProjects = projects.filter(
    (p) => normalizeProjectCategory(p.category) === 'Long-Form Editing'
  );
  const aiAdProjects = projects.filter(
    (p) => normalizeProjectCategory(p.category) === 'AI Ad Production'
  );
  const verticalProjects = projects.filter(
    (p) => (p.format || (p.aspectRatio === '9:16' || p.aspectRatio === 'portrait' ? '9:16' : '16:9')) === '9:16'
  );
  const widescreenProjects = projects.filter(
    (p) => (p.format || (p.aspectRatio === '9:16' || p.aspectRatio === 'portrait' ? '9:16' : '16:9')) === '16:9'
  );

  const tabProjects =
    activeTab === 'short-form'
      ? shortFormProjects
      : activeTab === 'long-form'
      ? longFormProjects
      : activeTab === 'ai-ads'
      ? aiAdProjects
      : projects;

  const displayedProjects =
    formatFilter === 'all'
      ? tabProjects
      : tabProjects.filter(
          (p) =>
            (p.format || (p.aspectRatio === '9:16' || p.aspectRatio === 'portrait' ? '9:16' : '16:9')) ===
            formatFilter
        );

  const openAddForSection = (sectionId: ServiceCategory, format: VideoFormat) => {
    setNewCategory(sectionId);
    setNewFormat(format);
    setActiveTab('add');
  };

  const handleMoveProject = async (projId: string, direction: 'up' | 'down') => {
    const currentIdx = displayedProjects.findIndex((p) => p.id === projId);
    if (currentIdx === -1) return;
    const targetIdx = direction === 'up' ? currentIdx - 1 : currentIdx + 1;
    if (targetIdx < 0 || targetIdx >= displayedProjects.length) return;
    const targetProj = displayedProjects[targetIdx];
    swapProjects(projId, targetProj.id);

    // Compute swapped list across all projects and persist to server
    const indexA = projects.findIndex((p) => p.id === projId);
    const indexB = projects.findIndex((p) => p.id === targetProj.id);
    if (indexA !== -1 && indexB !== -1) {
      const next = [...projects];
      const temp = next[indexA];
      next[indexA] = next[indexB];
      next[indexB] = temp;
      syncToServer(showreelVideoUrl, showreelThumbnail, next);
    }

    const title = getProjectTitle(displayedProjects[currentIdx]);
    showToast(`↕️ Moved "${title}" ${direction === 'up' ? 'up' : 'down'}`);
  };

  if (!isAuthenticated) {
    return (
      <div
        className={`min-h-[85vh] py-16 px-4 flex items-center justify-center transition-colors duration-200 ${
          isLight ? 'bg-[#F7F6F2] text-[#121212]' : 'bg-[#080808] text-white'
        }`}
      >
        <div className="w-full max-w-md">
          <div
            className={`p-6 sm:p-8 rounded-3xl border shadow-2xl transition-colors ${
              isLight ? 'bg-white border-[#E2DDD5]' : 'bg-[#121212] border-white/10'
            }`}
          >
            {/* Top Security Pill */}
            <div className="flex items-center justify-between mb-6">
              <div
                className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-mono tracking-widest uppercase font-bold border ${
                  isLight
                    ? 'bg-[#F7F6F2] border-[#E2DDD5] text-[#121212]'
                    : 'bg-[#181818] border-white/10 text-[#AAFF00]'
                }`}
              >
                <Lock className="w-3 h-3 text-[#FF0054]" />
                <span>RESTRICTED ACCESS</span>
              </div>
              <span className="text-[10px] font-mono text-[#FF0054] font-bold">LEVEL 1 AUTH</span>
            </div>

            {/* Title & Description */}
            <div className="mb-6">
              <h2 className="font-heading font-extrabold text-2xl uppercase tracking-tight">
                STUDIO VIDEO CONTROL<span className="text-[#FF0054]">.</span>
              </h2>
              <p className={`mt-1.5 text-xs font-mono leading-relaxed ${isLight ? 'text-[#5E5A53]' : 'text-neutral-400'}`}>
                Enter administrator credentials to replace YouTube links, showreels, and portfolio videos.
              </p>
            </div>

            {/* Error Message if any */}
            {loginError && (
              <div className="mb-5 p-3.5 rounded-2xl bg-[#FF0054]/10 border border-[#FF0054]/30 text-xs font-mono">
                <div className="flex items-center gap-2.5 text-[#FF0054] font-bold">
                  <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                  <span>{loginError}</span>
                </div>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider font-bold mb-1.5">
                  Administrator User ID
                </label>
                <input
                  type="text"
                  value={loginUserId}
                  onChange={(e) => setLoginUserId(e.target.value)}
                  placeholder="Enter User ID"
                  required
                  autoFocus
                  className={`w-full px-4 py-2.5 rounded-xl text-xs font-mono border outline-none transition-colors ${
                    isLight
                      ? 'bg-[#F7F6F2] border-[#E2DDD5] focus:border-[#121212]'
                      : 'bg-[#1A1A1A] border-white/10 text-white focus:border-[#AAFF00]'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider font-bold mb-1.5">
                  Access Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••••••"
                    required
                    className={`w-full pl-4 pr-11 py-2.5 rounded-xl text-xs font-mono border outline-none transition-colors ${
                      isLight
                        ? 'bg-[#F7F6F2] border-[#E2DDD5] focus:border-[#121212]'
                        : 'bg-[#1A1A1A] border-white/10 text-white focus:border-[#AAFF00]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white transition-colors cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-1 flex items-center gap-2 text-[11px] font-mono text-[#5E5A53] dark:text-neutral-400">
                <ShieldCheck className="w-3.5 h-3.5 text-[#AAFF00] flex-shrink-0" />
                <span>Isolated device session • Each device requires separate login</span>
              </div>

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full mt-2 py-3 rounded-full text-xs font-heading font-bold uppercase tracking-wider bg-[#FF0054] text-white hover:bg-[#e0004a] transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#FF0054]/25 cursor-pointer disabled:opacity-60"
              >
                <Unlock className="w-4 h-4 stroke-[2.5]" />
                <span>{isLoggingIn ? 'Verifying Credentials...' : 'Unlock Video Dashboard'}</span>
              </button>

              <button
                type="button"
                onClick={onExit}
                className={`w-full py-2.5 rounded-full text-xs font-mono uppercase tracking-wider border transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                  isLight
                    ? 'border-[#E2DDD5] text-[#5E5A53] hover:text-[#121212] hover:bg-[#F7F6F2]'
                    : 'border-white/10 text-neutral-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return to Website</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen py-8 sm:py-12 transition-colors duration-200 ${
        isLight ? 'bg-[#F7F6F2] text-[#121212]' : 'bg-[#080808] text-white'
      }`}
    >
      {/* Top Floating Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 max-w-md p-4 rounded-2xl shadow-2xl bg-[#121212] text-white border border-[#AAFF00] flex items-center gap-3 animate-bounce">
          <Sparkles className="w-5 h-5 text-[#AAFF00] flex-shrink-0" />
          <span className="text-xs sm:text-sm font-mono">{toastMessage}</span>
        </div>
      )}

      {/* Real-Time New Enquiry Alert Popup */}
      {liveAlertEnquiry && (
        <div className="fixed bottom-6 right-6 z-50 w-[92vw] max-w-md p-5 rounded-3xl shadow-2xl bg-[#121212] text-white border-2 border-[#FF0054]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-full bg-[#FF0054] text-white flex items-center justify-center flex-shrink-0 animate-pulse">
                <BellRing className="w-4 h-4" />
              </span>
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#AAFF00] font-bold block">
                  LIVE ENQUIRY RECEIVED • {liveAlertEnquiry.id}
                </span>
                <h4 className="font-heading font-extrabold text-base uppercase tracking-tight">
                  {liveAlertEnquiry.full_name}
                </h4>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLiveAlertEnquiry(null)}
              className="p-1.5 rounded-full hover:bg-white/10 text-neutral-400 hover:text-white cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="mt-2.5 text-xs font-mono text-neutral-300">
            {liveAlertEnquiry.service_type} • {liveAlertEnquiry.budget} • {liveAlertEnquiry.consultation_method}
          </p>

          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setAdminSection('enquiries');
                if (!liveAlertEnquiry.id.startsWith('TEST-')) {
                  setFocusEnquiryId(liveAlertEnquiry.id);
                }
                setUnreadCount(0);
                setLiveAlertEnquiry(null);
              }}
              className="px-4 py-2 rounded-full text-xs font-heading font-bold uppercase tracking-wider bg-[#FF0054] text-white hover:bg-[#e0004a] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Watch Enquiry Now</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setLiveAlertEnquiry(null)}
              className="px-4 py-2 rounded-full text-xs font-mono uppercase border border-white/15 text-neutral-300 hover:text-white cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Dashboard Top Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-8 mb-8 border-b border-[#E2DDD5] dark:border-white/10 gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#AAFF00] animate-pulse" />
              <span className="text-[10px] sm:text-[11px] font-mono tracking-widest uppercase font-bold text-[#FF0054]">
                AGENCY OPERATIONS // OWNER DASHBOARD
              </span>
            </div>
            <h1 className="font-heading font-extrabold text-3xl sm:text-5xl uppercase tracking-tight">
              {adminSection === 'enquiries' ? 'PROJECT ENQUIRIES' : 'VIDEO DASHBOARD'}
              <span className="text-[#FF0054]">.</span>
            </h1>
            <p className={`mt-1 text-xs sm:text-sm font-mono ${isLight ? 'text-[#5E5A53]' : 'text-neutral-400'}`}>
              {adminSection === 'enquiries'
                ? 'Review incoming project briefs, manage consultation calls, and track client onboarding.'
                : 'Replace, add, or remove YouTube links from every video section on ClipsLab Media.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Live Server Sync Button */}
            <button
              onClick={async () => {
                showToast('💾 Syncing all video links live to website...');
                const ok = await syncToServer();
                if (ok) {
                  showToast('🚀 Live website updated with all video changes!');
                } else {
                  showToast('⚠️ Changes saved locally (server sync fallback).');
                }
              }}
              disabled={isSyncing}
              className={`px-4 py-2.5 rounded-full text-xs font-mono uppercase tracking-wider border transition-all flex items-center gap-2 cursor-pointer ${
                isSyncing
                  ? 'bg-neutral-500/10 border-neutral-500/30 text-neutral-400'
                  : 'bg-[#AAFF00]/10 border-[#AAFF00]/50 text-[#AAFF00] hover:bg-[#AAFF00]/20'
              }`}
              title="Push all video links and showreel directly to the live website"
            >
              <span className="w-2 h-2 rounded-full bg-[#AAFF00] animate-pulse" />
              <span>{isSyncing ? 'Syncing...' : 'Live Sync'}</span>
            </button>

            <button
              onClick={() => setActiveTab('add')}
              className="px-5 py-2.5 rounded-full text-xs font-heading font-bold uppercase tracking-wider bg-[#FF0054] text-white hover:bg-[#e0004a] transition-all flex items-center gap-2 shadow-md cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Add New Video</span>
            </button>

            {/* Security / Change Credentials Button */}
            <button
              onClick={async () => {
                const currentUid = localStorage.getItem('clipslab_admin_uid') || '';
                setNewUserId(currentUid);
                setNewPassword('');
                setIsCredsModalOpen(true);

                try {
                  const res = await fetch('/api/auth.php', {
                    headers: {
                      Authorization: `Bearer ${adminToken}`,
                      'X-Admin-Token': adminToken,
                    },
                  });
                  if (res.ok) {
                    const data = await res.json();
                    if (data && data.status === 'success' && data.userId) {
                      setNewUserId(data.userId);
                      localStorage.setItem('clipslab_admin_uid', data.userId);
                    }
                  }
                } catch {}
              }}
              className={`px-4 py-2.5 rounded-full text-xs font-mono uppercase tracking-wider border transition-all flex items-center gap-1.5 cursor-pointer ${
                isLight
                  ? 'bg-white border-[#E2DDD5] text-[#121212] hover:bg-[#EFECE6]'
                  : 'bg-[#141414] border-white/15 text-neutral-300 hover:text-white'
              }`}
              title="Change Administrator Credentials"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#AAFF00]" />
              <span>Security</span>
            </button>

            {/* Log Out Button */}
            <button
              onClick={handleLogout}
              className={`px-4 py-2.5 rounded-full text-xs font-mono uppercase tracking-wider border transition-all flex items-center gap-1.5 cursor-pointer text-red-500 hover:bg-red-500/10 ${
                isLight ? 'border-[#E2DDD5] bg-white' : 'border-white/15 bg-[#141414]'
              }`}
              title="Log Out of Administrator Session"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>

            <button
              onClick={onExit}
              className={`px-5 py-2.5 rounded-full text-xs font-heading font-bold uppercase tracking-wider border transition-all flex items-center gap-2 cursor-pointer ${
                isLight
                  ? 'bg-white border-[#E2DDD5] text-[#121212] hover:bg-[#EFECE6]'
                  : 'bg-[#141414] border-white/15 text-white hover:bg-white/10'
              }`}
            >
              <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
              <span>Back to Website</span>
            </button>
          </div>
        </div>

        {/* Top-Level Workspace Switcher + Real-Time Notification Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setAdminSection('enquiries');
                setUnreadCount(0);
              }}
              className={`px-5 py-3 rounded-full text-xs font-heading font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer transition-all ${
                adminSection === 'enquiries'
                  ? 'bg-[#FF0054] text-white shadow-lg shadow-[#FF0054]/25'
                  : isLight
                  ? 'bg-white border border-[#E2DDD5] text-[#121212] hover:border-[#121212]'
                  : 'bg-[#141414] border border-white/15 text-neutral-300 hover:text-white'
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              <span>Project Enquiries (CRM)</span>
              {unreadCount > 0 && (
                <span className="ml-1 px-2 py-0.5 rounded-full bg-white text-[#FF0054] text-[10px] font-mono font-extrabold">
                  {unreadCount} NEW
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setAdminSection('videos')}
              className={`px-5 py-3 rounded-full text-xs font-heading font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer transition-all ${
                adminSection === 'videos'
                  ? isLight
                    ? 'bg-[#121212] text-white shadow-md'
                    : 'bg-[#AAFF00] text-[#080808] shadow-glow-lime'
                  : isLight
                  ? 'bg-white border border-[#E2DDD5] text-[#121212] hover:border-[#121212]'
                  : 'bg-[#141414] border border-white/15 text-neutral-300 hover:text-white'
              }`}
            >
              <Film className="w-4 h-4" />
              <span>Video & Showreel Manager</span>
            </button>
          </div>

          {/* Live Watcher & Alert Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-3.5 py-2 rounded-full text-[11px] font-mono uppercase font-bold border inline-flex items-center gap-2 ${
                isLight
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
              }`}
              title={
                liveStatus === 'stream'
                  ? 'Connected via real-time push stream + background sync'
                  : 'Connected via 5-second live background sync'
              }
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <span>{liveStatus === 'stream' ? 'Live • Instant Push' : 'Live • Auto Sync'}</span>
            </span>

            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              className={`px-3.5 py-2 rounded-full text-[11px] font-mono uppercase font-bold border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                soundEnabled
                  ? isLight
                    ? 'bg-white border-[#E2DDD5] text-[#121212]'
                    : 'bg-[#141414] border-white/15 text-white'
                  : 'bg-neutral-500/10 border-neutral-500/20 text-neutral-400'
              }`}
              title="Toggle new enquiry audio chime"
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-[#FF0054]" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{soundEnabled ? 'Sound On' : 'Muted'}</span>
            </button>

            {desktopPermission !== 'unsupported' && (
              <button
                type="button"
                onClick={handleEnableDesktopAlerts}
                className={`px-3.5 py-2 rounded-full text-[11px] font-mono uppercase font-bold border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  desktopPermission === 'granted'
                    ? isLight
                      ? 'bg-white border-[#E2DDD5] text-[#121212]'
                      : 'bg-[#141414] border-white/15 text-[#AAFF00]'
                    : 'bg-[#FF0054] text-white border-[#FF0054] hover:bg-[#e0004a]'
                }`}
                title="Browser & mobile PWA popup notifications"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>{desktopPermission === 'granted' ? 'Device Alerts: ON' : 'Enable Device Alerts'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsPhoneAlertModalOpen(true)}
              className={`px-3.5 py-2 rounded-full text-[11px] font-mono uppercase font-bold border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                isPhonePushConfigured
                  ? isLight
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:border-emerald-500'
                    : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:border-emerald-400'
                  : 'bg-[#121212] text-white border-[#121212] hover:bg-[#2a2a2a] dark:bg-white dark:text-[#121212] dark:border-white'
              }`}
              title="Receive instant push notifications on your phone even when browser is closed"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>{isPhonePushConfigured ? 'Phone Alerts: ON' : 'Phone Alerts'}</span>
            </button>

            <button
              type="button"
              onClick={handleTestLiveNotification}
              className={`px-3 py-2 rounded-full text-[11px] font-mono uppercase font-bold border cursor-pointer transition-colors ${
                isLight
                  ? 'bg-white border-[#E2DDD5] text-[#5E5A53] hover:text-[#121212]'
                  : 'bg-[#141414] border-white/15 text-neutral-300 hover:text-white'
              }`}
            >
              Test Alert
            </button>
          </div>
        </div>

        {adminSection === 'enquiries' ? (
          <EnquiriesManager
            token={adminToken}
            onUnauthorized={handleLogout}
            onToast={showToast}
            refreshSignal={enquiriesRefreshSignal}
            focusEnquiryId={focusEnquiryId}
            onClearUnread={() => setUnreadCount(0)}
          />
        ) : (
          <>
            {/* Quick Stats Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 mb-8">
          <button
            type="button"
            onClick={() => setActiveTab('showreel')}
            className={`p-4 rounded-2xl border text-left transition-colors cursor-pointer ${isLight ? 'bg-white border-[#E2DDD5] hover:border-[#121212]' : 'bg-[#121212] border-white/10 hover:border-white/30'}`}
          >
            <span className="text-[10px] font-mono uppercase text-[#7D766D] dark:text-neutral-400 block mb-1">
              Hero Video Slider
            </span>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#FF0054]" />
              <span className="font-heading font-bold text-sm uppercase truncate">
                {heroSlides.filter((s) => !s.hidden).length}/{heroSlides.length} Live • 10s
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('short-form');
              setFormatFilter('all');
            }}
            className={`p-4 rounded-2xl border text-left transition-colors cursor-pointer ${isLight ? 'bg-white border-[#E2DDD5] hover:border-[#121212]' : 'bg-[#121212] border-white/10 hover:border-white/30'}`}
          >
            <span className="text-[10px] font-mono uppercase text-[#7D766D] dark:text-neutral-400 block mb-1">
              01 • Short-Form Reels
            </span>
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[#FF0054]" />
              <span className="font-heading font-bold text-lg">{shortFormProjects.length} Videos</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('long-form');
              setFormatFilter('all');
            }}
            className={`p-4 rounded-2xl border text-left transition-colors cursor-pointer ${isLight ? 'bg-white border-[#E2DDD5] hover:border-[#121212]' : 'bg-[#121212] border-white/10 hover:border-white/30'}`}
          >
            <span className="text-[10px] font-mono uppercase text-[#7D766D] dark:text-neutral-400 block mb-1">
              02 • Long-Form Videos
            </span>
            <div className="flex items-center gap-2">
              <Monitor className="w-4 h-4 text-[#AAFF00]" />
              <span className="font-heading font-bold text-lg">{longFormProjects.length} Videos</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('ai-ads');
              setFormatFilter('all');
            }}
            className={`p-4 rounded-2xl border text-left transition-colors cursor-pointer ${isLight ? 'bg-white border-[#E2DDD5] hover:border-[#121212]' : 'bg-[#121212] border-white/10 hover:border-white/30'}`}
          >
            <span className="text-[10px] font-mono uppercase text-[#7D766D] dark:text-neutral-400 block mb-1">
              03 • AI Ads
            </span>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#FF0054]" />
              <span className="font-heading font-bold text-lg">{aiAdProjects.length} Videos</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('all');
              setFormatFilter('all');
            }}
            className={`p-4 rounded-2xl border text-left transition-colors cursor-pointer col-span-2 sm:col-span-1 ${isLight ? 'bg-white border-[#E2DDD5] hover:border-[#121212]' : 'bg-[#121212] border-white/10 hover:border-white/30'}`}
          >
            <span className="text-[10px] font-mono uppercase text-[#7D766D] dark:text-neutral-400 block mb-1">
              Total Portfolio
            </span>
            <div className="flex items-center gap-2">
              <Film className="w-4 h-4 text-[#638AFF]" />
              <span className="font-heading font-bold text-lg">{projects.length} Videos</span>
            </div>
          </button>
        </div>

        {/* Section Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 scrollbar-none border-b border-[#E2DDD5] dark:border-white/10">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 rounded-xl text-xs font-mono uppercase font-bold tracking-wider transition-all cursor-pointer flex items-center gap-2 flex-shrink-0 ${
              activeTab === 'all'
                ? isLight
                  ? 'bg-[#121212] text-white shadow-md'
                  : 'bg-[#AAFF00] text-[#080808] shadow-glow-lime'
                : 'text-[#5E5A53] hover:text-[#121212] dark:text-neutral-400 hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>All Videos ({projects.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('short-form')}
            className={`px-4 py-2 rounded-xl text-xs font-mono uppercase font-bold tracking-wider transition-all cursor-pointer flex items-center gap-2 flex-shrink-0 ${
              activeTab === 'short-form'
                ? isLight
                  ? 'bg-[#121212] text-white shadow-md'
                  : 'bg-[#AAFF00] text-[#080808] shadow-glow-lime'
                : 'text-[#5E5A53] hover:text-[#121212] dark:text-neutral-400 hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 text-[#FF0054]" />
            <span>Short-Form Reels ({shortFormProjects.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('long-form')}
            className={`px-4 py-2 rounded-xl text-xs font-mono uppercase font-bold tracking-wider transition-all cursor-pointer flex items-center gap-2 flex-shrink-0 ${
              activeTab === 'long-form'
                ? isLight
                  ? 'bg-[#121212] text-white shadow-md'
                  : 'bg-[#AAFF00] text-[#080808] shadow-glow-lime'
                : 'text-[#5E5A53] hover:text-[#121212] dark:text-neutral-400 hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Monitor className="w-3.5 h-3.5 text-[#AAFF00]" />
            <span>Long-Form Videos ({longFormProjects.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('ai-ads')}
            className={`px-4 py-2 rounded-xl text-xs font-mono uppercase font-bold tracking-wider transition-all cursor-pointer flex items-center gap-2 flex-shrink-0 ${
              activeTab === 'ai-ads'
                ? isLight
                  ? 'bg-[#121212] text-white shadow-md'
                  : 'bg-[#AAFF00] text-[#080808] shadow-glow-lime'
                : 'text-[#5E5A53] hover:text-[#121212] dark:text-neutral-400 hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#FF0054]" />
            <span>AI Ads ({aiAdProjects.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('showreel')}
            className={`px-4 py-2 rounded-xl text-xs font-mono uppercase font-bold tracking-wider transition-all cursor-pointer flex items-center gap-2 flex-shrink-0 ${
              activeTab === 'showreel'
                ? isLight
                  ? 'bg-[#121212] text-white shadow-md'
                  : 'bg-[#AAFF00] text-[#080808] shadow-glow-lime'
                : 'text-[#5E5A53] hover:text-[#121212] dark:text-neutral-400 hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            <span>Hero Video Slider ({heroSlides.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('add')}
            className={`px-4 py-2 rounded-xl text-xs font-mono uppercase font-bold tracking-wider transition-all cursor-pointer flex items-center gap-2 flex-shrink-0 ${
              activeTab === 'add'
                ? isLight
                  ? 'bg-[#121212] text-white shadow-md'
                  : 'bg-[#AAFF00] text-[#080808] shadow-glow-lime'
                : 'text-[#5E5A53] hover:text-[#121212] dark:text-neutral-400 hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Add New</span>
          </button>

          <button
            onClick={() => setActiveTab('export')}
            className={`px-4 py-2 rounded-xl text-xs font-mono uppercase font-bold tracking-wider transition-all cursor-pointer flex items-center gap-2 ml-auto flex-shrink-0 ${
              activeTab === 'export'
                ? isLight
                  ? 'bg-[#121212] text-white shadow-md'
                  : 'bg-[#AAFF00] text-[#080808] shadow-glow-lime'
                : 'text-[#5E5A53] hover:text-[#121212] dark:text-neutral-400 hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Backup & Export</span>
          </button>
        </div>

        {/* TAB 1, 2, 3, 4: PROJECT VIDEOS LIST (All, Short-Form Reels, Long-Form Videos, AI Ads) */}
        {(activeTab === 'all' ||
          activeTab === 'short-form' ||
          activeTab === 'long-form' ||
          activeTab === 'ai-ads') && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-heading font-extrabold text-xl uppercase tracking-tight">
                  {activeTab === 'short-form'
                    ? '01 // Short-Form Reels'
                    : activeTab === 'long-form'
                    ? '02 // Long-Form Videos (16:9 & YouTube)'
                    : activeTab === 'ai-ads'
                    ? '03 // AI Ads & Brand Commercials'
                    : 'All Video Sections (Short-Form, Long-Form & AI Ads)'}
                </h2>
                <p className="text-xs font-mono text-[#5E5A53] dark:text-neutral-400 mt-1">
                  Assign each video to Short-Form Reels, Long-Form Videos, or AI Ads, edit title/link/format, and click "Save Changes".
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div
                  className={`inline-flex items-center p-1 rounded-xl border text-[10px] font-mono uppercase font-bold ${
                    isLight ? 'bg-white border-[#E2DDD5]' : 'bg-[#141414] border-white/10'
                  }`}
                >
                  {(['all', '9:16', '16:9'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setFormatFilter(fmt)}
                      className={`px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                        formatFilter === fmt
                          ? 'bg-[#FF0054] text-white'
                          : isLight
                          ? 'text-[#5E5A53] hover:text-[#121212]'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      {fmt === 'all' ? 'All Formats' : fmt}
                    </button>
                  ))}
                </div>

                <span className="text-xs font-mono px-3 py-1 rounded-full bg-black/5 dark:bg-white/10">
                  {displayedProjects.length} items
                </span>
              </div>
            </div>

            {displayedProjects.length === 0 ? (
              <div
                className={`p-10 text-center rounded-3xl border border-dashed ${
                  isLight ? 'bg-white/70 border-[#E2DDD5]' : 'bg-[#141414] border-white/15'
                }`}
              >
                <p className="font-heading font-bold uppercase text-base mb-1.5">
                  No videos in{' '}
                  {activeTab === 'short-form'
                    ? 'Short-Form Reels'
                    : activeTab === 'long-form'
                    ? 'Long-Form Videos'
                    : activeTab === 'ai-ads'
                    ? 'AI Ads'
                    : 'this view'}{' '}
                  yet
                </p>
                <p className="text-xs font-mono text-[#5E5A53] dark:text-neutral-400 max-w-md mx-auto mb-4">
                  Add a new video directly to this section or change an existing video&apos;s Section dropdown under All Videos.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    openAddForSection(
                      activeTab === 'short-form'
                        ? 'Short-Form Editing'
                        : activeTab === 'long-form'
                        ? 'Long-Form Editing'
                        : 'AI Ad Production',
                      activeTab === 'long-form' ? '16:9' : '9:16'
                    )
                  }
                  className="px-5 py-2.5 rounded-full text-xs font-heading font-bold uppercase tracking-wider bg-[#FF0054] text-white hover:bg-[#e0004a] inline-flex items-center gap-2 cursor-pointer shadow-md"
                >
                  <Plus className="w-4 h-4" />
                  <span>
                    Add{' '}
                    {activeTab === 'short-form'
                      ? 'Short-Form Reel'
                      : activeTab === 'long-form'
                      ? 'Long-Form Video'
                      : activeTab === 'ai-ads'
                      ? 'AI Ad'
                      : 'New Video'}
                  </span>
                </button>
              </div>
            ) : (
            <div className="grid grid-cols-1 gap-4 sm:gap-6">
              {displayedProjects.map((proj, idx) => {
                const currentFormat = getProjectFormat(proj);
                const currentSection = getProjectSection(proj);
                const isVertical = currentFormat === '9:16';
                const currentUrl = getProjectUrl(proj);
                const currentTitle = getProjectTitle(proj);
                const currentThumb = getProjectThumbnail(proj);
                const parsed = parseVideoUrl(currentUrl);

                return (
                  <div
                    key={proj.id}
                    className={`p-5 sm:p-6 rounded-3xl border transition-all ${
                      isLight
                        ? 'bg-white border-[#E2DDD5] shadow-xs hover:border-[#121212]'
                        : 'bg-[#121212] border-white/10 hover:border-white/30'
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row items-start lg:items-center gap-6">
                      
                      {/* Video Thumbnail with Hover Play Button & Manual Upload */}
                      <div className="flex-shrink-0 flex flex-col items-center gap-2 w-full sm:w-48">
                        <div className="relative w-full rounded-2xl overflow-hidden bg-black border border-[#E2DDD5] dark:border-white/10 group aspect-video sm:aspect-auto sm:h-28">
                          <img
                            src={currentThumb}
                            alt={currentTitle}
                            onError={(e) => {
                              if (parsed.type === 'youtube' && parsed.videoId) {
                                e.currentTarget.src = `https://img.youtube.com/vi/${parsed.videoId}/hqdefault.jpg`;
                              }
                            }}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                          <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                            <button
                              type="button"
                              onClick={() => onPlayVideo(currentUrl, currentTitle, isVertical ? '9:16' : '16:9')}
                              className="w-10 h-10 rounded-full bg-[#FF0054] text-white flex items-center justify-center shadow-lg shadow-[#FF0054]/30 transform group-hover:scale-110 transition-transform cursor-pointer"
                              title="Test Play Video"
                            >
                              <Play className="w-4 h-4 fill-current ml-0.5" />
                            </button>
                          </div>

                          <span
                            className={`absolute bottom-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-mono uppercase font-bold text-white ${
                              isVertical ? 'bg-[#FF0054]' : 'bg-black/80'
                            }`}
                          >
                            {isVertical ? '9:16' : '16:9'}
                          </span>
                        </div>

                        {/* Manual Upload Thumbnail Button on Preview */}
                        <label className="w-full py-1.5 px-3 rounded-xl text-[10px] font-mono uppercase tracking-wider font-bold border border-dashed border-[#E2DDD5] dark:border-white/20 hover:border-[#FF0054] dark:hover:border-[#AAFF00] bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 text-center cursor-pointer transition-colors flex items-center justify-center gap-1.5 shadow-xs">
                          <Upload className="w-3 h-3 text-[#FF0054]" />
                          <span>Upload Thumbnail</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                handleImageFileUpload(file, (dataUrl) => {
                                  handleThumbChange(proj.id, dataUrl);
                                  showToast(`🖼️ Thumbnail uploaded! Click "Save Changes" to apply.`);
                                });
                              }
                            }}
                          />
                        </label>
                      </div>

                      {/* Video Details & Quick Title/Link/Thumbnail Editor */}
                      <div className="flex-grow w-full space-y-3">
                        {/* Top Category Badge & Action Buttons */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono uppercase tracking-wider text-[#FF0054] font-bold">
                              {PORTFOLIO_SECTIONS.find((s) => s.id === currentSection)?.label || proj.category}
                            </span>
                            <span className="text-[10px] font-mono text-[#7D766D] dark:text-neutral-400">
                              • {isVertical ? '9:16 Vertical Reel' : '16:9 Widescreen'}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {/* Reorder Buttons */}
                            <button
                              type="button"
                              onClick={() => handleMoveProject(proj.id, 'up')}
                              disabled={idx === 0}
                              className="p-1.5 rounded-lg border border-[#E2DDD5] dark:border-white/10 disabled:opacity-20 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer transition-colors"
                              title="Move Up"
                              aria-label="Move Up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveProject(proj.id, 'down')}
                              disabled={idx === displayedProjects.length - 1}
                              className="p-1.5 rounded-lg border border-[#E2DDD5] dark:border-white/10 disabled:opacity-20 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer transition-colors"
                              title="Move Down"
                              aria-label="Move Down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>

                            {/* Delete Button with In-App Confirmation (Works in all browsers without window.confirm blocking) */}
                            {confirmDeleteId === proj.id ? (
                              <div className="flex items-center gap-1 bg-red-500/10 border border-red-500/40 rounded-lg p-0.5">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteProject(proj.id, currentTitle)}
                                  className="px-2 py-1 rounded bg-red-500 text-white text-[10px] font-mono font-bold hover:bg-red-600 cursor-pointer shadow-xs"
                                  title="Confirm delete"
                                >
                                  Delete?
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-1.5 py-1 rounded text-neutral-400 hover:text-white text-[10px] font-mono cursor-pointer"
                                  title="Cancel"
                                >
                                  ✕
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(proj.id)}
                                className="p-1.5 rounded-lg border border-red-500/20 text-red-500 hover:bg-red-500/10 cursor-pointer transition-colors"
                                title="Delete Video"
                                aria-label="Delete Video"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Section & Format Selectors */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[10px] font-mono uppercase tracking-wider text-[#7D766D] dark:text-neutral-400 font-bold mb-1">
                              Website Section
                            </label>
                            <select
                              value={currentSection}
                              onChange={(e) => handleSectionChange(proj.id, e.target.value as ServiceCategory)}
                              className={`w-full px-3 py-2 rounded-xl text-xs font-mono border cursor-pointer ${
                                isLight
                                  ? 'bg-[#F7F6F2] border-[#E2DDD5] text-black'
                                  : 'bg-[#181818] border-white/15 text-white'
                              }`}
                            >
                              {PORTFOLIO_SECTIONS.map((sec) => (
                                <option key={sec.id} value={sec.id}>
                                  {sec.code} • {sec.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[10px] font-mono uppercase tracking-wider text-[#7D766D] dark:text-neutral-400 font-bold mb-1">
                              Aspect Ratio / Format
                            </label>
                            <select
                              value={currentFormat}
                              onChange={(e) => handleFormatChange(proj.id, e.target.value as VideoFormat)}
                              className={`w-full px-3 py-2 rounded-xl text-xs font-mono border cursor-pointer ${
                                isLight
                                  ? 'bg-[#F7F6F2] border-[#E2DDD5] text-black'
                                  : 'bg-[#181818] border-white/15 text-white'
                              }`}
                            >
                              <option value="9:16">9:16 Vertical Reel</option>
                              <option value="16:9">16:9 Widescreen / Long-Form</option>
                            </select>
                          </div>
                        </div>

                        {/* Editable Video Title / Name Input */}
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-[10px] font-mono uppercase tracking-wider text-[#7D766D] dark:text-neutral-400 font-bold flex items-center gap-1.5">
                              <Edit3 className="w-3 h-3 text-[#FF0054]" />
                              <span>Video Title / Name</span>
                            </label>
                            <span className="text-[10px] font-mono text-[#7D766D] dark:text-neutral-400">
                              (Click to edit title)
                            </span>
                          </div>
                          <div className="relative">
                            <input
                              type="text"
                              value={currentTitle}
                              onChange={(e) => handleTitleInputChange(proj.id, e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveProject(proj);
                              }}
                              placeholder="e.g. AETHEL LUMINA: ZERO-GRAVITY ESSENCE"
                              className={`w-full px-3.5 py-2 rounded-xl text-xs sm:text-sm font-heading font-extrabold uppercase border transition-all ${
                                isLight
                                  ? 'bg-[#F7F6F2] border-[#E2DDD5] text-black focus:border-[#121212] focus:bg-white'
                                  : 'bg-[#181818] border-white/15 text-white focus:border-[#AAFF00] focus:bg-[#202020]'
                              }`}
                            />
                          </div>
                        </div>

                        {/* YouTube / Video URL Input Bar */}
                        <div>
                          <label className="block text-[10px] font-mono uppercase tracking-wider text-[#7D766D] dark:text-neutral-400 font-bold mb-1">
                            Video Link (YouTube URL or MP4)
                          </label>
                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                            <div className="relative flex-grow">
                              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-400">
                                <Link2 className="w-4 h-4" />
                              </div>
                              <input
                                type="text"
                                value={currentUrl}
                                onChange={(e) => handleUrlInputChange(proj.id, e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleSaveProject(proj);
                                }}
                                placeholder="Paste YouTube Link (e.g. https://www.youtube.com/watch?v=... or shorts)"
                                className={`w-full pl-9 pr-3 py-2 rounded-xl text-xs font-mono border transition-all ${
                                  isLight
                                    ? 'bg-[#F7F6F2] border-[#E2DDD5] text-black focus:border-[#121212] focus:bg-white'
                                    : 'bg-[#181818] border-white/15 text-white focus:border-[#AAFF00] focus:bg-[#202020]'
                                }`}
                              />
                            </div>

                            <button
                              onClick={() => handleSaveProject(proj)}
                              className="px-4 py-2 rounded-xl text-xs font-heading font-bold uppercase tracking-wider bg-[#121212] text-white dark:bg-[#AAFF00] dark:text-black flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity shadow-sm flex-shrink-0"
                            >
                              <Save className="w-3.5 h-3.5 stroke-[2.5]" />
                              <span>Save Changes</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onPlayVideo(currentUrl, currentTitle, isVertical ? '9:16' : '16:9')}
                              className={`px-3 py-2 rounded-xl text-xs font-mono uppercase border transition-colors flex items-center justify-center gap-1 cursor-pointer flex-shrink-0 ${
                                isLight
                                  ? 'bg-white border-[#E2DDD5] hover:bg-[#EFECE6]'
                                  : 'bg-[#161616] border-white/15 hover:bg-white/10'
                              }`}
                              title="Preview video inside player"
                            >
                              <Play className="w-3 h-3 text-[#FF0054]" />
                              <span>Preview</span>
                            </button>
                          </div>
                        </div>

                        {/* Custom Thumbnail Image Input & Manual Upload Bar */}
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-[10px] font-mono uppercase tracking-wider text-[#7D766D] dark:text-neutral-400 font-bold flex items-center gap-1.5">
                              <ImageIcon className="w-3 h-3 text-[#AAFF00]" />
                              <span>Custom Thumbnail / Poster Image</span>
                            </label>
                            {editingThumbs[proj.id] && (
                              <span className="text-[10px] font-mono text-emerald-500 font-bold flex items-center gap-1">
                                ✓ Custom image ready (Click Save Changes)
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="relative flex-grow">
                              <input
                                type="text"
                                value={currentThumb}
                                onChange={(e) => handleThumbChange(proj.id, e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleSaveProject(proj);
                                }}
                                placeholder="Paste image URL (https://...) or upload image"
                                className={`w-full px-3 py-1.5 rounded-xl text-xs font-mono border transition-all ${
                                  isLight
                                    ? 'bg-[#F7F6F2] border-[#E2DDD5] text-black focus:border-[#121212] focus:bg-white'
                                    : 'bg-[#181818] border-white/15 text-white focus:border-[#AAFF00] focus:bg-[#202020]'
                                }`}
                              />
                            </div>

                            <label className="px-3 py-1.5 rounded-xl text-xs font-mono uppercase font-bold border border-[#E2DDD5] dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/10 flex items-center gap-1.5 cursor-pointer flex-shrink-0 transition-colors">
                              <Upload className="w-3.5 h-3.5 text-[#FF0054]" />
                              <span>Upload File</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    handleImageFileUpload(file, (dataUrl) => {
                                      handleThumbChange(proj.id, dataUrl);
                                      showToast(`🖼️ Thumbnail uploaded! Click "Save Changes" to apply.`);
                                    });
                                  }
                                }}
                              />
                            </label>

                            {parsed.type === 'youtube' && parsed.videoId && (
                              <button
                                type="button"
                                onClick={() => {
                                  const ytThumb = `https://img.youtube.com/vi/${parsed.videoId}/hqdefault.jpg`;
                                  handleThumbChange(proj.id, ytThumb);
                                  showToast(`🎯 Fetched YouTube video thumbnail! Click "Save Changes" to apply.`);
                                }}
                                className="px-3 py-1.5 rounded-xl text-xs font-mono uppercase font-bold border border-red-500/25 text-red-500 hover:bg-red-500/10 flex items-center gap-1.5 cursor-pointer flex-shrink-0 transition-colors"
                                title="Fetch YouTube video thumbnail (first frame or custom upload)"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Fetch YouTube Thumbnail</span>
                              </button>
                            )}
                          </div>
                        </div>

                  <span className="text-[10px] font-mono">
                    {parsed.type === 'youtube' ? (
                      <span className="text-red-500 font-bold flex items-center gap-1">
                        ● YouTube Video Detected (ID: {parsed.videoId}) — Plays smoothly via embed player
                      </span>
                    ) : parsed.type === 'vimeo' ? (
                      <span className="text-blue-400 font-bold flex items-center gap-1">
                        ● Vimeo Video Detected
                      </span>
                    ) : (
                      <span className="text-[#5E5A53] dark:text-neutral-400">
                        Native / MP4 Video File
                      </span>
                    )}
                  </span>

                      </div>

                    </div>
                  </div>
                );
              })}
            </div>
            )}
          </div>
        )}

        {/* TAB 4: HERO 2-VIDEO SLIDER EDITOR */}
        {activeTab === 'showreel' && (
          <div className="max-w-6xl mx-auto space-y-6">
            <div className="border-b pb-4 border-[#E2DDD5] dark:border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <span className="text-xs font-mono font-bold uppercase tracking-widest text-[#FF0054]">
                  HOMEPAGE HERO SLIDER // 10S INTERVAL
                </span>
                <h2 className="font-heading font-extrabold text-2xl sm:text-3xl uppercase tracking-tight mt-1">
                  Hero Section Video Slider (2 Videos)
                </h2>
                <p className="text-xs font-mono text-[#5E5A53] dark:text-neutral-400 mt-1">
                  Manage both video cards in the Hero section. Hide either card anytime, or hide both to hide the entire video card section.
                </p>
              </div>
              <div className="flex items-center gap-2 self-start sm:self-end">
                <span
                  className={`px-3 py-1.5 rounded-full text-[11px] font-mono font-bold uppercase border ${
                    tempHeroSlides.filter((s) => !s.hidden).length === 0
                      ? 'bg-[#FF0054]/10 text-[#FF0054] border-[#FF0054]/30'
                      : isLight
                        ? 'bg-white text-[#121212] border-[#E2DDD5]'
                        : 'bg-[#141414] text-neutral-300 border-white/15'
                  }`}
                >
                  {tempHeroSlides.filter((s) => !s.hidden).length} of {tempHeroSlides.length} cards visible
                </span>
              </div>
            </div>

            <form onSubmit={handleSaveHeroSlides} className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {tempHeroSlides.map((slide, idx) => {
                  const previewThumb = getEffectiveThumbnail(slide.videoUrl, slide.thumbnail || undefined);
                  const parsedSlide = parseVideoUrl(slide.videoUrl, false);
                  const isHidden = Boolean(slide.hidden);
                  return (
                    <div
                      key={slide.id || idx}
                      className={`p-5 sm:p-6 rounded-3xl border space-y-4 transition-opacity ${
                        isHidden ? 'opacity-75' : ''
                      } ${
                        isLight ? 'bg-white border-[#E2DDD5]' : 'bg-[#141414] border-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#FF0054]">
                              HERO SLIDE 0{idx + 1} {idx === 0 ? '• PRIMARY' : '• SECONDARY'}
                            </span>
                            {isHidden && (
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase bg-neutral-500/15 text-neutral-500 dark:text-neutral-300 border border-neutral-500/25">
                                HIDDEN
                              </span>
                            )}
                          </div>
                          <h3 className="font-heading font-extrabold text-lg uppercase tracking-tight">
                            {idx === 0 ? 'First Video (0s - 10s)' : 'Second Video (10s - 20s)'}
                          </h3>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleHeroSlideHidden(idx)}
                            title={isHidden ? `Show Hero Card 0${idx + 1} on homepage` : `Hide Hero Card 0${idx + 1} from homepage`}
                            className={`px-3.5 py-2 rounded-full text-[11px] font-mono uppercase font-bold border transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                              isHidden
                                ? 'bg-[#FF0054] text-white border-[#FF0054] hover:bg-[#e0004a]'
                                : isLight
                                  ? 'bg-[#F7F6F2] text-[#121212] border-[#E2DDD5] hover:border-[#FF0054]/40 hover:text-[#FF0054]'
                                  : 'bg-[#1C1C1C] text-neutral-200 border-white/15 hover:border-[#FF0054]/50 hover:text-[#FF0054]'
                            }`}
                          >
                            {isHidden ? (
                              <>
                                <Eye className="w-3.5 h-3.5" />
                                <span>Unhide</span>
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3.5 h-3.5" />
                                <span>Hide</span>
                              </>
                            )}
                          </button>

                          {slide.videoUrl && (
                            <button
                              type="button"
                              onClick={() => onPlayVideo(slide.videoUrl, slide.title || `Hero Video ${idx + 1}`, slide.format)}
                              className="px-3.5 py-2 rounded-full text-[11px] font-mono uppercase font-bold bg-[#FF0054]/10 text-[#FF0054] hover:bg-[#FF0054] hover:text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5 fill-current" />
                              <span>Test Play</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Live 16:10 Preview Box */}
                      <div className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-black border border-white/10">
                        {isHidden && (
                          <div className="absolute inset-0 z-20 bg-black/65 backdrop-blur-[2px] flex flex-col items-center justify-center text-white gap-1.5 pointer-events-none">
                            <EyeOff className="w-6 h-6 text-[#FF0054]" />
                            <span className="text-xs font-mono font-bold uppercase tracking-widest">
                              Hidden From Homepage
                            </span>
                          </div>
                        )}
                        {slide.format === '9:16' ? (
                          <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
                            <img
                              src={previewThumb}
                              alt=""
                              aria-hidden="true"
                              className="absolute inset-0 w-full h-full object-cover blur-xl opacity-45 scale-110"
                            />
                            <img
                              src={previewThumb}
                              alt={slide.title}
                              className="relative z-10 h-full w-auto aspect-[9/16] object-cover"
                            />
                          </div>
                        ) : (
                          <img
                            src={previewThumb}
                            alt={slide.title}
                            className="w-full h-full object-cover"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />
                        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between text-white">
                          <div className="min-w-0">
                            <span className="text-[9px] font-mono uppercase tracking-widest text-[#FF0054] font-bold block">
                              {slide.kicker || (idx === 0 ? 'WATCH STUDIO REEL' : 'FEATURED WORK')}
                            </span>
                            <span className="font-heading font-bold text-xs uppercase truncate block">
                              {slide.title || 'Untitled Video'}
                            </span>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-black/75 border border-white/20 text-[9px] font-mono">
                            {slide.format}
                          </span>
                        </div>
                      </div>

                      {/* Quick Pick From Portfolio */}
                      {projects.length > 0 && (
                        <div>
                          <label className="block text-[11px] font-mono uppercase font-bold tracking-wider mb-1.5 text-[#5E5A53] dark:text-neutral-400">
                            Quick Fill from Portfolio
                          </label>
                          <select
                            value=""
                            onChange={(e) => {
                              const picked = projects.find((p) => p.id === e.target.value);
                              if (!picked) return;
                              const pickedUrl = picked.fullVideoUrl || picked.videoPreviewUrl;
                              const pickedFormat: VideoFormat =
                                picked.format === '9:16' || picked.aspectRatio === '9:16' ? '9:16' : '16:9';
                              updateTempHeroSlide(idx, {
                                title: picked.title,
                                kicker: picked.category.toUpperCase(),
                                videoUrl: pickedUrl,
                                thumbnail: getEffectiveThumbnail(pickedUrl, picked.thumbnail),
                                format: pickedFormat,
                              });
                            }}
                            className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-mono border cursor-pointer ${
                              isLight
                                ? 'bg-[#F7F6F2] border-[#E2DDD5] text-black'
                                : 'bg-[#181818] border-white/15 text-white'
                            }`}
                          >
                            <option value="">-- Select an existing portfolio video --</option>
                            {projects.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.title} ({p.format || '16:9'})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {/* Video URL */}
                      <div>
                        <label className="block text-xs font-mono uppercase font-bold tracking-wider mb-1.5">
                          Video URL (YouTube / Shorts / Vimeo / MP4)
                        </label>
                        <input
                          type="text"
                          value={slide.videoUrl}
                          onChange={(e) => {
                            const val = e.target.value;
                            const parsed = parseVideoUrl(val);
                            const isShorts = val.toLowerCase().includes('/shorts/');
                            updateTempHeroSlide(idx, {
                              videoUrl: val,
                              thumbnail: parsed.type === 'youtube' && parsed.thumbnailUrl ? parsed.thumbnailUrl : slide.thumbnail,
                              format: isShorts ? '9:16' : slide.format,
                            });
                          }}
                          placeholder="e.g. https://www.youtube.com/watch?v=... or /assets/sample-reel.mp4"
                          className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-mono border ${
                            isLight
                              ? 'bg-[#F7F6F2] border-[#E2DDD5] text-black focus:border-[#121212]'
                              : 'bg-[#181818] border-white/15 text-white focus:border-[#AAFF00]'
                          }`}
                        />
                      </div>

                      {/* Title + Kicker + Format */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-mono uppercase font-bold tracking-wider mb-1.5">
                            Caption Title
                          </label>
                          <input
                            type="text"
                            value={slide.title}
                            onChange={(e) => updateTempHeroSlide(idx, { title: e.target.value })}
                            placeholder="Video caption shown in hero"
                            className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-mono border ${
                              isLight
                                ? 'bg-[#F7F6F2] border-[#E2DDD5] text-black'
                                : 'bg-[#181818] border-white/15 text-white'
                            }`}
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-mono uppercase font-bold tracking-wider mb-1.5">
                            Format
                          </label>
                          <select
                            value={slide.format}
                            onChange={(e) => updateTempHeroSlide(idx, { format: e.target.value as VideoFormat })}
                            className={`w-full px-3 py-2.5 rounded-xl text-xs font-mono border ${
                              isLight
                                ? 'bg-[#F7F6F2] border-[#E2DDD5] text-black'
                                : 'bg-[#181818] border-white/15 text-white'
                            }`}
                          >
                            <option value="16:9">16:9 Widescreen</option>
                            <option value="9:16">9:16 Vertical</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-mono uppercase font-bold tracking-wider mb-1.5">
                          Small Pink Label
                        </label>
                        <input
                          type="text"
                          value={slide.kicker}
                          onChange={(e) => updateTempHeroSlide(idx, { kicker: e.target.value })}
                          placeholder="WATCH STUDIO REEL"
                          className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-mono border ${
                            isLight
                              ? 'bg-[#F7F6F2] border-[#E2DDD5] text-black'
                              : 'bg-[#181818] border-white/15 text-white'
                          }`}
                        />
                      </div>

                      {/* Thumbnail */}
                      <div>
                        <label className="block text-[11px] font-mono uppercase font-bold tracking-wider mb-1.5">
                          Custom Thumbnail / Poster
                        </label>
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={slide.thumbnail}
                            onChange={(e) => updateTempHeroSlide(idx, { thumbnail: e.target.value })}
                            placeholder="Image URL or upload file"
                            className={`flex-1 min-w-[180px] px-3.5 py-2.5 rounded-xl text-xs font-mono border ${
                              isLight
                                ? 'bg-[#F7F6F2] border-[#E2DDD5] text-black'
                                : 'bg-[#181818] border-white/15 text-white'
                            }`}
                          />
                          <label className="px-3.5 py-2.5 rounded-xl text-[11px] font-heading font-bold uppercase tracking-wider bg-[#FF0054] text-white hover:bg-[#e0004a] inline-flex items-center gap-1.5 cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Upload</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleImageFileUpload(file, (dataUrl) => {
                                    updateTempHeroSlide(idx, { thumbnail: dataUrl });
                                    showToast(`🖼️ Thumbnail uploaded for Slide 0${idx + 1}. Click Save Hero Videos Live.`);
                                  });
                                }
                              }}
                            />
                          </label>
                          {parsedSlide.type === 'youtube' && parsedSlide.videoId && (
                            <button
                              type="button"
                              onClick={() => {
                                updateTempHeroSlide(idx, {
                                  thumbnail: `https://img.youtube.com/vi/${parsedSlide.videoId}/hqdefault.jpg`,
                                });
                                showToast(`🎯 Fetched YouTube thumbnail for Slide 0${idx + 1}!`);
                              }}
                              className="px-3 py-2.5 rounded-xl text-[11px] font-mono uppercase font-bold border border-red-500/25 text-red-500 hover:bg-red-500/10 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>YouTube</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  className="px-7 py-3.5 rounded-full text-xs font-heading font-bold uppercase tracking-wider bg-[#FF0054] text-white hover:bg-[#e0004a] inline-flex items-center gap-2 cursor-pointer shadow-md"
                >
                  <Save className="w-4 h-4 stroke-[2.5]" />
                  <span>Save Hero Videos Live</span>
                </button>
                <span className="text-xs font-mono text-[#5E5A53] dark:text-neutral-400">
                  Changes appear immediately in the Hero slider on the homepage and persist on the server.
                </span>
              </div>
            </form>
          </div>
        )}

        {/* TAB 5: ADD NEW VIDEO FORM */}
        {activeTab === 'add' && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="border-b pb-4 border-[#E2DDD5] dark:border-white/10">
              <span className="text-xs font-mono font-bold uppercase tracking-widest text-[#FF0054]">
                EXPAND PORTFOLIO
              </span>
              <h2 className="font-heading font-extrabold text-2xl sm:text-3xl uppercase tracking-tight mt-1">
                Add New Video Ad to Portfolio
              </h2>
              <p className="text-xs font-mono text-[#5E5A53] dark:text-neutral-400 mt-1">
                Add a 9:16 vertical reel or a 16:9 cinematic widescreen commercial using any YouTube link.
              </p>
            </div>

            <form onSubmit={handleCreateNewVideo} className={`p-6 sm:p-8 rounded-3xl border space-y-5 ${
              isLight ? 'bg-white border-[#E2DDD5]' : 'bg-[#141414] border-white/10'
            }`}>
              
              <div>
                <label className="block text-xs font-mono uppercase font-bold tracking-wider mb-2">
                  Video Title *
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Nike Cyberpunk: Zero Gravity Ad"
                  className={`w-full px-4 py-3 rounded-xl text-xs font-mono border ${
                    isLight ? 'bg-[#F7F6F2] border-[#E2DDD5] text-black' : 'bg-[#181818] border-white/15 text-white'
                  }`}
                />
              </div>

              {/* 3-Section Picker */}
              <div>
                <label className="block text-xs font-mono uppercase font-bold tracking-wider mb-2">
                  Website Section *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {PORTFOLIO_SECTIONS.map((sec) => {
                    const isSelected = normalizeProjectCategory(newCategory) === sec.id;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => {
                          setNewCategory(sec.id);
                          setNewFormat(sec.defaultFormat);
                        }}
                        className={`p-3 rounded-2xl border text-left cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-[#FF0054] text-white border-[#FF0054] shadow-md'
                            : isLight
                            ? 'bg-[#F7F6F2] border-[#E2DDD5] hover:border-[#121212]'
                            : 'bg-[#181818] border-white/10 text-neutral-300 hover:border-white/30'
                        }`}
                      >
                        <span
                          className={`text-[10px] font-mono font-bold uppercase block ${
                            isSelected ? 'text-white/85' : 'text-[#FF0054]'
                          }`}
                        >
                          Section {sec.code}
                        </span>
                        <span className="font-heading font-bold text-xs uppercase block mt-0.5">
                          {sec.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Format Switcher: 9:16 vs 16:9 */}
              <div>
                <label className="block text-xs font-mono uppercase font-bold tracking-wider mb-2">
                  Video Format *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setNewFormat('9:16')}
                    className={`p-3.5 rounded-2xl border text-xs font-mono uppercase font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                      newFormat === '9:16'
                        ? 'bg-[#FF0054] text-white border-[#FF0054] shadow-md'
                        : isLight
                        ? 'bg-[#F7F6F2] border-[#E2DDD5]'
                        : 'bg-[#181818] border-white/10 text-neutral-400'
                    }`}
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>9:16 Vertical Reel</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setNewFormat('16:9')}
                    className={`p-3.5 rounded-2xl border text-xs font-mono uppercase font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                      newFormat === '16:9'
                        ? 'bg-[#121212] text-white dark:bg-[#AAFF00] dark:text-black border-transparent shadow-md'
                        : isLight
                        ? 'bg-[#F7F6F2] border-[#E2DDD5]'
                        : 'bg-[#181818] border-white/10 text-neutral-400'
                    }`}
                  >
                    <Monitor className="w-4 h-4" />
                    <span>16:9 Widescreen / Long-Form</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase font-bold tracking-wider mb-2">
                  Category
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as ProjectCategory)}
                  className={`w-full px-4 py-3 rounded-xl text-xs font-mono border ${
                    isLight ? 'bg-[#F7F6F2] border-[#E2DDD5] text-black' : 'bg-[#181818] border-white/15 text-white'
                  }`}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase font-bold tracking-wider mb-2">
                  YouTube / Video URL *
                </label>
                <input
                  type="text"
                  required
                  value={newVideoUrl}
                  onChange={(e) => {
                    setNewVideoUrl(e.target.value);
                    const p = parseVideoUrl(e.target.value);
                    if (p.type === 'youtube' && p.thumbnailUrl && !newThumbnail) {
                      setNewThumbnail(p.thumbnailUrl);
                    }
                  }}
                  placeholder="https://www.youtube.com/watch?v=... or https://youtube.com/shorts/..."
                  className={`w-full px-4 py-3 rounded-xl text-xs font-mono border ${
                    isLight ? 'bg-[#F7F6F2] border-[#E2DDD5] text-black' : 'bg-[#181818] border-white/15 text-white'
                  }`}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-mono uppercase font-bold tracking-wider">
                    Thumbnail Image (Auto-fetched from YouTube or Upload)
                  </label>
                  <span className="text-[11px] font-mono text-[#5E5A53] dark:text-neutral-400">
                    Upload from computer or paste image URL
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div className="relative flex-grow">
                    <input
                      type="text"
                      value={newThumbnail}
                      onChange={(e) => setNewThumbnail(e.target.value)}
                      placeholder="https://... or click Upload Image"
                      className={`w-full px-4 py-3 rounded-xl text-xs font-mono border ${
                        isLight ? 'bg-[#F7F6F2] border-[#E2DDD5] text-black' : 'bg-[#181818] border-white/15 text-white'
                      }`}
                    />
                  </div>

                  <label className="px-5 py-3 rounded-xl text-xs font-heading font-bold uppercase tracking-wider bg-[#121212] text-white dark:bg-[#AAFF00] dark:text-black hover:opacity-90 flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-all flex-shrink-0">
                    <Upload className="w-4 h-4 stroke-[2.5]" />
                    <span>Upload Image File</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          handleImageFileUpload(file, (dataUrl) => {
                            setNewThumbnail(dataUrl);
                            showToast('🖼️ Custom thumbnail image loaded!');
                          });
                        }
                      }}
                    />
                  </label>
                </div>

                {newThumbnail && (
                  <div className="mt-3 flex items-center gap-3">
                    <div className="w-20 h-12 rounded-lg overflow-hidden border border-[#E2DDD5] dark:border-white/10 bg-black flex-shrink-0">
                      <img src={newThumbnail} alt="Thumbnail preview" className="w-full h-full object-cover" />
                    </div>
                    <span className="text-[11px] font-mono text-emerald-500 font-bold flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      Thumbnail Image Loaded
                    </span>
                    <button
                      type="button"
                      onClick={() => setNewThumbnail('')}
                      className="text-[10px] font-mono text-red-500 underline ml-auto cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-mono uppercase font-bold tracking-wider mb-2">
                  Short Description
                </label>
                <textarea
                  rows={3}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="A cinematic story exploring luxury aesthetics, micro fluid simulations, and high retention pacing..."
                  className={`w-full px-4 py-3 rounded-xl text-xs font-mono border ${
                    isLight ? 'bg-[#F7F6F2] border-[#E2DDD5] text-black' : 'bg-[#181818] border-white/15 text-white'
                  }`}
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-4 rounded-full text-xs font-heading font-bold uppercase tracking-wider bg-[#FF0054] text-white hover:bg-[#e0004a] flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Publish New Video to Website</span>
                </button>
              </div>

            </form>
          </div>
        )}

        {/* TAB 6: BACKUP & EXPORT */}
        {activeTab === 'export' && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="border-b pb-4 border-[#E2DDD5] dark:border-white/10">
              <span className="text-xs font-mono font-bold uppercase tracking-widest text-[#FF0054]">
                STORAGE & CODE SYNCHRONIZATION
              </span>
              <h2 className="font-heading font-extrabold text-2xl sm:text-3xl uppercase tracking-tight mt-1">
                Data Persistence & Code Protection
              </h2>
              <p className="text-xs font-mono text-[#5E5A53] dark:text-neutral-400 mt-1">
                Any video you add, remove, or edit is stored safely on the live server and will NEVER be erased by code redeployments.
              </p>
            </div>

            {/* Permanent Protection Info Card */}
            <div className={`p-5 rounded-2xl border flex items-start gap-3.5 ${
              isLight ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-emerald-500/10 border-emerald-500/30'
            }`}>
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
              <div className="space-y-1.5 text-xs font-mono">
                <p className="font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                  Automatic Live Retention Active
                </p>
                <p className={isLight ? 'text-neutral-700' : 'text-neutral-300'}>
                  Your videos are stored in server-side persistent storage (<code className="px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10 text-[11px]">videos.user.json</code>).
                  Every GitHub deployment automatically preserves your live videos before building and commits them directly to your repository code.
                </p>
                <div className="pt-2">
                  <span className="text-[11px] text-[#7D766D] dark:text-neutral-400 block mb-1">
                    To pull live video changes into your local VS Code / repository anytime, run:
                  </span>
                  <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-mono text-[11px] border ${
                    isLight ? 'bg-white border-[#E2DDD5] text-black' : 'bg-black/40 border-white/15 text-emerald-400'
                  }`}>
                    <Terminal className="w-3.5 h-3.5 text-[#FF0054]" />
                    <span>npm run sync-videos</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Code Export & Download Card */}
            <div className={`p-6 rounded-3xl border space-y-4 ${
              isLight ? 'bg-white border-[#E2DDD5]' : 'bg-[#141414] border-white/10'
            }`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="font-heading font-bold text-sm uppercase">
                    Export Code Snippets
                  </span>
                  <div className="flex rounded-lg border border-[#E2DDD5] dark:border-white/15 p-0.5 text-[11px] font-mono">
                    <button
                      type="button"
                      onClick={() => setExportView('ts')}
                      className={`px-2.5 py-1 rounded-md transition-all cursor-pointer font-bold ${
                        exportView === 'ts'
                          ? 'bg-[#FF0054] text-white shadow-xs'
                          : 'text-[#7D766D] dark:text-neutral-400 hover:text-black dark:hover:text-white'
                      }`}
                    >
                      projects.ts
                    </button>
                    <button
                      type="button"
                      onClick={() => setExportView('json')}
                      className={`px-2.5 py-1 rounded-md transition-all cursor-pointer font-bold ${
                        exportView === 'json'
                          ? 'bg-[#FF0054] text-white shadow-xs'
                          : 'text-[#7D766D] dark:text-neutral-400 hover:text-black dark:hover:text-white'
                      }`}
                    >
                      videos.json
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {exportView === 'ts' ? (
                    <>
                      <button
                        type="button"
                        onClick={handleCopyTS}
                        className="px-3 py-1.5 rounded-xl text-xs font-mono uppercase bg-[#121212] text-white dark:bg-white dark:text-black flex items-center gap-1.5 cursor-pointer font-bold transition-all hover:scale-[1.02]"
                      >
                        {copiedTS ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedTS ? 'Copied TS!' : 'Copy TS Code'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadFile('projects.ts', generateProjectsTS(), 'text/typescript')}
                        className="px-3 py-1.5 rounded-xl text-xs font-mono uppercase bg-[#FF0054] text-white flex items-center gap-1.5 cursor-pointer font-bold transition-all hover:scale-[1.02]"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download projects.ts</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={handleCopyCode}
                        className="px-3 py-1.5 rounded-xl text-xs font-mono uppercase bg-[#121212] text-white dark:bg-white dark:text-black flex items-center gap-1.5 cursor-pointer font-bold transition-all hover:scale-[1.02]"
                      >
                        {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedCode ? 'Copied JSON!' : 'Copy JSON'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadFile('videos.json', exportProjectsJSON(), 'application/json')}
                        className="px-3 py-1.5 rounded-xl text-xs font-mono uppercase bg-[#FF0054] text-white flex items-center gap-1.5 cursor-pointer font-bold transition-all hover:scale-[1.02]"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download videos.json</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              <textarea
                readOnly
                value={exportView === 'ts' ? generateProjectsTS() : exportProjectsJSON()}
                rows={11}
                className={`w-full p-3 rounded-xl text-[11px] font-mono border select-all ${
                  isLight ? 'bg-[#F7F6F2] border-[#E2DDD5] text-black' : 'bg-[#181818] border-white/15 text-neutral-300'
                }`}
              />

              <div className="pt-4 border-t border-[#E2DDD5] dark:border-white/10 flex items-center justify-between">
                <div>
                  <h4 className="font-heading font-bold text-sm uppercase text-red-500">
                    Reset Portfolio
                  </h4>
                  <p className="text-xs font-mono text-[#5E5A53] dark:text-neutral-400">
                    Revert all video links and showcase projects back to default factory settings.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (window.confirm('Are you sure you want to reset all projects and showreel to default?')) {
                      resetProjects();
                      await syncToServer('/assets/sample-reel.mp4', 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=1400&auto=format&fit=crop', []);
                      showToast('🔄 Portfolio reset to original defaults');
                    }
                  }}
                  className="px-4 py-2 rounded-full text-xs font-mono uppercase border border-red-500 text-red-500 hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
                >
                  Reset Defaults
                </button>
              </div>
            </div>
          </div>
        )}
          </>
        )}

      </div>

      {/* Phone Push Alerts Setup Modal */}
      {isPhoneAlertModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
          <div
            className={`w-full max-w-lg p-6 rounded-3xl border shadow-2xl transition-colors my-8 ${
              isLight ? 'bg-white border-[#E2DDD5] text-[#121212]' : 'bg-[#141414] border-white/20 text-white'
            }`}
          >
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#E2DDD5] dark:border-white/10">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-[#FF0054]/10 text-[#FF0054] flex items-center justify-center">
                  <Smartphone className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="font-heading font-extrabold text-sm sm:text-base uppercase tracking-tight">
                    Phone Push Alerts
                  </h3>
                  <p className="text-[10px] font-mono text-[#5E5A53] dark:text-neutral-400">
                    Instant alerts on iPhone & Android even when the browser is closed
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPhoneAlertModalOpen(false)}
                className="p-1.5 rounded-full text-neutral-400 hover:text-[#FF0054] cursor-pointer"
                aria-label="Close phone alerts modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSavePhoneAlerts} className="space-y-4">
              {/* Master Toggle */}
              <label
                className={`flex items-center justify-between p-3.5 rounded-2xl border cursor-pointer ${
                  isLight ? 'bg-[#F7F6F2] border-[#E2DDD5]' : 'bg-[#1C1C1C] border-white/10'
                }`}
              >
                <div>
                  <span className="font-heading font-bold text-xs uppercase block">
                    Enable Instant Phone Push Alerts
                  </span>
                  <span className="text-[11px] font-mono text-[#5E5A53] dark:text-neutral-400">
                    Ping your phone immediately whenever a client submits Start a Project
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={phoneAlertConfig.enabled}
                  onChange={(e) =>
                    setPhoneAlertConfig((prev) => ({ ...prev, enabled: e.target.checked }))
                  }
                  className="w-4 h-4 accent-[#FF0054] cursor-pointer"
                />
              </label>

              {/* Option 1: ntfy (Free iOS/Android App) */}
              <div
                className={`p-4 rounded-2xl border space-y-2.5 ${
                  isLight ? 'bg-white border-[#E2DDD5]' : 'bg-[#181818] border-white/10'
                }`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-heading font-bold uppercase flex items-center gap-1.5">
                    <BellRing className="w-3.5 h-3.5 text-[#FF0054]" />
                    <span>1. ntfy Mobile App (Free iOS & Android)</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleGenerateNtfyTopic}
                    className="px-2.5 py-1 rounded-full text-[10px] font-mono uppercase font-bold bg-[#FF0054]/10 text-[#FF0054] hover:bg-[#FF0054] hover:text-white transition-colors cursor-pointer"
                  >
                    Generate Private Topic
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={phoneAlertConfig.ntfyTopic}
                    onChange={(e) =>
                      setPhoneAlertConfig((prev) => ({ ...prev, ntfyTopic: e.target.value }))
                    }
                    placeholder="e.g. clipslab-alerts-9x7k2m"
                    className={`flex-1 px-3 py-2 text-xs font-mono rounded-xl border outline-none ${
                      isLight
                        ? 'bg-[#F7F6F2] border-[#E2DDD5] text-black'
                        : 'bg-[#121212] border-white/15 text-white'
                    }`}
                  />
                  {phoneAlertConfig.ntfyTopic && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(phoneAlertConfig.ntfyTopic);
                        setCopiedNtfyTopic(true);
                        setTimeout(() => setCopiedNtfyTopic(false), 2000);
                      }}
                      className={`px-3 py-2 rounded-xl text-[11px] font-mono uppercase font-bold border cursor-pointer inline-flex items-center gap-1 ${
                        isLight
                          ? 'bg-[#F7F6F2] border-[#E2DDD5] text-[#121212]'
                          : 'bg-[#121212] border-white/15 text-white'
                      }`}
                    >
                      {copiedNtfyTopic ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedNtfyTopic ? 'Copied' : 'Copy'}</span>
                    </button>
                  )}
                </div>

                <p className="text-[11px] font-mono text-[#5E5A53] dark:text-neutral-400 leading-relaxed">
                  Install the free <strong>ntfy</strong> app on your phone, tap <strong>+</strong>, and enter this exact topic name.
                  {phoneAlertConfig.ntfyTopic && (
                    <>
                      {' '}
                      Or open{' '}
                      <a
                        href={`${phoneAlertConfig.ntfyServer || 'https://ntfy.sh'}/${encodeURIComponent(
                          phoneAlertConfig.ntfyTopic
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="underline text-[#FF0054] inline-flex items-center gap-0.5"
                      >
                        ntfy.sh/{phoneAlertConfig.ntfyTopic}
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </>
                  )}
                </p>
              </div>

              {/* Option 2: Telegram Bot */}
              <div
                className={`p-4 rounded-2xl border space-y-2.5 ${
                  isLight ? 'bg-white border-[#E2DDD5]' : 'bg-[#181818] border-white/10'
                }`}
              >
                <span className="text-xs font-heading font-bold uppercase block">
                  2. Telegram Bot Alert (Optional)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={phoneAlertConfig.telegramBotToken}
                    onChange={(e) =>
                      setPhoneAlertConfig((prev) => ({
                        ...prev,
                        telegramBotToken: e.target.value,
                      }))
                    }
                    placeholder="Bot Token (from @BotFather)"
                    className={`px-3 py-2 text-xs font-mono rounded-xl border outline-none ${
                      isLight
                        ? 'bg-[#F7F6F2] border-[#E2DDD5] text-black'
                        : 'bg-[#121212] border-white/15 text-white'
                    }`}
                  />
                  <input
                    type="text"
                    value={phoneAlertConfig.telegramChatId}
                    onChange={(e) =>
                      setPhoneAlertConfig((prev) => ({ ...prev, telegramChatId: e.target.value }))
                    }
                    placeholder="Your Telegram Chat ID"
                    className={`px-3 py-2 text-xs font-mono rounded-xl border outline-none ${
                      isLight
                        ? 'bg-[#F7F6F2] border-[#E2DDD5] text-black'
                        : 'bg-[#121212] border-white/15 text-white'
                    }`}
                  />
                </div>
              </div>

              {/* Option 3: Custom Webhook */}
              <div
                className={`p-4 rounded-2xl border space-y-2 ${
                  isLight ? 'bg-white border-[#E2DDD5]' : 'bg-[#181818] border-white/10'
                }`}
              >
                <span className="text-xs font-heading font-bold uppercase block">
                  3. Custom Webhook URL (Optional)
                </span>
                <input
                  type="url"
                  value={phoneAlertConfig.webhookUrl}
                  onChange={(e) =>
                    setPhoneAlertConfig((prev) => ({ ...prev, webhookUrl: e.target.value }))
                  }
                  placeholder="https://... (WhatsApp gateway, Make, Zapier, Discord)"
                  className={`w-full px-3 py-2 text-xs font-mono rounded-xl border outline-none ${
                    isLight
                      ? 'bg-[#F7F6F2] border-[#E2DDD5] text-black'
                      : 'bg-[#121212] border-white/15 text-white'
                  }`}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  disabled={isTestingPhoneAlert}
                  onClick={() => handleTriggerPhoneTestPush(true)}
                  className={`px-4 py-2.5 rounded-full text-xs font-mono uppercase font-bold border inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                    isLight
                      ? 'bg-white border-[#E2DDD5] text-[#121212] hover:border-[#FF0054] hover:text-[#FF0054]'
                      : 'bg-[#1C1C1C] border-white/15 text-white hover:border-[#FF0054] hover:text-[#FF0054]'
                  }`}
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>{isTestingPhoneAlert ? 'Sending...' : 'Send Test Phone Alert'}</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPhoneAlertModalOpen(false)}
                    className="px-4 py-2.5 rounded-full text-xs font-mono uppercase border cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingPhoneAlerts}
                    className="px-5 py-2.5 rounded-full text-xs font-heading font-bold uppercase bg-[#FF0054] text-white hover:bg-[#e0004a] transition-colors cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-60"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{isSavingPhoneAlerts ? 'Saving...' : 'Save Phone Alerts'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change Admin Credentials Modal */}
      {isCredsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div
            className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl transition-colors ${
              isLight ? 'bg-white border-[#E2DDD5]' : 'bg-[#141414] border-white/20'
            }`}
          >
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#E2DDD5] dark:border-white/10">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#AAFF00]" />
                <span className="font-heading font-bold text-sm uppercase">Change Administrator Login</span>
              </div>
              <button
                type="button"
                onClick={() => setIsCredsModalOpen(false)}
                className="text-xs font-mono text-neutral-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveNewCredentials} className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase font-bold mb-1">
                  New Administrator User ID
                </label>
                <input
                  type="text"
                  value={newUserId}
                  onChange={(e) => setNewUserId(e.target.value)}
                  placeholder="Enter new User ID"
                  required
                  className={`w-full px-3 py-2 text-xs font-mono rounded-lg border outline-none ${
                    isLight ? 'bg-[#F7F6F2] border-[#E2DDD5]' : 'bg-[#1E1E1E] border-white/10 text-white'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase font-bold mb-1">
                  New Password
                </label>
                <input
                  type="text"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  required
                  className={`w-full px-3 py-2 text-xs font-mono rounded-lg border outline-none ${
                    isLight ? 'bg-[#F7F6F2] border-[#E2DDD5]' : 'bg-[#1E1E1E] border-white/10 text-white'
                  }`}
                />
                <p className="mt-1 text-[10px] font-mono text-[#AAFF00] flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>Credentials are saved permanently to your server backend and update across all devices.</span>
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIsCredsModalOpen(false)}
                  className="px-4 py-2 rounded-full text-xs font-mono uppercase border cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingCreds}
                  className="px-5 py-2 rounded-full text-xs font-heading font-bold uppercase bg-[#FF0054] text-white hover:bg-[#e0004a] transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSavingCreds ? 'Saving to Server...' : 'Save Credentials'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};