export const NOTIFIED_KEYS_STORAGE = 'studysprint_notified_reminders_v1';

export type BrowserNotificationPermissionState = NotificationPermission | 'unsupported';

export function getBrowserNotificationPermission(): BrowserNotificationPermissionState {
  try {
    if (typeof window === 'undefined' || !('Notification' in window) || !window.Notification) {
      return 'unsupported';
    }
    const perm = window.Notification.permission;
    if (perm === 'granted' || perm === 'denied' || perm === 'default') {
      return perm;
    }
    return 'unsupported';
  } catch {
    return 'unsupported';
  }
}

export async function ensureServiceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  try {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      return null;
    }
    const existing = await navigator.serviceWorker.getRegistration('/');
    if (existing) return existing;
    return await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  } catch {
    return null;
  }
}

export async function requestBrowserNotificationPermission(): Promise<{
  ok: boolean;
  permission: BrowserNotificationPermissionState;
}> {
  const current = getBrowserNotificationPermission();
  if (current === 'unsupported') {
    return { ok: false, permission: 'unsupported' };
  }
  if (current === 'granted') {
    await ensureServiceWorkerRegistration();
    return { ok: true, permission: 'granted' };
  }
  if (current === 'denied') {
    return { ok: false, permission: 'denied' };
  }
  try {
    const result = await window.Notification.requestPermission();
    if (result === 'granted') {
      await ensureServiceWorkerRegistration();
    }
    return { ok: result === 'granted', permission: result };
  } catch {
    return { ok: false, permission: 'unsupported' };
  }
}

export async function sendBrowserNotification(payload: {
  title: string;
  body: string;
  tag?: string;
}): Promise<{
  sent: boolean;
  via?: 'notification' | 'sw';
  reason: 'ok' | 'denied' | 'unsupported' | 'blocked';
}> {
  const perm = getBrowserNotificationPermission();
  if (perm === 'unsupported') {
    return { sent: false, reason: 'unsupported' };
  }
  if (perm !== 'granted') {
    return { sent: false, reason: 'denied' };
  }

  // Prefer ServiceWorkerRegistration.showNotification() when SW is active so desktop/mobile/PWA align
  try {
    const reg = await ensureServiceWorkerRegistration();
    if (reg && reg.active && typeof reg.showNotification === 'function') {
      await reg.showNotification(payload.title, {
        body: payload.body,
        tag: payload.tag,
        renotify: true,
      } as NotificationOptions);
      return { sent: true, via: 'sw', reason: 'ok' };
    }
  } catch {
    // Fall back safely to Notification constructor
  }

  try {
    const notification = new window.Notification(payload.title, {
      body: payload.body,
      tag: payload.tag,
    });
    window.setTimeout(() => {
      try {
        notification.close();
      } catch {
        // Ignore
      }
    }, 8000);
    return { sent: true, via: 'notification', reason: 'ok' };
  } catch {
    return { sent: false, reason: 'blocked' };
  }
}

function readNotifiedMap(): Record<string, number> {
  try {
    const raw = localStorage.getItem(NOTIFIED_KEYS_STORAGE);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const now = Date.now();
      const map: Record<string, number> = {};
      for (const item of parsed) {
        if (typeof item === 'string' && item) {
          map[item] = now;
        }
      }
      return map;
    }
    if (typeof parsed === 'object' && parsed !== null) {
      const map: Record<string, number> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'number' && Number.isFinite(v)) {
          map[k] = v;
        }
      }
      return map;
    }
    return {};
  } catch {
    return {};
  }
}

function writeNotifiedMap(map: Record<string, number>): void {
  try {
    const entries = Object.entries(map)
      .sort((a, b) => a[1] - b[1])
      .slice(-80);
    localStorage.setItem(NOTIFIED_KEYS_STORAGE, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Ignore storage quota / blocked localStorage
  }
}

export function getReminderLastNotifiedMs(key: string): number | null {
  const map = readNotifiedMap();
  return typeof map[key] === 'number' ? map[key] : null;
}

export function shouldRepeatReminderNotification(
  repeatMinutes: number | undefined,
  lastNotifiedMs: number | null,
  nowMs: number = Date.now(),
): boolean {
  if (lastNotifiedMs === null) return true;
  const interval = typeof repeatMinutes === 'number' ? repeatMinutes : 15;
  if (interval <= 0) return false; // 0 = Once
  return nowMs - lastNotifiedMs >= interval * 60_000;
}

export function markReminderNotifiedNow(key: string, nowMs: number = Date.now()): void {
  const map = readNotifiedMap();
  map[key] = nowMs;
  writeNotifiedMap(map);
}

export function clearNotifiedReminderKeyForReminder(reminderId: string): void {
  const map = readNotifiedMap();
  const prefix = `${reminderId}:`;
  let changed = false;
  for (const key of Object.keys(map)) {
    if (key.startsWith(prefix)) {
      delete map[key];
      changed = true;
    }
  }
  if (changed) {
    writeNotifiedMap(map);
  }
}

export function clearNotifiedReminderKeys(): void {
  try {
    localStorage.removeItem(NOTIFIED_KEYS_STORAGE);
  } catch {
    // Ignore
  }
}
