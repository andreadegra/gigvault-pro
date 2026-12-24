// Database locale IndexedDB (Zero server, capienza elevata per foto e scalette)

const DB_NAME = "GigVaultProDB";
const DB_VERSION = 1;
const STORE_NAME = "app_data";

export interface SongItem {
  id: string;
  title: string;
  artist: string;
  bpm: number;
  beatsPerMeasure: number;
  musicalKey: string;
  instrumentNote: string; // es. "Strato Drop D", "Capo 2", "Patch 04"
  durationSec: number;
  lyricsAndNotes: string;
}

export interface Setlist {
  id: string;
  name: string;
  date?: string;
  songs: SongItem[];
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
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
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    store.put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadStoreData<T>(key: string, fallback: T): Promise<T> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result !== undefined ? req.result : fallback);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return fallback;
  }
}

export async function exportFullBackup(): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(STORE_NAME, "readonly");
  const store = tx.objectStore(STORE_NAME);
  const allKeysReq = store.getAllKeys();

  allKeysReq.onsuccess = async () => {
    const keys = allKeysReq.result;
    const dateStr = new Date().toISOString().slice(0, 10);
    const backup: Record<string, unknown> = {
      exportedAt: new Date().toISOString(),
      app: "GigVault Pro",
    };

    for (const k of keys) {
      backup[String(k)] = await loadStoreData(String(k), null);
    }

    const fileName = `gigvault-backup-${dateStr}.json`;
    const jsonString = JSON.stringify(backup, null, 2);
    const file = new File([jsonString], fileName, { type: "application/json" });

    // Smartphone / Tablet: apre Mail / Condivisione con il file già allegato
    if (
      typeof navigator !== "undefined" &&
      navigator.canShare &&
      navigator.canShare({ files: [file] })
    ) {
      try {
        await navigator.share({
          title: `Backup GigVault Pro - ${dateStr}`,
          text: `Configurazione completa GigVault Pro (${dateStr}). Salva l'allegato e importalo da "Importa" su qualsiasi dispositivo.`,
          files: [file],
        });
        return;
      } catch {
        // Se annullato o non supportato, esegue il download + mailto
      }
    }

    // PC: scarica il file .json e apre l'email precompilata
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    const subject = encodeURIComponent(`Backup GigVault Pro - ${dateStr}`);
    const body = encodeURIComponent(
      `Ciao,\n\nallega a questa email il file "${fileName}" appena scaricato nella cartella Download.\n\nPer ripristinarlo su un altro tablet o PC:\n1. Apri GigVault Pro\n2. Clicca su "Importa"\n3. Seleziona il file ${fileName}`
    );
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };
}

export async function importFullBackup(file: File): Promise<boolean> {
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (parsed.app !== "GigVault Pro") return false;

    for (const [key, val] of Object.entries(parsed)) {
      if (key !== "exportedAt" && key !== "app") {
        await saveStoreData(key, val);
      }
    }
    return true;
  } catch {
    return false;
  }
}
