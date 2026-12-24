"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Plus,
  Trash2,
  Clock,
  ArrowUp,
  ArrowDown,
  FileText,
  Printer,
  Copy,
  Edit2,
  Check,
  Play,
  Square,
} from "lucide-react";
import { Setlist, SongItem, loadStoreData, saveStoreData } from "@/lib/storage";
import { playClickSound } from "@/lib/audioEngine";

interface SetlistManagerProps {
  activeSetlistId: string;
  onChangeSetlistId: (id: string) => void;
  onOpenSongLyrics: (songId: string, setlistId: string) => void;
}

const DEFAULT_SETLISTS: Setlist[] = [
  {
    id: "default-1",
    name: "Scaletta Live Demo",
    songs: [
      {
        id: "song-1",
        title: "Brano Apertura (Demo)",
        artist: "Band",
        bpm: 124,
        beatsPerMeasure: 4,
        musicalKey: "Em",
        instrumentNote: "Elettrica Standard / Crunch",
        durationSec: 230,
        lyricsAndNotes:
          "[INTRO - 8 battute solo batteria + basso]\n\nPrima strofa di esempio per testare la lettura sul palco\n\n# ATTENZIONE: Stop secco prima del ritornello!",
      },
    ],
  },
];
export default function SetlistManager({
  activeSetlistId,
  onChangeSetlistId,
  onOpenSongLyrics,
}: SetlistManagerProps) {
  const [setlists, setSetlists] = useState<Setlist[]>(DEFAULT_SETLISTS);
  const [loaded, setLoaded] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>("");
  const [newKey, setNewKey] = useState<string>("");
  const [newBpm, setNewBpm] = useState<string>("120");
  const [editingSongId, setEditingSongId] = useState<string | null>(null);

  const [playingSongId, setPlayingSongId] = useState<string | null>(null);
  const [currentBeat, setCurrentBeat] = useState<number>(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const nextNoteTimeRef = useRef<number>(0);
  const currentBeatRef = useRef<number>(0);
  const timerIDRef = useRef<number | null>(null);

  useEffect(() => {
    loadStoreData<Setlist[]>("setlists", DEFAULT_SETLISTS).then((data) => {
      if (data && data.length > 0) {
        setSetlists(data);
        if (!data.some((s) => s.id === activeSetlistId)) {
          onChangeSetlistId(data[0].id);
        }
      }
      setLoaded(true);
    });
  }, []);

  const persistSetlists = (updated: Setlist[]) => {
    setSetlists(updated);
    if (loaded) saveStoreData("setlists", updated);
  };

  const activeSetlist =
    setlists.find((s) => s.id === activeSetlistId) || setlists[0];
  const playingSong =
    activeSetlist?.songs.find((sg) => sg.id === playingSongId) || null;

  const scheduler = useCallback(() => {
    const ctx = audioCtxRef.current;
    if (!ctx || !playingSong) return;

    while (nextNoteTimeRef.current < ctx.currentTime + 0.1) {
      const beatNumber = currentBeatRef.current;
      const isAccent = beatNumber === 0;

      playClickSound(ctx, nextNoteTimeRef.current, isAccent, "woodblock");

      const delayMs = Math.max(0, (nextNoteTimeRef.current - ctx.currentTime) * 1000);
      setTimeout(() => {
        setCurrentBeat(beatNumber + 1);
      }, delayMs);

      const secondsPerBeat = 60.0 / (playingSong.bpm || 120);
      nextNoteTimeRef.current += secondsPerBeat;
      currentBeatRef.current = (beatNumber + 1) % (playingSong.beatsPerMeasure || 4);
    }

    timerIDRef.current = window.setTimeout(scheduler, 25);
  }, [playingSong]);

  useEffect(() => {
    if (playingSong) {
      if (!audioCtxRef.current) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
  }, [playingSong, scheduler]);

  const toggleSongClick = (songId: string) => {
    setPlayingSongId((prev) => (prev === songId ? null : songId));
  };
  const handleCreateSetlist = () => {
    const name = prompt("Nome della nuova scaletta (es. Serata Club 2 Set):");
    if (!name || !name.trim()) return;
    const newSet: Setlist = { id: `set-${Date.now()}`, name: name.trim(), songs: [] };
    const updated = [...setlists, newSet];
    persistSetlists(updated);
    onChangeSetlistId(newSet.id);
  };

  const handleCloneSetlist = () => {
    const name = prompt("Nome della scaletta clonata:", `${activeSetlist.name} (Copia)`);
    if (!name || !name.trim()) return;
    const cloned: Setlist = {
      ...JSON.parse(JSON.stringify(activeSetlist)),
      id: `set-${Date.now()}`,
      name: name.trim(),
    };
    const updated = [...setlists, cloned];
    persistSetlists(updated);
    onChangeSetlistId(cloned.id);
  };

  const handleDeleteSetlist = () => {
    if (setlists.length <= 1) return;
    if (!confirm(`Eliminare la scaletta "${activeSetlist.name}"?`)) return;
    const updated = setlists.filter((s) => s.id !== activeSetlist.id);
    persistSetlists(updated);
    onChangeSetlistId(updated[0].id);
  };

  const handleQuickAddSong = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const newSong: SongItem = {
      id: `song-${Date.now()}`,
      title: newTitle.trim(),
      artist: "",
      bpm: Number(newBpm) || 120,
      beatsPerMeasure: 4,
      musicalKey: newKey.trim() || "-",
      instrumentNote: "",
      durationSec: 210,
      lyricsAndNotes: "",
    };
    const updated = setlists.map((s) =>
      s.id === activeSetlist.id ? { ...s, songs: [...s.songs, newSong] } : s
    );
    persistSetlists(updated);
    setNewTitle("");
    setNewKey("");
  };

  const handleUpdateSong = (songId: string, patch: Partial<SongItem>) => {
    const updated = setlists.map((s) =>
      s.id === activeSetlist.id
        ? {
            ...s,
            songs: s.songs.map((sg) => (sg.id === songId ? { ...sg, ...patch } : sg)),
          }
        : s
    );
    persistSetlists(updated);
  };

  const handleDeleteSong = (songId: string) => {
    if (!confirm("Rimuovere questo brano dalla scaletta?")) return;
    if (playingSongId === songId) setPlayingSongId(null);
    const updated = setlists.map((s) =>
      s.id === activeSetlist.id
        ? { ...s, songs: s.songs.filter((sg) => sg.id !== songId) }
        : s
    );
    persistSetlists(updated);
  };

  const moveSong = (index: number, direction: -1 | 1) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= activeSetlist.songs.length) return;
    const copy = [...activeSetlist.songs];
    const [removed] = copy.splice(index, 1);
    copy.splice(newIndex, 0, removed);
    const updated = setlists.map((s) =>
      s.id === activeSetlist.id ? { ...s, songs: copy } : s
    );
    persistSetlists(updated);
  };

  const totalSeconds =
    activeSetlist?.songs.reduce((acc, s) => acc + (s.durationSec || 0), 0) || 0;
  const totalMin = Math.floor(totalSeconds / 60);
  return (
    <div className="space-y-4 pb-24">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
          <select
            value={activeSetlist?.id}
            onChange={(e) => {
              setPlayingSongId(null);
              onChangeSetlistId(e.target.value);
            }}
            className="min-w-0 flex-1 sm:max-w-xs rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs sm:text-sm font-bold text-white"
          >
            {setlists.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.songs.length})
              </option>
            ))}
          </select>

          <button
            onClick={handleCreateSetlist}
            className="flex items-center gap-1 rounded-xl bg-amber-500 hover:bg-amber-600 px-3 py-2 text-xs font-bold text-zinc-950"
          >
            <Plus className="h-3.5 w-3.5" /> Nuova
          </button>

          <button
            onClick={handleCloneSetlist}
            className="flex items-center gap-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-200 border border-zinc-700"
          >
            <Copy className="h-3.5 w-3.5 text-amber-400" /> Clona
          </button>

          {setlists.length > 1 && (
            <button
              onClick={handleDeleteSetlist}
              className="p-2 rounded-xl bg-zinc-800 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 border border-zinc-700"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <Clock className="h-4 w-4 text-amber-500" />
          <span>
            Durata stimata: <strong className="text-white">{totalMin} min</strong>
          </span>
        </div>
      </div>

      <form
        onSubmit={handleQuickAddSong}
        className="no-print flex flex-wrap items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-3"
      >
        <input
          type="text"
          placeholder="Titolo nuovo brano..."
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          className="min-w-[160px] flex-1 rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-xs sm:text-sm text-white"
        />
        <input
          type="text"
          placeholder="Key (es. Am)"
          value={newKey}
          onChange={(e) => setNewKey(e.target.value)}
          className="w-24 rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-xs sm:text-sm text-white"
        />
        <input
          type="number"
          placeholder="BPM"
          value={newBpm}
          onChange={(e) => setNewBpm(e.target.value)}
          className="w-20 rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-xs sm:text-sm text-white"
        />
        <button
          type="submit"
          className="flex items-center gap-1 rounded-xl bg-amber-500 hover:bg-amber-600 px-4 py-2 text-xs sm:text-sm font-bold text-zinc-950"
        >
          <Plus className="h-4 w-4" /> Aggiungi
        </button>
      </form>
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-2">
        <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
          <h2 className="text-base sm:text-lg font-black uppercase tracking-wide text-white">
            {activeSetlist?.name}
          </h2>
          <span className="text-xs font-mono text-zinc-400">
            {activeSetlist?.songs.length} BRANI
          </span>
        </div>

        {activeSetlist?.songs.length === 0 ? (
          <p className="py-10 text-center text-xs text-zinc-500">
            Scaletta vuota. Aggiungi il titolo di un brano qui sopra.
          </p>
        ) : (
          <div className="divide-y divide-zinc-800/80">
            {activeSetlist?.songs.map((song, idx) => {
              const hasLyrics = song.lyricsAndNotes && song.lyricsAndNotes.trim().length > 0;
              const isEditing = editingSongId === song.id;
              const isPlaying = playingSongId === song.id;

              return (
                <div
                  key={song.id}
                  className={`flex items-center justify-between gap-2 py-2.5 px-1.5 rounded-lg transition-colors ${
                    isPlaying
                      ? currentBeat === 1
                        ? "bg-emerald-500/20"
                        : "bg-zinc-800/80"
                      : "hover:bg-zinc-900/80"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span className="w-6 shrink-0 text-right font-mono text-sm sm:text-base font-black text-amber-500">
                      {idx + 1}.
                    </span>

                    <button
                      onClick={() => toggleSongClick(song.id)}
                      title={isPlaying ? "Ferma Click" : `Avvia Click ${song.bpm} BPM`}
                      className={`no-print shrink-0 flex items-center gap-1 rounded-lg px-2 py-1.5 font-mono text-[11px] font-black transition ${
                        isPlaying
                          ? "bg-red-500 text-white shadow"
                          : "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/40"
                      }`}
                    >
                      {isPlaying ? (
                        <>
                          <Square className="h-3 w-3 fill-current" />
                          <span>STOP</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3 w-3 fill-current" />
                          <span>{song.bpm}</span>
                        </>
                      )}
                    </button>

                    {isEditing ? (
                      <div className="flex flex-wrap items-center gap-1.5 flex-1">
                        <input
                          type="text"
                          value={song.title}
                          onChange={(e) => handleUpdateSong(song.id, { title: e.target.value })}
                          className="min-w-[120px] flex-1 rounded-lg bg-zinc-950 border border-zinc-700 px-2.5 py-1 text-sm font-bold text-white"
                        />
                        <input
                          type="text"
                          value={song.musicalKey}
                          onChange={(e) => handleUpdateSong(song.id, { musicalKey: e.target.value })}
                          className="w-14 rounded-lg bg-zinc-950 border border-zinc-700 px-2 py-1 text-xs text-white"
                        />
                        <input
                          type="number"
                          value={song.bpm}
                          onChange={(e) =>
                            handleUpdateSong(song.id, { bpm: Number(e.target.value) || 120 })
                          }
                          className="w-16 rounded-lg bg-zinc-950 border border-zinc-700 px-2 py-1 text-xs text-white"
                        />
                        <button
                          onClick={() => setEditingSongId(null)}
                          className="rounded-lg bg-amber-500 p-1.5 text-zinc-950"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm sm:text-base font-bold text-white">
                          {song.title}
                        </p>
                        <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                          {song.musicalKey && song.musicalKey !== "-" && (
                            <span className="font-semibold text-amber-400">
                              Key: {song.musicalKey}
                            </span>
                          )}
                          <span className="hidden print:inline">• {song.bpm} BPM</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="no-print flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => {
                        setPlayingSongId(null);
                        onOpenSongLyrics(song.id, activeSetlist.id);
                      }}
                      className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold border ${
                        hasLyrics
                          ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                          : "bg-zinc-800 text-zinc-300 border-zinc-700"
                      }`}
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>{hasLyrics ? "Testo" : "+ Testo"}</span>
                    </button>

                    <button
                      onClick={() => setEditingSongId(isEditing ? null : song.id)}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-white"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>

                    <div className="flex flex-col">
                      <button
                        onClick={() => moveSong(idx, -1)}
                        disabled={idx === 0}
                        className="p-0.5 text-zinc-500 hover:text-white disabled:opacity-20"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => moveSong(idx, 1)}
                        disabled={idx === activeSetlist.songs.length - 1}
                        className="p-0.5 text-zinc-500 hover:text-white disabled:opacity-20"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      onClick={() => handleDeleteSong(song.id)}
                      className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400"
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

      <button
        onClick={() => window.print()}
        className="no-print fixed bottom-20 right-4 md:bottom-6 md:right-6 z-40 flex items-center gap-2 rounded-full bg-amber-500 hover:bg-amber-400 active:scale-95 px-4 py-3 text-xs font-extrabold text-zinc-950 shadow-xl shadow-black/70 border border-amber-300/60"
      >
        <Printer className="h-4 w-4" />
        <span>PDF SCALETTA</span>
      </button>
    </div>
  );
}
