import { Alert, Platform, type AlertButton } from 'react-native';

/**
 * react-native-web's Alert.alert is a no-op. For the web preview, map alerts
 * to browser dialogs so confirmations work. Native platforms are untouched.
 */
export function installWebAlert() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  Alert.alert = (title: string, message?: string, buttons?: AlertButton[]) => {
    const text = [title, message].filter(Boolean).join('\n\n');
    const actions = (buttons ?? []).filter((b) => b.style !== 'cancel');
    const cancel = (buttons ?? []).find((b) => b.style === 'cancel');
    if (actions.length === 0) {
      window.alert(text);
      cancel?.onPress?.();
      return;
    }
    if (actions.length === 1) {
      if (window.confirm(text)) actions[0].onPress?.();
      else cancel?.onPress?.();
      return;
    }
    const choice = window.prompt(`${text}\n\n${actions.map((a, i) => `${i + 1}. ${a.text}`).join('\n')}`, '1');
    const idx = Number(choice) - 1;
    if (choice !== null && actions[idx]) actions[idx].onPress?.();
    else cancel?.onPress?.();
  };
}
