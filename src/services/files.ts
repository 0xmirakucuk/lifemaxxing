import { File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { Platform, Share } from 'react-native';
import { all, requireUserId } from '../db/client';
import { TABLES, decodeRow, type SyncedTable } from '../db/schema';

/** Lets the user pick a profile photo and keeps a private copy in app storage. */
export async function pickAvatar(): Promise<string | null> {
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.6,
  });
  if (res.canceled || !res.assets?.[0]) return null;
  const src = res.assets[0].uri;
  if (Platform.OS === 'web') return src;
  try {
    const dest = new File(Paths.document, `avatar-${Date.now()}.jpg`);
    new File(src).copySync(dest);
    return dest.uri;
  } catch {
    return src;
  }
}

/** Builds a JSON export of all of the user's data. */
export function buildExport(): Record<string, unknown> {
  const uid = requireUserId();
  const out: Record<string, unknown> = { exported_at: new Date().toISOString(), app: 'LifeMaxxing', format_version: 1 };
  for (const t of Object.keys(TABLES) as SyncedTable[]) {
    out[t] = all<Record<string, unknown>>(`SELECT * FROM ${t} WHERE user_id = ? AND deleted_at IS NULL`, [uid]).map((r) => {
      const row = decodeRow<Record<string, unknown>>(t, r);
      delete row.server_updated_at;
      return row;
    });
  }
  return out;
}

export async function exportData(): Promise<void> {
  const json = JSON.stringify(buildExport(), null, 2);
  if (Platform.OS === 'web') {
    await Share.share({ message: json });
    return;
  }
  const file = new File(Paths.cache, `lifemaxxing-export-${new Date().toISOString().slice(0, 10)}.json`);
  if (file.exists) file.delete();
  file.create();
  file.write(json);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Export LifeMaxxing data', UTI: 'public.json' });
  } else {
    await Share.share({ message: json });
  }
}
