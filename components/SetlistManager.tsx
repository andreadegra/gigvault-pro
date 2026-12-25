"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Play,
  Square,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  ChevronRight,
  ChevronLeft,
  Edit3,
  Check,
  X,
  Copy,
  Music,
  Volume2,
  BookmarkPlus,
  Search,
  Sparkles,
  ClipboardPaste,
  Printer,
  Share2,
} from "lucide-react";
import { playClickSound, ClickSoundType } from "@/lib/audioEngine";
import { loadStoreData, saveStoreData } from "@/lib/storage";

export interface SongItem {
  id: string;
  title: string;
  artist?: string;
  bpm: number;
  timeSignature: string;
  key: string;
  durationSec: number;
  lyrics?: string;
}

export interface Setlist {
  id: string;
  name: string;
  songs: SongItem[];
}

const DEFAULT_SETLISTS: Setlist[] = [
  {
    id: "default-1",
    name: "Setlist 1",
    songs: [],
  },
];

const QUICK_SECTIONS = [
  "[Intro]",
  "[Strofa]",
  "[Ritornello]",
  "[Bridge]",
  "[Solo]",
  "[Finale]",
];

const QUICK_CHORDS = [
  "[C]",
  "[D]",
  "[E]",
  "[F]",
  "[G]",
  "[A]",
  "[B]",
  "[Am]",
  "[Em]",
  "[Dm]",
  "[Bm]",
  "[G7]",
];

const NOTES_SHARP = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
];

const FLAT_TO_SHARP: Record<string, string> = {
  Db: "C#",
  Eb: "D#",
  Gb: "F#",
  Ab: "G#",
  Bb: "A#",
};
const TEXTS = {
  it: {
    newSetlist: "Nuova",
    renameSetlist: "Rinomina",
    cloneSetlist: "Clona",
    copySetlistBtn: "Copia Lista",
    printSetlistBtn: "Stampa Palco",
    copiedSetlistMsg:
      "Scaletta copiata! Pronta da incollare su WhatsApp o Borderò.",
    promptNewSetlist: "Nome nuova scaletta:",
    promptRenameSetlist: "Nuovo nome scaletta:",
    promptCloneSetlist: "Nome della copia:",
    confirmDeleteSetlist: "Eliminare la scaletta",
    tracksCount: "brani",
    totalTime: "Totale",
    btnNewSong: "Nuovo Brano",
    editTrackTitle: "Modifica Brano",
    addTrackTitle: "Nuovo Brano",
    phTitle: "Titolo brano *",
    phArtist: "Artista / Autore",
    phKey: "Tonalità (es. Am)",
    lblDuration: "Durata:",
    quickSectionsLbl: "Sezioni:",
    quickChordsLbl: "Accordi:",
    btnAddNote: "+ Nota",
    btnSearchOnline: "Cerca Testo & Accordi",
    btnPasteSmart: "Incolla & Formatta",
    btnFormatExisting: "Formatta Accordi",
    alertEmptyTitle: "Inserisci prima il titolo del brano per cercarlo.",
    alertClipboardDenied:
      "Incolla il testo nella casella qui sotto e poi premi 'Formatta Accordi'.",
    promptInlineNote: "Nota da inserire nel testo (es. Stop batteria):",
    phLyrics:
      "Scrivi o incolla qui il testo e usa i tasti sopra per inserire sezioni [Ritornello], accordi [Am] e note...",
    btnCancel: "Annulla",
    btnSaveSong: "Salva Brano",
    emptySetlistTitle: "Nessun brano in scaletta",
    emptySetlistSub:
      "Premi '+ Nuovo Brano' per inserire testo, accordi, click BPM, tonalità e durata.",
    upBtn: "Sposta su",
    downBtn: "Sposta giù",
    editBtn: "Modifica",
    deleteBtn: "Elimina",
    closeLiveBtn: "Scaletta",
    stopBtn: "STOP CLICK",
    clickBtn: "CLICK",
    prevBtn: "Prec",
    nextBtn: "Succ",
    scrollLabel: "Scroll",
    transposeLabel: "Tono",
    wakeLockActive: "Schermo Attivo",
    noLyricsMsg:
      "Nessun testo inserito per questo brano. Premi 'Modifica' per aggiungerlo.",
  },
  en: {
    newSetlist: "New",
    renameSetlist: "Rename",
    cloneSetlist: "Clone",
    copySetlistBtn: "Copy List",
    printSetlistBtn: "Stage Print",
    copiedSetlistMsg:
      "Setlist copied! Ready to paste on WhatsApp or cue sheet.",
    promptNewSetlist: "New setlist name:",
    promptRenameSetlist: "Rename setlist:",
    promptCloneSetlist: "Cloned setlist name:",
    confirmDeleteSetlist: "Delete setlist",
    tracksCount: "songs",
    totalTime: "Total",
    btnNewSong: "New Song",
    editTrackTitle: "Edit Song",
    addTrackTitle: "New Song",
    phTitle: "Song title *",
    phArtist: "Artist / Composer",
    phKey: "Key (e.g. Am)",
    lblDuration: "Duration:",
    quickSectionsLbl: "Sections:",
    quickChordsLbl: "Chords:",
    btnAddNote: "+ Note",
    btnSearchOnline: "Search Lyrics & Chords",
    btnPasteSmart: "Paste & Auto-Tag",
    btnFormatExisting: "Auto-Tag Chords",
    alertEmptyTitle: "Enter the song title first to search online.",
    alertClipboardDenied:
      "Paste the text into the box below and tap 'Auto-Tag Chords'.",
    promptInlineNote: "Inline note to insert in lyrics (e.g. Drum stop):",
    phLyrics:
      "Type or paste lyrics and tap tags above to insert sections [Chorus], chords [Am] and notes...",
    btnCancel: "Cancel",
    btnSaveSong: "Save Song",
    emptySetlistTitle: "No songs in this setlist",
    emptySetlistSub:
      "Tap '+ New Song' to add lyrics, chords, click BPM, key and duration.",
    upBtn: "Move up",
    downBtn: "Move down",
    editBtn: "Edit",
    deleteBtn: "Delete",
    closeLiveBtn: "Setlist",
    stopBtn: "STOP CLICK",
    clickBtn: "CLICK",
    prevBtn: "Prev",
    nextBtn: "Next",
    scrollLabel: "Scroll",
    transposeLabel: "Key",
    wakeLockActive: "Screen Awake",
    noLyricsMsg:
      "No lyrics added for this song yet. Tap 'Edit' to add them.",
  },
};
interface Props {
  activeSetlistId: string;
  onChangeSetlistId: (id: string) => void;
  lang?: "it" | "en";
}

export default function SetlistManager({
  activeSetlistId,
  onChangeSetlistId,
  lang = "it",
}: Props) {
  const t = TEXTS[lang];
  const [setlists, setSetlists] = useState<Setlist[]>(DEFAULT_SETLISTS);
  const [isLoaded, setIsLoaded] = useState(false);

  const [viewMode, setViewMode] = useState<"list" | "editor" | "live">("list");
  const [showStagePrint, setShowStagePrint] = useState(false);
  const [selectedSongId, setSelectedSongId] = useState<string>("");

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(0);
  const [soundType, setSoundType] = useState<ClickSoundType>("woodblock");

  const [autoScroll, setAutoScroll] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState(2);
  const [transposeSemitones, setTransposeSemitones] = useState(0);
  const [liveFontStep, setLiveFontStep] = useState<0 | 1 | 2>(1);
  const [isWakeLocked, setIsWakeLocked] = useState(false);

  const lyricsContainerRef = useRef<HTMLDivElement | null>(null);
  const lyricsTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [editingSongId, setEditingSongId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formArtist, setFormArtist] = useState("");
  const [formBpm, setFormBpm] = useState("120");
  const [formTimeSig, setFormTimeSig] = useState("4/4");
  const [formKey, setFormKey] = useState("");
  const [formDurationMin, setFormDurationMin] = useState("3");
  const [formDurationSec, setFormDurationSec] = useState("30");
  const [formLyrics, setFormLyrics] = useState("");

  const audioCtxRef = useRef<AudioContext | null>(null);
  const nextNoteTimeRef = useRef<number>(0);
  const currentBeatRef = useRef<number>(0);
  const timerIDRef = useRef<number | null>(null);

  useEffect(() => {
    loadStoreData<Setlist[]>("setlists", DEFAULT_SETLISTS)
      .then((saved) => {
        if (Array.isArray(saved) && saved.length > 0) {
          const valid = saved
            .filter((s) => s && typeof s.id === "string")
            .map((s) => ({
              ...s,
              name: s.name || "Setlist 1",
              songs: Array.isArray(s.songs) ? s.songs : [],
            }));
          if (valid.length > 0) {
            setSetlists(valid);
            const found =
              valid.find((s) => s.id === activeSetlistId) || valid[0];
            if (found) {
              onChangeSetlistId(found.id);
              if (found.songs.length > 0) {
                setSelectedSongId(found.songs[0].id);
              }
            }
          }
        }
      })
      .catch(() => setSetlists(DEFAULT_SETLISTS))
      .finally(() => setIsLoaded(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isLoaded) saveStoreData("setlists", setlists);
  }, [setlists, isLoaded]);

  useEffect(() => {
    let wakeLockSentinel: { release: () => Promise<void> } | null = null;
    const requestWakeLock = async () => {
      if (viewMode !== "live") {
        setIsWakeLocked(false);
        return;
      }
      try {
        const nav = navigator as unknown as {
          wakeLock?: {
            request: (
              type: "screen"
            ) => Promise<{ release: () => Promise<void> }>;
          };
        };
        if (nav.wakeLock) {
          wakeLockSentinel = await nav.wakeLock.request("screen");
          setIsWakeLocked(true);
        }
      } catch {
        setIsWakeLocked(false);
      }
    };
    requestWakeLock();
    return () => {
      if (wakeLockSentinel) {
        wakeLockSentinel.release().catch(() => {});
        setIsWakeLocked(false);
      }
    };
  }, [viewMode]);

  const activeSetlist =
    setlists.find((s) => s.id === activeSetlistId) ||
    setlists[0] || { id: "default-1", name: "Setlist 1", songs: [] };
  const songs = activeSetlist.songs || [];
  const activeSongIndex = songs.findIndex((s) => s.id === selectedSongId);
  const activeSong =
    activeSongIndex >= 0 ? songs[activeSongIndex] : songs[0] || null;

  const beatsPerMeasure = activeSong
    ? parseInt(activeSong.timeSignature.split("/")[0], 10) || 4
    : 4;
  const activeBpm = activeSong?.bpm || 120;

  const scheduler = useCallback(() => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;

    while (nextNoteTimeRef.current < ctx.currentTime + 0.1) {
      const beatNumber = currentBeatRef.current;
      playClickSound(ctx, nextNoteTimeRef.current, beatNumber === 0, soundType);

      const delayMs = Math.max(
        0,
        (nextNoteTimeRef.current - ctx.currentTime) * 1000
      );
      setTimeout(() => {
        setCurrentBeat(beatNumber + 1);
      }, delayMs);

      const secondsPerBeat = 60.0 / activeBpm;
      nextNoteTimeRef.current += secondsPerBeat;
      currentBeatRef.current = (beatNumber + 1) % beatsPerMeasure;
    }
    timerIDRef.current = window.setTimeout(scheduler, 25);
  }, [activeBpm, beatsPerMeasure, soundType]);

  useEffect(() => {
    if (isPlaying && activeSong) {
      if (!audioCtxRef.current) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === "suspended") {
        audioCtxRef.current.resume();
      }
      currentBeatRef.current = 0;
      nextNoteTimeRef.current = audioCtxRef.current.currentTime + 0.05;
      scheduler();
    } else {
      if (timerIDRef.current) clearTimeout(timerIDRef.current);
      setCurrentBeat(0);
    }

    return () => {
      if (timerIDRef.current) clearTimeout(timerIDRef.current);
    };
  }, [isPlaying, activeSong, scheduler]);
  useEffect(() => {
    if (!autoScroll || !lyricsContainerRef.current) return;
    const stepMs = Math.max(16, Math.round(176 - scrollSpeed * 16));
    const interval = window.setInterval(() => {
      if (lyricsContainerRef.current) {
        lyricsContainerRef.current.scrollTop += 1;
      }
    }, stepMs);
    return () => clearInterval(interval);
  }, [autoScroll, scrollSpeed]);

  const transposeSingleChord = (chord: string, semitones: number): string => {
    if (semitones === 0) return chord;
    return chord.replace(/([A-G](?:#|b)?)/g, (root) => {
      const normalized = FLAT_TO_SHARP[root] || root;
      const idx = NOTES_SHARP.indexOf(normalized);
      if (idx === -1) return root;
      const nextIdx = (idx + semitones + 120) % 12;
      return NOTES_SHARP[nextIdx];
    });
  };

  const formatRawChordsText = (raw: string) => {
    const chordRegex =
      /(?<![\w\[])([A-G](?:#|b)?(?:m|maj|min|dim|aug|sus|add)?[0-9]{0,2}(?:\/[A-G](?:#|b)?)?)(?![\w\]])/g;
    return raw.replace(chordRegex, "[$1]");
  };

  const handlePasteAndFormat = async () => {
    try {
      const clipText = await navigator.clipboard.readText();
      if (clipText && clipText.trim()) {
        setFormLyrics(formatRawChordsText(clipText));
      } else {
        alert(t.alertClipboardDenied);
      }
    } catch {
      alert(t.alertClipboardDenied);
    }
  };

  const handleFormatExistingLyrics = () => {
    if (!formLyrics.trim()) return;
    setFormLyrics(formatRawChordsText(formLyrics));
  };

  const totalDurationSec = songs.reduce(
    (sum, s) => sum + (s.durationSec || 0),
    0
  );
  const totalMins = Math.floor(totalDurationSec / 60);
  const totalSecs = totalDurationSec % 60;

  const handleCopySetlistText = async () => {
    const lines = songs.map((s, idx) => {
      const mins = Math.floor((s.durationSec || 0) / 60);
      const secs = String((s.durationSec || 0) % 60).padStart(2, "0");
      return `${idx + 1}. ${s.title}${s.artist ? ` - ${s.artist}` : ""} (${
        s.bpm
      } BPM${s.key ? `, ${s.key}` : ""}) [${mins}:${secs}]`;
    });
    const header = `🎵 ${activeSetlist.name} (${songs.length} ${t.tracksCount} - ${totalMins}m ${String(totalSecs).padStart(2, "0")}s)\n`;
    const fullText = header + "\n" + lines.join("\n");
    try {
      await navigator.clipboard.writeText(fullText);
      alert(t.copiedSetlistMsg);
    } catch {
      prompt(t.copiedSetlistMsg, fullText);
    }
  };

  const handlePrintStageSetlist = () => {
    setShowStagePrint(true);
  };

  const insertTokenInLyrics = (token: string) => {
    const textarea = lyricsTextareaRef.current;
    if (!textarea) {
      setFormLyrics((prev) => `${prev}${prev ? " " : ""}${token} `);
      return;
    }
    const start = textarea.selectionStart ?? formLyrics.length;
    const end = textarea.selectionEnd ?? formLyrics.length;
    const prevScrollTop = textarea.scrollTop;

    const isSection =
      token.startsWith("[") &&
      (token.includes("Intro") ||
        token.includes("Strofa") ||
        token.includes("Ritornello") ||
        token.includes("Bridge") ||
        token.includes("Solo") ||
        token.includes("Finale") ||
        token.includes("Nota:"));
    const insertion = isSection ? `\n${token}\n` : `${token} `;
    const updated =
      formLyrics.slice(0, start) + insertion + formLyrics.slice(end);
    setFormLyrics(updated);

    requestAnimationFrame(() => {
      textarea.focus({ preventScroll: true });
      const cursorPos = start + insertion.length;
      textarea.setSelectionRange(cursorPos, cursorPos);
      textarea.scrollTop = prevScrollTop;
    });
  };
  const openNewSongEditor = () => {
    setIsPlaying(false);
    setAutoScroll(false);
    setEditingSongId(null);
    setFormTitle("");
    setFormArtist("");
    setFormBpm("120");
    setFormTimeSig("4/4");
    setFormKey("");
    setFormDurationMin("3");
    setFormDurationSec("30");
    setFormLyrics("");
    setViewMode("editor");
  };

  const openEditSongEditor = (song: SongItem) => {
    setIsPlaying(false);
    setAutoScroll(false);
    setEditingSongId(song.id);
    setFormTitle(song.title);
    setFormArtist(song.artist || "");
    setFormBpm(String(song.bpm));
    setFormTimeSig(song.timeSignature || "4/4");
    setFormKey(song.key || "");
    const mins = Math.floor((song.durationSec || 0) / 60);
    const secs = (song.durationSec || 0) % 60;
    setFormDurationMin(String(mins));
    setFormDurationSec(String(secs));
    setFormLyrics(song.lyrics || "");
    setViewMode("editor");
  };

  const handleSaveSong = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    const totalSec =
      (parseInt(formDurationMin, 10) || 0) * 60 +
      (parseInt(formDurationSec, 10) || 0);

    const songData: SongItem = {
      id: editingSongId || `song-${Date.now()}`,
      title: formTitle.trim(),
      artist: formArtist.trim(),
      bpm: Math.min(280, Math.max(30, parseInt(formBpm, 10) || 120)),
      timeSignature: formTimeSig || "4/4",
      key: formKey.trim(),
      durationSec: totalSec,
      lyrics: formLyrics,
    };

    setSetlists((prev) =>
      prev.map((sl) => {
        if (sl.id !== activeSetlist.id) return sl;
        if (editingSongId) {
          return {
            ...sl,
            songs: sl.songs.map((s) => (s.id === editingSongId ? songData : s)),
          };
        }
        return { ...sl, songs: [...sl.songs, songData] };
      })
    );

    setSelectedSongId(songData.id);
    setViewMode("list");
  };

  const moveSong = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= songs.length) return;
    setSetlists((prev) =>
      prev.map((sl) => {
        if (sl.id !== activeSetlist.id) return sl;
        const copy = [...sl.songs];
        const [removed] = copy.splice(index, 1);
        copy.splice(targetIdx, 0, removed);
        return { ...sl, songs: copy };
      })
    );
  };

  const deleteSong = (id: string) => {
    setSetlists((prev) =>
      prev.map((sl) => {
        if (sl.id !== activeSetlist.id) return sl;
        return { ...sl, songs: sl.songs.filter((s) => s.id !== id) };
      })
    );
    if (selectedSongId === id) {
      setIsPlaying(false);
      setViewMode("list");
    }
  };

  const goToNextSong = () => {
    if (songs.length === 0) return;
    const nextIdx = (activeSongIndex + 1) % songs.length;
    setSelectedSongId(songs[nextIdx].id);
    setTransposeSemitones(0);
    if (lyricsContainerRef.current) lyricsContainerRef.current.scrollTop = 0;
  };

  const goToPrevSong = () => {
    if (songs.length === 0) return;
    const prevIdx = (activeSongIndex - 1 + songs.length) % songs.length;
    setSelectedSongId(songs[prevIdx].id);
    setTransposeSemitones(0);
    if (lyricsContainerRef.current) lyricsContainerRef.current.scrollTop = 0;
  };

  const renderFormattedLyrics = (raw?: string) => {
    if (!raw || !raw.trim()) {
      return (
        <p className="text-sm text-zinc-500 italic">{t.noLyricsMsg}</p>
      );
    }
    return raw.split("\n").map((line, lineIdx) => {
      const parts = line.split(/(\[[^\]]+\])/g);
      return (
        <div key={lineIdx} className="min-h-[1.5em]">
          {parts.map((part, pIdx) => {
            if (part.startsWith("[") && part.endsWith("]")) {
              const inner = part.slice(1, -1);
              const isNote = inner.toLowerCase().startsWith("nota:");
              const isSection =
                /^(intro|strofa|ritornello|bridge|solo|finale|verse|chorus|outro)/i.test(
                  inner
                );
              const displayTag =
                !isNote && !isSection
                  ? `[${transposeSingleChord(inner, transposeSemitones)}]`
                  : part;
              return (
                <span
                  key={pIdx}
                  className={`inline-block rounded px-1.5 py-0.5 mx-0.5 font-bold ${
                    isNote
                      ? "bg-sky-400/20 text-sky-300 border border-sky-400/40"
                      : isSection
                      ? "bg-emerald-400/20 text-emerald-300 border border-emerald-400/40 uppercase tracking-wider text-xs sm:text-sm"
                      : "bg-amber-300/20 text-amber-300"
                  }`}
                >
                  {displayTag}
                </span>
              );
            }
            return <span key={pIdx}>{part}</span>;
          })}
        </div>
      );
    });
  };
  const searchHref = formTitle.trim()
    ? "https://google.com" +
      encodeURIComponent(
        [formTitle.trim(), formArtist.trim(), "testo accordi chords"]
          .filter(Boolean)
          .join(" ")
      )
    : "#";

  if (showStagePrint) {
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-white text-black p-6 sm:p-10">
        <style>{`
          @media print {
            body * {
              visibility: hidden !important;
            }
            #stage-print-sheet, #stage-print-sheet * {
              visibility: visible !important;
            }
            #stage-print-sheet {
              position: absolute !important;
              left: 0 !important;
              top: 0 !important;
              width: 100% !important;
              background: #fff !important;
              color: #000 !important;
            }
          }
        `}</style>

        <div className="no-print flex items-center justify-between gap-2 border-b-2 border-zinc-300 pb-4 mb-6">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-2 rounded-xl bg-black px-5 py-3 text-sm font-black text-white shadow cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>{t.printSetlistBtn} / PDF</span>
          </button>

          <button
            type="button"
            onClick={() => setShowStagePrint(false)}
            className="flex items-center gap-1.5 rounded-xl bg-zinc-200 px-4 py-3 text-sm font-bold text-black cursor-pointer"
          >
            <X className="h-4 w-4" />
            <span>{t.btnCancel}</span>
          </button>
        </div>

        <div id="stage-print-sheet" className="max-w-3xl mx-auto">
          <h1 className="text-2xl sm:text-3xl font-black uppercase border-b-4 border-black pb-3 mb-4">
            {activeSetlist.name} — {songs.length} {t.tracksCount} ({totalMins}m)
          </h1>

          <div className="divide-y-2 divide-black">
            {songs.map((s, idx) => (
              <div
                key={s.id}
                className="flex items-baseline justify-between gap-4 py-3"
              >
                <div className="text-2xl sm:text-3xl font-black uppercase">
                  {idx + 1}. {s.title}
                </div>
                <div className="text-base sm:text-lg font-bold font-mono shrink-0">
                  {s.key ? `[${s.key}] ` : ""}
                  {s.bpm} BPM
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (viewMode === "editor") {
    return (
      <form
        onSubmit={handleSaveSong}
        className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-3.5 sm:p-5 pb-24"
      >
        <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
          <h2 className="text-sm sm:text-base font-black uppercase tracking-wider text-emerald-400">
            {editingSongId ? t.editTrackTitle : t.addTrackTitle}
          </h2>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className="flex items-center gap-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 px-3 py-1.5 text-xs font-bold text-zinc-300"
          >
            <X className="h-3.5 w-3.5" /> {t.btnCancel}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
          <input
            type="text"
            required
            placeholder={t.phTitle}
            value={formTitle}
            onChange={(e) => setFormTitle(e.target.value)}
            className="col-span-2 sm:col-span-2 rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-xs sm:text-sm font-bold text-white"
          />
          <input
            type="text"
            placeholder={t.phArtist}
            value={formArtist}
            onChange={(e) => setFormArtist(e.target.value)}
            className="col-span-2 sm:col-span-1 rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-xs sm:text-sm text-zinc-200"
          />
          <div className="flex items-center gap-1 rounded-xl bg-zinc-950 border border-zinc-700 px-2.5">
            <span className="text-[10px] font-bold text-zinc-500">CLICK</span>
            <input
              type="number"
              min={30}
              max={280}
              value={formBpm}
              onChange={(e) => setFormBpm(e.target.value)}
              className="w-full bg-transparent py-2 font-mono text-xs sm:text-sm font-bold text-emerald-400 text-right focus:outline-none"
            />
          </div>
          <select
            value={formTimeSig}
            onChange={(e) => setFormTimeSig(e.target.value)}
            className="rounded-xl bg-zinc-950 border border-zinc-700 px-2.5 py-2 font-mono text-xs sm:text-sm text-white"
          >
            <option value="4/4">4/4</option>
            <option value="3/4">3/4</option>
            <option value="6/8">6/8</option>
            <option value="5/4">5/4</option>
            <option value="7/8">7/8</option>
          </select>
          <input
            type="text"
            placeholder={t.phKey}
            value={formKey}
            onChange={(e) => setFormKey(e.target.value)}
            className="rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-xs sm:text-sm text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-1.5">
            <span className="text-[11px] text-zinc-400">{t.lblDuration}</span>
            <input
              type="number"
              min={0}
              max={59}
              value={formDurationMin}
              onChange={(e) => setFormDurationMin(e.target.value)}
              className="w-12 rounded bg-zinc-900 px-1.5 py-1 font-mono text-xs text-white text-center"
            />
            <span className="text-xs text-zinc-500">m</span>
            <input
              type="number"
              min={0}
              max={59}
              value={formDurationSec}
              onChange={(e) => setFormDurationSec(e.target.value)}
              className="w-12 rounded bg-zinc-900 px-1.5 py-1 font-mono text-xs text-white text-center"
            />
            <span className="text-xs text-zinc-500">s</span>
          </div>

          <a
            href={searchHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              if (!formTitle.trim()) {
                e.preventDefault();
                alert(t.alertEmptyTitle);
              }
            }}
            className="flex items-center gap-1.5 rounded-xl bg-amber-300/15 hover:bg-amber-300/25 border border-amber-300/40 px-3 py-2 text-xs font-bold text-amber-200"
          >
            <Search className="h-3.5 w-3.5" />
            <span>{t.btnSearchOnline}</span>
          </a>

          <button
            type="button"
            onClick={handlePasteAndFormat}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-400/15 hover:bg-emerald-400/25 border border-emerald-400/40 px-3 py-2 text-xs font-bold text-emerald-300"
          >
            <ClipboardPaste className="h-3.5 w-3.5" />
            <span>{t.btnPasteSmart}</span>
          </button>

          <button
            type="button"
            onClick={handleFormatExistingLyrics}
            className="flex items-center gap-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 px-3 py-2 text-xs font-bold text-zinc-200"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <span>{t.btnFormatExisting}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const note = prompt(t.promptInlineNote);
              if (note && note.trim()) {
                insertTokenInLyrics(`[Nota: ${note.trim()}]`);
              }
            }}
            className="flex items-center gap-1 rounded-xl bg-sky-400/15 hover:bg-sky-400/25 border border-sky-400/40 px-3 py-2 text-xs font-bold text-sky-300"
          >
            <BookmarkPlus className="h-3.5 w-3.5" />
            <span>{t.btnAddNote}</span>
          </button>
        </div>

        <div className="space-y-1.5 rounded-xl border border-zinc-800 bg-zinc-950/80 p-2.5">
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-[10px] font-bold uppercase text-zinc-500 mr-1">
              {t.quickSectionsLbl}
            </span>
            {QUICK_SECTIONS.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => insertTokenInLyrics(sec)}
                className="rounded-md bg-emerald-400/15 hover:bg-emerald-400/30 border border-emerald-400/30 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-300"
              >
                {sec}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-zinc-800/80">
            <span className="text-[10px] font-bold uppercase text-zinc-500 mr-1">
              {t.quickChordsLbl}
            </span>
            {QUICK_CHORDS.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => insertTokenInLyrics(ch)}
                className="rounded-md bg-amber-300/15 hover:bg-amber-300/30 border border-amber-300/30 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-200"
              >
                {ch}
              </button>
            ))}
          </div>

          <textarea
            ref={lyricsTextareaRef}
            rows={12}
            placeholder={t.phLyrics}
            value={formLyrics}
            onChange={(e) => setFormLyrics(e.target.value)}
            className="w-full min-h-[260px] rounded-xl bg-zinc-900 border border-zinc-700 p-3 text-sm sm:text-base leading-relaxed text-zinc-100 font-mono focus:border-emerald-400 focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className="rounded-xl bg-zinc-800 hover:bg-zinc-700 px-4 py-2.5 text-xs font-bold text-zinc-300"
          >
            {t.btnCancel}
          </button>
          <button
            type="submit"
            className="flex items-center gap-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 px-5 py-2.5 text-xs font-black text-zinc-950 shadow transition"
          >
            <Check className="h-4 w-4" />
            <span>{t.btnSaveSong}</span>
          </button>
        </div>
      </form>
    );
  }
  if (viewMode === "live" && activeSong) {
    const transposedKey = activeSong.key
      ? transposeSingleChord(activeSong.key, transposeSemitones)
      : "";
    const fontSizeClass =
      liveFontStep === 0
        ? "text-sm sm:text-base"
        : liveFontStep === 2
        ? "text-xl sm:text-3xl"
        : "text-base sm:text-xl";

    return (
      <div className="flex flex-col rounded-2xl border border-emerald-400/40 bg-zinc-900/95 p-3.5 sm:p-5 space-y-3 min-h-[75vh] pb-24">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-emerald-400/20 px-2 py-0.5 font-mono text-xs font-black text-emerald-400">
                #{activeSongIndex + 1}/{songs.length}
              </span>
              <span className="font-mono text-xs font-bold text-zinc-400">
                {activeSong.bpm} BPM • {activeSong.timeSignature}
              </span>
              {transposedKey && (
                <span className="rounded bg-amber-300/20 px-2 py-0.5 font-mono text-xs font-bold text-amber-300">
                  {transposedKey}
                </span>
              )}
              {isWakeLocked && (
                <span className="rounded bg-sky-400/15 border border-sky-400/30 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                  ☀️ {t.wakeLockActive}
                </span>
              )}
            </div>
            <h2 className="text-xl sm:text-3xl font-black text-white truncate mt-1">
              {activeSong.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-1 rounded-xl bg-zinc-950 border border-zinc-700 px-2 py-1">
              <span className="text-[10px] font-bold text-zinc-400">
                {t.transposeLabel}
              </span>
              <button
                type="button"
                onClick={() => setTransposeSemitones((s) => Math.max(-6, s - 1))}
                className="rounded bg-zinc-800 hover:bg-zinc-700 px-1.5 py-0.5 font-mono text-xs font-black text-amber-300"
              >
                -1
              </button>
              <button
                type="button"
                onClick={() => setTransposeSemitones(0)}
                className="font-mono text-xs font-bold text-white px-1"
              >
                {transposeSemitones > 0
                  ? `+${transposeSemitones}`
                  : transposeSemitones}
              </button>
              <button
                type="button"
                onClick={() => setTransposeSemitones((s) => Math.min(6, s + 1))}
                className="rounded bg-zinc-800 hover:bg-zinc-700 px-1.5 py-0.5 font-mono text-xs font-black text-amber-300"
              >
                +1
              </button>
            </div>

            <div className="flex items-center gap-1 rounded-xl bg-zinc-950 border border-zinc-700 px-2 py-1">
              <button
                type="button"
                onClick={() =>
                  setLiveFontStep((f) => (f > 0 ? ((f - 1) as 0 | 1 | 2) : 0))
                }
                className="rounded bg-zinc-800 hover:bg-zinc-700 px-1.5 py-0.5 text-xs font-black text-zinc-200"
              >
                A-
              </button>
              <button
                type="button"
                onClick={() =>
                  setLiveFontStep((f) => (f < 2 ? ((f + 1) as 0 | 1 | 2) : 2))
                }
                className="rounded bg-zinc-800 hover:bg-zinc-700 px-1.5 py-0.5 text-xs font-black text-zinc-200"
              >
                A+
              </button>
            </div>

            <button
              type="button"
              onClick={() => setAutoScroll(!autoScroll)}
              className={`rounded-xl px-3 py-2 text-xs font-black border transition ${
                autoScroll
                  ? "bg-emerald-400 text-zinc-950 border-emerald-400"
                  : "bg-zinc-800 text-zinc-300 border-zinc-700"
              }`}
            >
              {t.scrollLabel}: {autoScroll ? "ON" : "OFF"}
            </button>

            {autoScroll && (
              <div className="flex items-center gap-1.5 rounded-xl bg-zinc-950 border border-zinc-700 px-2.5 py-1.5">
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={1}
                  value={scrollSpeed}
                  onChange={(e) => setScrollSpeed(Number(e.target.value))}
                  className="w-20 accent-emerald-400"
                />
                <span className="font-mono text-xs font-bold text-emerald-400 w-4 text-center">
                  {scrollSpeed}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={() => openEditSongEditor(activeSong)}
              className="rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 p-2 text-zinc-300"
              title={t.editBtn}
            >
              <Edit3 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setAutoScroll(false);
                setTransposeSemitones(0);
                setViewMode("list");
              }}
              className="flex items-center gap-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 px-3 py-2 text-xs font-bold text-white"
            >
              <X className="h-4 w-4" />
              <span>{t.closeLiveBtn}</span>
            </button>
          </div>
        </div>

        <div
          ref={lyricsContainerRef}
          className={`flex-1 overflow-y-auto whitespace-pre-wrap font-mono ${fontSizeClass} leading-relaxed text-zinc-100 pr-2 max-h-[60vh] space-y-1.5`}
        >
          {renderFormattedLyrics(activeSong.lyrics)}
        </div>

        <div className="pt-2 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {Array.from({ length: beatsPerMeasure }).map((_, i) => {
              const active = isPlaying && currentBeat === i + 1;
              return (
                <span
                  key={i}
                  className={`h-3.5 w-3.5 rounded-full transition-transform ${
                    active
                      ? i === 0
                        ? "bg-emerald-400 scale-125"
                        : "bg-sky-400 scale-110"
                      : "bg-zinc-700"
                  }`}
                />
              );
            })}
            <span className="ml-1 font-mono text-xs font-bold text-emerald-400">
              {activeSong.bpm} BPM
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goToPrevSong}
              title={t.prevBtn}
              className="rounded-xl bg-zinc-800 hover:bg-zinc-700 p-2.5 text-zinc-200 border border-zinc-700"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsPlaying(!isPlaying)}
              className={`flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-black shadow transition ${
                isPlaying
                  ? "bg-red-500 text-white"
                  : "bg-emerald-400 text-zinc-950"
              }`}
            >
              {isPlaying ? (
                <>
                  <Square className="h-4 w-4 fill-current" />
                  <span>{t.stopBtn}</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  <span>{t.clickBtn}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={goToNextSong}
              title={t.nextBtn}
              className="rounded-xl bg-zinc-800 hover:bg-zinc-700 p-2.5 text-zinc-200 border border-zinc-700"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() =>
                setSoundType((prev) =>
                  prev === "woodblock"
                    ? "beep"
                    : prev === "beep"
                    ? "hihat"
                    : "woodblock"
                )
              }
              title="Sound"
              className="rounded-xl bg-zinc-800 border border-zinc-700 p-2.5 text-zinc-300"
            >
              <Volume2 className="h-4 w-4 text-emerald-400" />
            </button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-3.5 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3">
        <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-[200px]">
          <select
            value={activeSetlist.id}
            onChange={(e) => {
              setIsPlaying(false);
              onChangeSetlistId(e.target.value);
              const found = setlists.find((s) => s.id === e.target.value);
              if (found?.songs[0]) setSelectedSongId(found.songs[0].id);
            }}
            className="flex-1 min-w-[140px] rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs sm:text-sm font-bold text-white"
          >
            {setlists.map((sl) => (
              <option key={sl.id} value={sl.id}>
                {sl.name} ({sl.songs.length})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              const name = prompt(t.promptNewSetlist);
              if (!name || !name.trim()) return;
              const newSl: Setlist = {
                id: `sl-${Date.now()}`,
                name: name.trim(),
                songs: [],
              };
              setSetlists((prev) => [...prev, newSl]);
              onChangeSetlistId(newSl.id);
            }}
            className="flex items-center gap-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 px-2.5 py-2 text-xs font-bold text-zinc-200 border border-zinc-700"
          >
            <Plus className="h-3.5 w-3.5 text-emerald-400" />
            <span className="hidden sm:inline">{t.newSetlist}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const name = prompt(t.promptRenameSetlist, activeSetlist.name);
              if (!name || !name.trim()) return;
              setSetlists((prev) =>
                prev.map((sl) =>
                  sl.id === activeSetlist.id
                    ? { ...sl, name: name.trim() }
                    : sl
                )
              );
            }}
            className="flex items-center gap-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 px-2.5 py-2 text-xs font-bold text-zinc-200 border border-zinc-700"
          >
            <Edit3 className="h-3.5 w-3.5 text-amber-300" />
            <span className="hidden sm:inline">{t.renameSetlist}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const name = prompt(
                t.promptCloneSetlist,
                `${activeSetlist.name} (Copy)`
              );
              if (!name || !name.trim()) return;
              const copy: Setlist = {
                id: `sl-${Date.now()}`,
                name: name.trim(),
                songs: activeSetlist.songs.map((s) => ({
                  ...s,
                  id: `song-${Date.now()}-${Math.random()}`,
                })),
              };
              setSetlists((prev) => [...prev, copy]);
              onChangeSetlistId(copy.id);
            }}
            className="flex items-center gap-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 px-2.5 py-2 text-xs font-bold text-zinc-200 border border-zinc-700"
          >
            <Copy className="h-3.5 w-3.5 text-emerald-400" />
            <span className="hidden sm:inline">{t.cloneSetlist}</span>
          </button>

          {setlists.length > 1 && (
            <button
              type="button"
              onClick={() => {
                if (
                  !confirm(`${t.confirmDeleteSetlist} "${activeSetlist.name}"?`)
                )
                  return;
                const rem = setlists.filter((s) => s.id !== activeSetlist.id);
                setSetlists(rem);
                onChangeSetlistId(rem[0].id);
              }}
              className="p-2 rounded-xl bg-zinc-800 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 border border-zinc-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] font-bold text-zinc-400">
            {songs.length} {t.tracksCount} • {t.totalTime}:{" "}
            <strong className="text-emerald-400">
              {totalMins}m {String(totalSecs).padStart(2, "0")}s
            </strong>
          </span>

          {songs.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleCopySetlistText}
                title={t.copySetlistBtn}
                className="flex items-center gap-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 px-2.5 py-2 text-xs font-bold text-zinc-200"
              >
                <Share2 className="h-3.5 w-3.5 text-sky-400" />
                <span className="hidden sm:inline">{t.copySetlistBtn}</span>
              </button>

              <button
                type="button"
                onClick={handlePrintStageSetlist}
                title={t.printSetlistBtn}
                className="flex items-center gap-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 px-2.5 py-2 text-xs font-bold text-zinc-200"
              >
                <Printer className="h-3.5 w-3.5 text-amber-300" />
                <span className="hidden sm:inline">{t.printSetlistBtn}</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={openNewSongEditor}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 px-3.5 py-2 text-xs font-black text-zinc-950 shadow transition"
          >
            <Plus className="h-4 w-4" />
            <span>{t.btnNewSong}</span>
          </button>
        </div>
      </div>
      {songs.length === 0 ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 py-12 text-center space-y-2 px-4">
          <Music className="h-7 w-7 text-zinc-500 mx-auto" />
          <p className="text-sm font-semibold text-zinc-300">
            {t.emptySetlistTitle}
          </p>
          <p className="text-xs text-zinc-500">{t.emptySetlistSub}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {songs.map((song, idx) => {
            const mins = Math.floor((song.durationSec || 0) / 60);
            const secs = (song.durationSec || 0) % 60;
            return (
              <div
                key={song.id}
                onClick={() => {
                  setSelectedSongId(song.id);
                  setAutoScroll(false);
                  setTransposeSemitones(0);
                  setViewMode("live");
                  if (lyricsContainerRef.current) {
                    lyricsContainerRef.current.scrollTop = 0;
                  }
                }}
                className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/70 hover:border-emerald-400/60 p-3 cursor-pointer transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-800 font-mono text-xs font-black text-emerald-400">
                    {idx + 1}
                  </span>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm sm:text-base font-black text-white truncate">
                        {song.title}
                      </h4>
                      {song.key && (
                        <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                          {song.key}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400">
                      {song.artist && <span>{song.artist} •</span>}
                      <span className="font-mono font-bold text-emerald-400">
                        {song.bpm} BPM ({song.timeSignature})
                      </span>
                      <span>
                        • {mins}:{String(secs).padStart(2, "0")}
                      </span>
                    </div>
                  </div>
                </div>

                <div
                  className="flex items-center gap-1 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    title={t.upBtn}
                    onClick={() => moveSong(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 text-zinc-400 hover:text-white disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title={t.downBtn}
                    onClick={() => moveSong(idx, 1)}
                    disabled={idx === songs.length - 1}
                    className="p-1.5 text-zinc-400 hover:text-white disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title={t.editBtn}
                    onClick={() => openEditSongEditor(song)}
                    className="p-1.5 text-zinc-400 hover:text-emerald-400"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title={t.deleteBtn}
                    onClick={() => deleteSong(song.id)}
                    className="p-1.5 text-zinc-400 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
