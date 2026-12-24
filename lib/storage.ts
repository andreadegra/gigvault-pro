export interface SongItem {
  id: string;
  title: string;
  artist?: string;
  bpm: number;
  beatsPerMeasure: number;
  musicalKey: string;
  instrumentNote: string;
  durationSec: number;
  lyricsAndNotes: string;
}

export interface Setlist {
  id: string;
  name: string;
  songs: SongItem[];
}

export interface StageElement {
  id: string;
  type: string;
  label: string;
  x: number;
  y: number;
  notes?: string;
}

export interface GigMember {
  id: string;
  name: string;
  role: string;
  expenses: number;
  sharePercent?: number;
}

export interface GearItem {
  id: string;
  name: string;
  category: string;
  serialNumber?: string;
  value?: number;
  notes?: string;
}

const DB_NAME = "GigVaultProDB";
const DB_VERSION = 1;
const STORE_NAME = "keyval";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB non disponibile"));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveStoreData<T>(key: string, value: T): Promise<void> {
  try {
    localStorage.setItem(`gv_${key}`, JSON.stringify(value));
  } catch {
    // Ignora eventuali limiti di quota localStorage
  }

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put(value, key);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch (err) {
    console.warn("Fallback su localStorage per chiave:", key, err);
  }
}

export async function loadStoreData<T>(key: string, defaultValue: T): Promise<T> {
  try {
    const db = await openDatabase();
    const result = await new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        db.close();
        resolve(req.result as T | undefined);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });

    if (result !== undefined && result !== null) {
      return result;
    }
  } catch {
    // Passa al fallback localStorage
  }

  try {
    const raw = localStorage.getItem(`gv_${key}`);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (parsed !== null && parsed !== undefined) {
        return parsed as T;
      }
    }
  } catch {
    // Ignora errori JSON
  }

  return defaultValue;
}

export async function clearAllStoreData(): Promise<void> {
  try {
    localStorage.clear();
    sessionStorage.clear();
  } catch (e) {
    console.error("Errore pulizia localStorage:", e);
  }

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve) => {
      const storeNames = Array.from(db.objectStoreNames);
      if (storeNames.length === 0) {
        db.close();
        resolve();
        return;
      }
      const tx = db.transaction(storeNames, "readwrite");
      for (const name of storeNames) {
        tx.objectStore(name).clear();
      }
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch (err) {
    console.error("Errore pulizia IndexedDB:", err);
  }
}
