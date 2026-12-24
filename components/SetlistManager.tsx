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
  Maximize2,
  Minimize2,
  Edit3,
  Check,
  X,
  Copy,
  Music,
  Volume2,
  BookmarkPlus,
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
    name: "Scaletta Live Principale",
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

const TEXTS = {
  it: {
    intro:
      "Tocca un brano in scaletta per aprire subito testo, accordi e metronomo. Usa la Modalità Palco a schermo intero.",
    newSetlist: "Nuova",
    cloneSetlist: "Clona",
    promptNewSetlist: "Nome nuova scaletta:",
    promptCloneSetlist: "Nome della copia:",
    confirmDeleteSetlist: "Eliminare la scaletta",
    tracksCount: "brani",
    totalTime: "Totale",
    btnStageMode: "Modalità Palco",
    btnExitStage: "Esci dal Palco",
    editTrackTitle: "Modifica Brano & Spartito",
    addTrackTitle: "Aggiungi Brano alla Scaletta",
    phTitle: "Titolo brano *",
    phArtist: "Artista / Autore",
    phKey: "Tonalità (es. Am)",
    lblDuration: "Durata:",
    quickSectionsLbl: "Sezioni:",
    quickChordsLbl: "Accordi:",
    btnAddNote: "+ Nota inline",
    promptInlineNote: "Inserisci nota da mostrare sul testo (es. Stop batteria):",
    phLyrics:
      "Scrivi o incolla qui testo, accordi tra parentesi quadre [Am] [G] e sezioni [Ritornello]...",
    btnCancel: "Annulla",
    btnSaveChanges: "Salva Modifiche",
    btnAddToSetlist: "Aggiungi alla Scaletta",
    emptySetlistTitle: "Questa scaletta è ancora vuota",
    emptySetlistSub:
      "Usa il modulo qui sopra per inserire il primo brano con BPM, durata, accordi e testo.",
    upBtn: "Sposta su",
    downBtn: "Sposta giù",
    editBtn: "Modifica",
    deleteBtn: "Elimina",
    closeSheetBtn: "Chiudi Testo",
    liveDeckLabel: "SPARTITO LIVE",
    stopBtn: "STOP",
    clickBtn: "CLICK",
    prevBtn: "Prec",
    nextBtn: "Succ",
    scrollLabel: "Scroll",
    noLyricsMsg:
      "Nessun testo inserito per questo brano. Premi 'Modifica' per scrivere testo, accordi e sezioni.",
  },
  en: {
    intro:
      "Tap any song in the setlist to open lyrics, chords and metronome right away. Use Stage Mode for full-screen view.",
    newSetlist: "New",
    cloneSetlist: "Clone",
    promptNewSetlist: "New setlist name:",
    promptCloneSetlist: "Cloned setlist name:",
    confirmDeleteSetlist: "Delete setlist",
    tracksCount: "songs",
    totalTime: "Total",
    btnStageMode: "Stage Mode",
    btnExitStage: "Exit Stage",
    editTrackTitle: "Edit Song & Lead Sheet",
    addTrackTitle: "Add Song to Setlist",
    phTitle: "Song title *",
    phArtist: "Artist / Composer",
    phKey: "Key (e.g. Am)",
    lblDuration: "Duration:",
    quickSectionsLbl: "Sections:",
    quickChordsLbl: "Chords:",
    btnAddNote: "+ Inline Note",
    promptInlineNote: "Enter inline note to display on sheet (e.g. Drum stop):",
    phLyrics:
      "Type or paste lyrics, chords in brackets [Am] [G] and sections [Chorus]...",
    btnCancel: "Cancel",
    btnSaveChanges: "Save Changes",
    btnAddToSetlist: "Add to Setlist",
    emptySetlistTitle: "This setlist is still empty",
    emptySetlistSub:
      "Use the form above to add your first song with BPM, duration, chords and lyrics.",
    upBtn: "Move up",
    downBtn: "Move down",
    editBtn: "Edit",
    deleteBtn: "Delete",
    closeSheetBtn: "Close Sheet",
    liveDeckLabel: "LIVE SHEET",
    stopBtn: "STOP",
    clickBtn: "CLICK",
    prevBtn: "Prev",
    nextBtn: "Next",
    scrollLabel: "Scroll",
    noLyricsMsg:
      "No lyrics added for this song yet. Tap 'Edit' to add lyrics, chords and sections.",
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

  const [selectedSongId, setSelectedSongId] = useState<string>("");
  const [isSheetOpen, setIsSheetOpen] = useState<boolean>(false);
  const [isStageMode, setIsStageMode] = useState<boolean>(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(0);
  const [soundType, setSoundType] = useState<ClickSoundType>("woodblock");

  const [autoScroll, setAutoScroll] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState(2);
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
    loadStoreData<Setlist[]>("setlists", DEFAULT_SETLISTS).then((saved) => {
      if (saved && saved.length > 0) {
        setSetlists(saved);
        const found =
          saved.find((s) => s.id === activeSetlistId) || saved[0];
        if (found) {
          onChangeSetlistId(found.id);
          if (found.songs.length > 0) {
            setSelectedSongId(found.songs[0].id);
          }
        }
      }
      setIsLoaded(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isLoaded) saveStoreData("setlists", setlists);
  }, [setlists, isLoaded]);

  const activeSetlist =
    setlists.find((s) => s.id === activeSetlistId) || setlists[0];
  const songs = activeSetlist?.songs || [];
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
    // Calibrato lento: a velocità 1 avanza di 1px ogni ~140ms (dolcissimo), a 10 ogni ~14ms
    const stepMs = Math.max(14, Math.round(150 - scrollSpeed * 13.5));
    const interval = window.setInterval(() => {
      if (lyricsContainerRef.current) {
        lyricsContainerRef.current.scrollTop += 1;
      }
    }, stepMs);
    return () => clearInterval(interval);
  }, [autoScroll, scrollSpeed]);

  const insertTokenInLyrics = (token: string) => {
    const textarea = lyricsTextareaRef.current;
    if (!textarea) {
      setFormLyrics((prev) => `${prev}${prev ? " " : ""}${token} `);
      return;
    }
    const start = textarea.selectionStart ?? formLyrics.length;
    const end = textarea.selectionEnd ?? formLyrics.length;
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

    setTimeout(() => {
      textarea.focus();
      const cursorPos = start + insertion.length;
      textarea.setSelectionRange(cursorPos, cursorPos);
    }, 10);
  };

  const resetForm = () => {
    setEditingSongId(null);
    setFormTitle("");
    setFormArtist("");
    setFormBpm("120");
    setFormTimeSig("4/4");
    setFormKey("");
    setFormDurationMin("3");
    setFormDurationSec("30");
    setFormLyrics("");
  };

  const handleEditSong = (song: SongItem) => {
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
    window.scrollTo({ top: 0, behavior: "smooth" });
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
    if (songData.lyrics?.trim()) {
      setIsSheetOpen(true);
    }
    resetForm();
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
      setIsSheetOpen(false);
    }
  };

  const goToNextSong = () => {
    if (songs.length === 0) return;
    const nextIdx = (activeSongIndex + 1) % songs.length;
    setSelectedSongId(songs[nextIdx].id);
    setIsSheetOpen(true);
    if (lyricsContainerRef.current) lyricsContainerRef.current.scrollTop = 0;
  };

  const goToPrevSong = () => {
    if (songs.length === 0) return;
    const prevIdx = (activeSongIndex - 1 + songs.length) % songs.length;
    setSelectedSongId(songs[prevIdx].id);
    setIsSheetOpen(true);
    if (lyricsContainerRef.current) lyricsContainerRef.current.scrollTop = 0;
  };

  const renderFormattedLyrics = (raw?: string) => {
    if (!raw || !raw.trim()) {
      return (
        <p className="text-xs sm:text-sm text-zinc-500 italic">
          {t.noLyricsMsg}
        </p>
      );
    }
    return raw.split("\n").map((line, lineIdx) => {
      const parts = line.split(/(\[[^\]]+\])/g);
      return (
        <div key={lineIdx} className="min-h-[1.4em]">
          {parts.map((part, pIdx) => {
            if (part.startsWith("[") && part.endsWith("]")) {
              const inner = part.slice(1, -1);
              const isNote = inner.toLowerCase().startsWith("nota:");
              const isSection =
                /^(intro|strofa|ritornello|bridge|solo|finale|verse|chorus|outro)/i.test(
                  inner
                );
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
                  {part}
                </span>
              );
            }
            return <span key={pIdx}>{part}</span>;
          })}
        </div>
      );
    });
  };

  const totalDurationSec = songs.reduce(
    (sum, s) => sum + (s.durationSec || 0),
    0
  );
  const totalMins = Math.floor(totalDurationSec / 60);
  const totalSecs = totalDurationSec % 60;
  return (
    <div
      className={
        isStageMode
          ? "fixed inset-0 z-50 flex flex-col bg-zinc-950 p-3 sm:p-6 overflow-y-auto"
          : "space-y-3.5 pb-44"
      }
    >
      {!isStageMode && (
        <>
          <p className="text-xs text-zinc-400 px-1">{t.intro}</p>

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
                      !confirm(
                        `${t.confirmDeleteSetlist} "${activeSetlist.name}"?`
                      )
                    )
                      return;
                    const rem = setlists.filter(
                      (s) => s.id !== activeSetlist.id
                    );
                    setSetlists(rem);
                    onChangeSetlistId(rem[0].id);
                  }}
                  className="p-2 rounded-xl bg-zinc-800 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 border border-zinc-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] font-bold text-zinc-400">
                {songs.length} {t.tracksCount} • {t.totalTime}:{" "}
                <strong className="text-emerald-400">
                  {totalMins}m {String(totalSecs).padStart(2, "0")}s
                </strong>
              </span>

              <button
                type="button"
                onClick={() => {
                  setIsSheetOpen(true);
                  setIsStageMode(true);
                }}
                className="flex items-center gap-1 rounded-xl bg-amber-200 hover:bg-amber-100 px-3 py-1.5 text-xs font-black text-zinc-950 shadow"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span>{t.btnStageMode}</span>
              </button>
            </div>
          </div>
          <form
            onSubmit={handleSaveSong}
            className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-3.5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-emerald-400">
                {editingSongId ? t.editTrackTitle : t.addTrackTitle}
              </h3>
              {editingSongId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-zinc-400 hover:text-white flex items-center gap-1"
                >
                  <X className="h-3.5 w-3.5" /> {t.btnCancel}
                </button>
              )}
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
                <span className="text-[10px] font-bold text-zinc-500">BPM</span>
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
                <span className="text-[11px] text-zinc-400">
                  {t.lblDuration}
                </span>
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
                rows={10}
                placeholder={t.phLyrics}
                value={formLyrics}
                onChange={(e) => setFormLyrics(e.target.value)}
                className="w-full min-h-[220px] rounded-xl bg-zinc-900 border border-zinc-700 p-3 text-sm sm:text-base leading-relaxed text-zinc-100 font-mono focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 px-4 py-2 text-xs font-black text-zinc-950 shadow transition"
              >
                {editingSongId ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>{t.btnSaveChanges}</span>
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    <span>{t.btnAddToSetlist}</span>
                  </>
                )}
              </button>
            </div>
          </form>
          {songs.length === 0 ? (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 py-10 text-center space-y-2 px-4">
              <Music className="h-6 w-6 text-zinc-500 mx-auto" />
              <p className="text-sm font-semibold text-zinc-300">
                {t.emptySetlistTitle}
              </p>
              <p className="text-xs text-zinc-500">{t.emptySetlistSub}</p>
            </div>
          ) : (
            <div className="space-y-2">
              {songs.map((song, idx) => {
                const isSelected = activeSong?.id === song.id;
                const mins = Math.floor((song.durationSec || 0) / 60);
                const secs = (song.durationSec || 0) % 60;
                return (
                  <div
                    key={song.id}
                    onClick={() => {
                      setSelectedSongId(song.id);
                      setIsSheetOpen(true);
                      if (lyricsContainerRef.current) {
                        lyricsContainerRef.current.scrollTop = 0;
                      }
                    }}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-3 cursor-pointer transition ${
                      isSelected
                        ? "border-emerald-400 bg-emerald-950/20"
                        : "border-zinc-800 bg-zinc-900/60 hover:border-zinc-700"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-black ${
                          isSelected
                            ? "bg-emerald-400 text-zinc-950"
                            : "bg-zinc-800 text-zinc-400"
                        }`}
                      >
                        {idx + 1}
                      </span>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-black text-white truncate">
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
                        onClick={() => handleEditSong(song)}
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
        </>
      )}
      {(isStageMode || isSheetOpen) && activeSong && (
        <div className="flex-1 flex flex-col rounded-2xl border border-emerald-400/40 bg-zinc-900/90 p-4 space-y-3 min-h-[320px]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-2.5">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">
                {t.liveDeckLabel} • #{activeSongIndex + 1}/{songs.length}
              </span>
              <h3 className="text-lg sm:text-2xl font-black text-white">
                {activeSong.title}{" "}
                {activeSong.key && (
                  <span className="text-amber-300 font-mono text-base">
                    [{activeSong.key}]
                  </span>
                )}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAutoScroll(!autoScroll)}
                className={`rounded-xl px-3 py-1.5 text-xs font-black border transition ${
                  autoScroll
                    ? "bg-emerald-400 text-zinc-950 border-emerald-400"
                    : "bg-zinc-800 text-zinc-300 border-zinc-700"
                }`}
              >
                {t.scrollLabel}: {autoScroll ? "ON" : "OFF"}
              </button>

              {autoScroll && (
                <div className="flex items-center gap-1.5 rounded-xl bg-zinc-950 border border-zinc-700 px-2.5 py-1">
                  <input
                    type="range"
                    min={1}
                    max={10}
                    step={1}
                    value={scrollSpeed}
                    onChange={(e) => setScrollSpeed(Number(e.target.value))}
                    className="w-24 accent-emerald-400"
                  />
                  <span className="font-mono text-xs font-bold text-emerald-400 w-4 text-center">
                    {scrollSpeed}
                  </span>
                </div>
              )}

              {isStageMode ? (
                <button
                  type="button"
                  onClick={() => {
                    setIsStageMode(false);
                    setAutoScroll(false);
                  }}
                  className="flex items-center gap-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 px-3 py-1.5 text-xs font-bold text-white"
                >
                  <Minimize2 className="h-3.5 w-3.5" />
                  <span>{t.btnExitStage}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setIsSheetOpen(false);
                    setAutoScroll(false);
                  }}
                  className="flex items-center gap-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 px-3 py-1.5 text-xs font-bold text-zinc-300"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>{t.closeSheetBtn}</span>
                </button>
              )}
            </div>
          </div>

          <div
            ref={lyricsContainerRef}
            className="flex-1 overflow-y-auto whitespace-pre-wrap font-mono text-sm sm:text-lg leading-relaxed text-zinc-100 pr-2 max-h-[60vh] space-y-1"
          >
            {renderFormattedLyrics(activeSong.lyrics)}
          </div>
        </div>
      )}
      {activeSong && (
        <div
          className={
            isStageMode
              ? "mt-3 rounded-2xl border border-emerald-400/40 bg-zinc-900 p-3 flex flex-wrap items-center justify-between gap-2"
              : "fixed bottom-14 md:bottom-4 inset-x-3 md:inset-x-auto md:right-6 md:w-[520px] z-30 rounded-2xl border border-emerald-400/40 bg-zinc-900/95 backdrop-blur-md p-2.5 shadow-2xl flex items-center justify-between gap-2"
          }
        >
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex items-center gap-1">
              {Array.from({ length: beatsPerMeasure }).map((_, i) => {
                const active = isPlaying && currentBeat === i + 1;
                return (
                  <span
                    key={i}
                    className={`h-2.5 w-2.5 rounded-full ${
                      active
                        ? i === 0
                          ? "bg-emerald-400 scale-125"
                          : "bg-sky-400"
                        : "bg-zinc-700"
                    }`}
                  />
                );
              })}
            </div>

            <div className="min-w-0">
              <p className="text-xs font-black text-white truncate">
                {activeSong.title}
              </p>
              <p className="font-mono text-[10px] text-emerald-400 font-bold">
                {activeSong.bpm} BPM • {activeSong.timeSignature}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={goToPrevSong}
              title={t.prevBtn}
              className="rounded-xl bg-zinc-800 hover:bg-zinc-700 p-2 text-zinc-200 border border-zinc-700"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsPlaying(!isPlaying)}
              className={`flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-black shadow transition ${
                isPlaying
                  ? "bg-red-500 text-white"
                  : "bg-emerald-400 text-zinc-950"
              }`}
            >
              {isPlaying ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span>{t.stopBtn}</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>{t.clickBtn}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={goToNextSong}
              title={t.nextBtn}
              className="rounded-xl bg-zinc-800 hover:bg-zinc-700 p-2 text-zinc-200 border border-zinc-700"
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
              className="hidden sm:flex items-center gap-1 rounded-xl bg-zinc-800 border border-zinc-700 px-2 py-2 text-[10px] font-bold text-zinc-300"
            >
              <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
