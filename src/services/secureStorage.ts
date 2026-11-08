import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Auth session storage backed by the device keychain/keystore.
 * SecureStore values are limited (~2KB), so long values are chunked.
 */
const CHUNK = 1800;

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') return globalThis.localStorage?.getItem(key) ?? null;
  const countStr = await SecureStore.getItemAsync(`${key}__n`);
  if (!countStr) return SecureStore.getItemAsync(key);
  const n = parseInt(countStr, 10);
  const parts = await Promise.all(Array.from({ length: n }, (_, i) => SecureStore.getItemAsync(`${key}__${i}`)));
  if (parts.some((p) => p === null)) return null;
  return parts.join('');
}

async function removeItem(key: string): Promise<void> {
  if (Platform.OS === 'web') return globalThis.localStorage?.removeItem(key);
  const countStr = await SecureStore.getItemAsync(`${key}__n`);
  if (countStr) {
    const n = parseInt(countStr, 10);
    await Promise.all(Array.from({ length: n }, (_, i) => SecureStore.deleteItemAsync(`${key}__${i}`)));
    await SecureStore.deleteItemAsync(`${key}__n`);
  }
  await SecureStore.deleteItemAsync(key);
}

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') return globalThis.localStorage?.setItem(key, value);
  await removeItem(key);
  if (value.length <= CHUNK) {
    await SecureStore.setItemAsync(key, value);
    return;
  }
  const n = Math.ceil(value.length / CHUNK);
  for (let i = 0; i < n; i++) await SecureStore.setItemAsync(`${key}__${i}`, value.slice(i * CHUNK, (i + 1) * CHUNK));
  await SecureStore.setItemAsync(`${key}__n`, String(n));
}

export const secureStorage = { getItem, setItem, removeItem };
