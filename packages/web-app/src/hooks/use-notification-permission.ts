import { useSyncExternalStore } from 'react';
import { isMatching } from 'ts-pattern';

export type NotificationAccess = NotificationPermission | 'insecure' | 'unsupported';

const accessListeners = new Set<() => void>();

// Browsers show notifications only to pages on localhost or HTTPS, and iOS only to installed apps.
export function readNotificationAccess(): NotificationAccess {
  if (!window.isSecureContext) return 'insecure';
  return 'Notification' in window ? Notification.permission : 'unsupported';
}

// The browser's site settings can change it while the page is open.
function subscribeToNotificationAccess(onChange: () => void): () => void {
  accessListeners.add(onChange);
  let status: PermissionStatus | null = null;
  let isSubscribed = true;
  if ('permissions' in navigator) {
    navigator.permissions
      .query({ name: 'notifications' })
      .then(result => {
        if (!isSubscribed) return;
        status = result;
        status.addEventListener('change', onChange);
      })
      .catch(() => undefined);
  }
  return () => {
    isSubscribed = false;
    accessListeners.delete(onChange);
    status?.removeEventListener('change', onChange);
  };
}

async function requestNotificationPermission() {
  if (!isMatching('default', readNotificationAccess())) return;
  await Notification.requestPermission();
  for (const listener of accessListeners) listener();
}

export function useNotificationPermission(): [NotificationAccess, () => Promise<void>] {
  const access = useSyncExternalStore(subscribeToNotificationAccess, readNotificationAccess);
  return [access, requestNotificationPermission];
}
