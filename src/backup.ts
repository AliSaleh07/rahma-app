import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import type { State } from './storage';
import { decodeBackup, type RestorableState } from './backup-format';

type BackupFile = { app: 'shifa'; version: number; exportedAt: string; state: State };

// Writes a JSON file and opens the Android share sheet so she can keep it
// in Drive, WhatsApp or anywhere else. Nothing leaves the phone by itself.
export async function exportBackup(state: State): Promise<{ ok: boolean; message: string }> {
  if (Platform.OS === 'web') {
    return { ok: false, message: 'النسخ الاحتياطي بيشتغل على الموبايل بس.' };
  }
  try {
    const payload: BackupFile = {
      app: 'shifa',
      version: 1,
      exportedAt: new Date().toISOString(),
      state: { ...state, daily: { ...state.daily, clock: { ...state.daily.clock, remaining: state.daily.clock.endsAt === null ? state.daily.clock.remaining : Math.min(state.daily.clock.remaining, Math.max(0, state.daily.clock.endsAt - Date.now())), endsAt: null } } },
    };
    const name = `shifa-backup-${new Date().toISOString().slice(0, 10)}.json`;
    const uri = `${FileSystem.cacheDirectory}${name}`;
    await FileSystem.writeAsStringAsync(uri, JSON.stringify(payload, null, 2), {
      encoding: FileSystem.EncodingType.UTF8,
    });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'احفظي نسخة من بياناتك' });
      return { ok: true, message: 'الملف جاهز، احفظيه في أي مكان تحبيه.' };
    }
    return { ok: false, message: 'المشاركة مش متاحة على الموبايل ده.' };
  } catch {
    return { ok: false, message: 'معرفتش أعمل النسخة، جربي تاني.' };
  }
}

// Reads a backup file she picks and returns the state it carries.
export async function importBackup(): Promise<{ ok: boolean; message: string; state?: RestorableState }> {
  if (Platform.OS === 'web') {
    return { ok: false, message: 'الاسترجاع بيشتغل على الموبايل بس.' };
  }
  try {
    const picked = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
    if (picked.canceled || !picked.assets?.length) {
      return { ok: false, message: 'مفيش ملف اتختار.' };
    }
    const asset = picked.assets[0];
    const info = await FileSystem.getInfoAsync(asset.uri);
    if (!info.exists || info.isDirectory || info.size > 5_000_000) throw new Error('Invalid backup file');
    const state = decodeBackup(await FileSystem.readAsStringAsync(asset.uri));
    return { ok: true, message: 'رجعت بياناتك زي ما كانت.', state };
  } catch {
    return { ok: false, message: 'الملف فيه مشكلة، جربي ملف تاني.' };
  }
}
