/**
 * Plays a gentle two-note studio chime using Web Audio API.
 * Safe no-op if audio context is unavailable or blocked before interaction.
 */
export function playEnquiryAlertSound(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [
      { freq: 880, start: 0, duration: 0.16 },
      { freq: 1174.66, start: 0.14, duration: 0.28 },
    ];

    notes.forEach(({ freq, start, duration }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + start);

      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(0.16, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + start);
      osc.stop(now + start + duration + 0.02);
    });

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 800);
  } catch {
    // Audio playback may be restricted until user interacts with page
  }
}

export function triggerPhoneVibration(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([220, 100, 220]);
    }
  } catch {
    // Vibration not supported on desktop browsers
  }
}

export async function registerAlertServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    const reg = await navigator.serviceWorker.register('/sw.js');
    return reg;
  } catch {
    return null;
  }
}

export function getBrowserNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    await registerAlertServiceWorker();
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function triggerBrowserNotification(
  title: string,
  body: string,
  tag: string,
  onClick?: () => void,
  enquiryId?: string
): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  triggerPhoneVibration();

  const showViaServiceWorker = async (): Promise<boolean> => {
    if (!('serviceWorker' in navigator)) return false;
    try {
      const reg = await navigator.serviceWorker.getRegistration('/sw.js');
      const activeReg = reg || (await registerAlertServiceWorker());
      if (activeReg && typeof activeReg.showNotification === 'function') {
        await activeReg.showNotification(title, {
          body,
          tag,
          icon: '/assets/clips-lab-logo.png',
          badge: '/assets/clips-lab-logo.png',
          vibrate: [220, 100, 220],
          renotify: true,
          data: {
            url: '/#admin',
            enquiryId: enquiryId || null,
          },
        } as NotificationOptions);
        return true;
      }
    } catch {
      return false;
    }
    return false;
  };

  showViaServiceWorker().then((shownBySw) => {
    if (shownBySw) return;
    try {
      const notification = new Notification(title, {
        body,
        tag,
        icon: '/assets/clips-lab-logo.png',
        requireInteraction: false,
      });

      notification.onclick = () => {
        try {
          window.focus();
        } catch {}
        onClick?.();
        notification.close();
      };
    } catch {
      // Ignore restricted notification environments
    }
  });
}
