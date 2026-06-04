/**
 * Persistence for completed drives using AsyncStorage. All drives are stored
 * under a single key as a JSON array, newest first. This is plenty for a
 * single-user telematics demo and keeps reads/writes simple.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DriveRecord } from '../types';

const STORAGE_KEY = '@safe_drive/drives';

/** Load all saved drives, newest first. Returns [] on any read/parse error. */
export const getDrives = async (): Promise<DriveRecord[]> => {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as DriveRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('[driveStorage] failed to read drives', err);
    return [];
  }
};

/** Persist a new drive (prepended). Returns the updated list. */
export const saveDrive = async (drive: DriveRecord): Promise<DriveRecord[]> => {
  const drives = await getDrives();
  const updated = [drive, ...drives];
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.warn('[driveStorage] failed to save drive', err);
  }
  return updated;
};

/** Delete a single drive by id. Returns the updated list. */
export const deleteDrive = async (id: string): Promise<DriveRecord[]> => {
  const drives = await getDrives();
  const updated = drives.filter((d) => d.id !== id);
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.warn('[driveStorage] failed to delete drive', err);
  }
  return updated;
};

/** Remove all saved drives. */
export const clearDrives = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    console.warn('[driveStorage] failed to clear drives', err);
  }
};

/** Average score across all drives, or null when there is no history. */
export const averageScore = (drives: DriveRecord[]): number | null => {
  if (drives.length === 0) return null;
  const sum = drives.reduce((s, d) => s + d.score, 0);
  return Math.round(sum / drives.length);
};
