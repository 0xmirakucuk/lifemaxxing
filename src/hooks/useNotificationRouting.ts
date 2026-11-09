import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

/** Opens the screen a tapped notification points to. */
export function useNotificationRouting(enabled: boolean) {
  useEffect(() => {
    if (!enabled || Platform.OS === 'web') return;
    const open = (n: Notifications.Notification) => {
      const url = n.request.content.data?.url;
      if (typeof url === 'string' && url.startsWith('/')) router.push(url as never);
    };
    let sub: { remove: () => void } | null = null;
    try {
      const last = Notifications.getLastNotificationResponse();
      if (last) open(last.notification);
      sub = Notifications.addNotificationResponseReceivedListener((r) => open(r.notification));
    } catch {
      // Notifications unavailable in this environment.
    }
    return () => sub?.remove();
  }, [enabled]);
}
