"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Plus,
  Trash2,
  Play,
  Square,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Music,
  Clock,
  Guitar,
  ZoomIn,
  ZoomOut,
  Eye,
  Volume2,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { Setlist, SongItem, loadStoreData, saveStoreData } from "@/lib/storage";
import { playClickSound, ClickSoundType } from "@/lib/audioEngine";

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
          "[INTRO - 8 battute solo batteria + basso]\n\nPrima strofa di esempio per testare la lettura sul palco\nPuoi scrivere qualsiasi testo qui dentro\n\n# ATTENZIONE: Stop secco prima del ritornello!\n\n[RITORNELLO - Entra tutta la band]\nQui va il ritornello con caratteri ben leggibili anche al buio\n\n[SOLO CHITARRA - 16 battute]\n# Cambio patch: Delay + Boost",
      },
    ],
  },
];

export default function SetlistManager() {
  const [setlists, setSetlists] = useState<Setlist[]>(DEFAULT_SETLISTS);
  const [activeSetlistId, setActiveSetlistId] = useState<string>("default-1");
  const [selectedSongId, setSelectedSongId] = useState<string | null>("song-1");
  const [mode, setMode] = useState<"live" | "edit">("live");
  const [fontSize, setFontSize] = useState<number>(20);
  const [loaded, setLoaded] = useState<boolean>(false);

  const [clickPlaying, setClickPlaying] = useState<boolean>(false);
  const [currentBeat, setCurrentBeat] = useState<number>(0);
  const [soundType, setSoundType] = useState<ClickSoundType>("woodblock");
  const [visualFlash, setVisualFlash] = useState<boolean>(true);
  const [muteAudio, setMuteAudio] = useState<boolean>(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const nextNoteTimeRef = useRef<number>(0);
  const currentBeatRef = useRef<number>(0);
  const timerIDRef = useRef<number | null>(null);
  useEffect(() => {
    loadStoreData<Setlist[]>("setlists", DEFAULT_SETLISTS).then((data) => {
      if (data && data.length > 0) {
        setSetlists(data);
        setActiveSetlistId(data[0].id);
        if (data[0].songs.length > 0) {
          setSelectedSongId(data[0].songs[0].id);
        }
      }
      setLoaded(true);
    });
  }, []);

  const persistSetlists = (updated: Setlist[]) => {
    setSetlists(updated);
    if (loaded) saveStoreData("setlists", updated);
  };

  const activeSetlist = setlists.find((s) => s.id === activeSetlistId) || setlists[0];
  const activeSongIndex =
    activeSetlist?.songs.findIndex((sg) => sg.id === selectedSongId) ?? -1;
  const activeSong = activeSongIndex >= 0 ? activeSetlist.songs[activeSongIndex] : null;

  useEffect(() => {
    setClickPlaying(false);
    setCurrentBeat(0);
  }, [selectedSongId]);

  const scheduler = useCallback(() => {
    const ctx = audioCtxRef.current;
    if (!ctx || !activeSong) return;

    while (nextNoteTimeRef.current < ctx.currentTime + 0.1) {
      const beatNumber = currentBeatRef.current;
      const isAccent = beatNumber === 0;

      if (!muteAudio) {
        playClickSound(ctx, nextNoteTimeRef.current, isAccent, soundType);
      }

      const delayMs = Math.max(0, (nextNoteTimeRef.current - ctx.currentTime) * 1000);
      setTimeout(() => {
        setCurrentBeat(beatNumber + 1);
      }, delayMs);

      const secondsPerBeat = 60.0 / (activeSong.bpm || 120);
      nextNoteTimeRef.current += secondsPerBeat;
      currentBeatRef.current = (beatNumber + 1) % (activeSong.beatsPerMeasure || 4);
    }

    timerIDRef.current = window.setTimeout(scheduler, 25);
  }, [activeSong, soundType, muteAudio]);

  useEffect(() => {
    if (clickPlaying && activeSong) {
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
  }, [clickPlaying, activeSong, scheduler]);

  const handleCreateSetlist = () => {
    const name = prompt("Nome della nuova scaletta (es. Serata Club 2 Set):");
    if (!name || !name.trim()) return;
    const newSet: Setlist = { id: `set-${Date.now()}`, name: name.trim(), songs: [] };
    const updated = [...setlists, newSet];
    persistSetlists(updated);
    setActiveSetlistId(newSet.id);
    setSelectedSongId(null);
  };

  const handleDeleteSetlist = () => {
    if (setlists.length <= 1) return;
    if (!confirm(`Eliminare la scaletta "${activeSetlist.name}"?`)) return;
    const updated = setlists.filter((s) => s.id !== activeSetlist.id);
    persistSetlists(updated);
    setActiveSetlistId(updated[0].id);
    setSelectedSongId(updated[0].songs[0]?.id || null);
  };
  const handleAddSong = () => {
    const newSong: SongItem = {
      id: `song-${Date.now()}`,
      title: "Nuovo Brano",
      artist: "Artista",
      bpm: 120,
      beatsPerMeasure: 4,
      musicalKey: "C",
      instrumentNote: "Standard",
      durationSec: 210,
      lyricsAndNotes:
        "[INTRO]\nScrivi qui il testo del brano...\n# Usa # o [parentesi] per evidenziare le note sul palco!",
    };
    const updated = setlists.map((s) =>
      s.id === activeSetlist.id ? { ...s, songs: [...s.songs, newSong] } : s
    );
    persistSetlists(updated);
    setSelectedSongId(newSong.id);
    setMode("edit");
  };

  const handleUpdateSong = (patch: Partial<SongItem>) => {
    if (!activeSong) return;
    const updated = setlists.map((s) =>
      s.id === activeSetlist.id
        ? {
            ...s,
            songs: s.songs.map((sg) => (sg.id === activeSong.id ? { ...sg, ...patch } : sg)),
          }
        : s
    );
    persistSetlists(updated);
  };

  const handleDeleteSong = (songId: string) => {
    if (!confirm("Eliminare questo brano dalla scaletta?")) return;
    const remaining = activeSetlist.songs.filter((sg) => sg.id !== songId);
    const updated = setlists.map((s) =>
      s.id === activeSetlist.id ? { ...s, songs: remaining } : s
    );
    persistSetlists(updated);
    if (selectedSongId === songId) {
      setSelectedSongId(remaining[0]?.id || null);
    }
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
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3.5">
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={activeSetlist?.id}
            onChange={(e) => {
              const id = e.target.value;
              setActiveSetlistId(id);
              const found = setlists.find((s) => s.id === id);
              setSelectedSongId(found?.songs[0]?.id || null);
            }}
            className="rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-sm font-bold text-white focus:border-amber-500 focus:outline-none"
          >
            {setlists.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.songs.length} brani)
              </option>
            ))}
          </select>

          <button
            onClick={handleCreateSetlist}
            className="flex items-center gap-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-200 border border-zinc-700"
          >
            <Plus className="h-4 w-4 text-amber-500" /> Nuova Scaletta
          </button>

          {setlists.length > 1 && (
            <button
              onClick={handleDeleteSetlist}
              title="Elimina scaletta"
              className="p-2 rounded-xl bg-zinc-800 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 border border-zinc-700"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-4 text-xs text-zinc-400">
          <span className="flex items-center gap-1.5 font-medium">
            <Clock className="h-4 w-4 text-amber-500" />
            Durata totale: <strong className="text-white">{totalMin} min</strong>
          </span>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-3 flex flex-col">
          <div className="flex items-center justify-between mb-3 px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Ordine Brani
            </span>
            <button
              onClick={handleAddSong}
              className="flex items-center gap-1 rounded-lg bg-amber-500 hover:bg-amber-600 px-2.5 py-1.5 text-xs font-bold text-zinc-950"
            >
              <Plus className="h-3.5 w-3.5" /> Aggiungi Brano
            </button>
          </div>

          <div className="space-y-1.5 max-h-[65vh] overflow-y-auto pr-1">
            {activeSetlist?.songs.length === 0 && (
              <p className="text-xs text-zinc-500 text-center py-8">
                Nessun brano in scaletta. Clicca &quot;Aggiungi Brano&quot;.
              </p>
            )}
            {activeSetlist?.songs.map((song, idx) => {
              const isSelected = song.id === selectedSongId;
              return (
                <div
                  key={song.id}
                  onClick={() => setSelectedSongId(song.id)}
                  className={`group flex items-center justify-between rounded-xl p-2.5 cursor-pointer border transition-all ${
                    isSelected
                      ? "bg-amber-500/15 border-amber-500 text-white"
                      : "bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700"
                  }`}
                >
                  <div className="min-w-0 flex-1 pr-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-amber-500">
                        {idx + 1}.
                      </span>
                      <p className="truncate text-sm font-bold">{song.title}</p>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-zinc-400">
                      <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-zinc-200">
                        {song.bpm} BPM
                      </span>
                      <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-semibold text-amber-400">
                        Key: {song.musicalKey || "-"}
                      </span>
                      {song.instrumentNote && (
                        <span className="truncate text-zinc-400">• {song.instrumentNote}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-0.5" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => moveSong(idx, -1)}
                      disabled={idx === 0}
                      className="p-1 text-zinc-500 hover:text-white disabled:opacity-20"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => moveSong(idx, 1)}
                      disabled={idx === activeSetlist.songs.length - 1}
                      className="p-1 text-zinc-500 hover:text-white disabled:opacity-20"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-8">
          {!activeSong ? (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-12 text-center text-zinc-500 text-sm">
              Seleziona o crea un brano dalla scaletta per aprirlo sul leggio.
            </div>
          ) : (
            <div
              className={`rounded-2xl border p-4 md:p-6 transition-colors duration-75 ${
                clickPlaying && visualFlash && currentBeat === 1
                  ? "border-amber-400 bg-amber-500/10"
                  : "border-zinc-800 bg-zinc-900/70"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-zinc-800">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      if (activeSongIndex > 0) {
                        setSelectedSongId(activeSetlist.songs[activeSongIndex - 1].id);
                      }
                    }}
                    disabled={activeSongIndex <= 0}
                    className="flex items-center gap-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 px-3 py-2 text-xs font-bold text-white"
                  >
                    <ChevronLeft className="h-4 w-4" /> Prec
                  </button>
                  <button
                    onClick={() => {
                      if (activeSongIndex < activeSetlist.songs.length - 1) {
                        setSelectedSongId(activeSetlist.songs[activeSongIndex + 1].id);
                      }
                    }}
                    disabled={activeSongIndex >= activeSetlist.songs.length - 1}
                    className="flex items-center gap-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 px-3 py-2 text-xs font-bold text-white"
                  >
                    Succ <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {mode === "live" && (
                    <>
                      <button
                        onClick={() => setFontSize((f) => Math.max(14, f - 2))}
                        className="p-2 rounded-xl bg-zinc-800 text-zinc-300 hover:text-white"
                      >
                        <ZoomOut className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setFontSize((f) => Math.min(36, f + 2))}
                        className="p-2 rounded-xl bg-zinc-800 text-zinc-300 hover:text-white"
                      >
                        <ZoomIn className="h-4 w-4" />
                      </button>
                    </>
                  )}

                  <button
                    onClick={() => setMode(mode === "live" ? "edit" : "live")}
                    className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold border ${
                      mode === "edit"
                        ? "bg-emerald-500 text-zinc-950 border-emerald-500"
                        : "bg-zinc-800 text-amber-400 border-zinc-700 hover:bg-zinc-700"
                    }`}
                  >
                    {mode === "live" ? (
                      <>
                        <Edit3 className="h-3.5 w-3.5" /> Modifica Brano
                      </>
                    ) : (
                      <>
                        <Music className="h-3.5 w-3.5" /> Torna al Palco
                      </>
                    )}
                  </button>
                </div>
              </div>
              <div className="my-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-zinc-950 border border-zinc-800 p-3">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setClickPlaying(!clickPlaying)}
                    className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-black ${
                      clickPlaying
                        ? "bg-red-500 text-white"
                        : "bg-emerald-500 text-zinc-950"
                    }`}
                  >
                    {clickPlaying ? (
                      <>
                        <Square className="h-3.5 w-3.5 fill-current" /> STOP CLICK
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5 fill-current" /> CLICK {activeSong.bpm} BPM
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-1.5">
                    {Array.from({ length: activeSong.beatsPerMeasure || 4 }).map((_, i) => {
                      const active = clickPlaying && currentBeat === i + 1;
                      return (
                        <span
                          key={i}
                          className={`h-3.5 w-3.5 rounded-full transition-transform ${
                            active
                              ? i === 0
                                ? "bg-amber-500 scale-125"
                                : "bg-emerald-400 scale-110"
                              : "bg-zinc-800"
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {(["woodblock", "beep", "cowbell", "hihat"] as ClickSoundType[]).map((s) => (
                    <button
                      key={s}
                      onClick={() => setSoundType(s)}
                      className={`px-2 py-1 rounded text-[11px] font-semibold capitalize ${
                        soundType === s
                          ? "bg-amber-500 text-zinc-950"
                          : "bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                  <button
                    onClick={() => setVisualFlash(!visualFlash)}
                    className={`p-1.5 rounded ${
                      visualFlash ? "text-amber-400" : "text-zinc-600"
                    }`}
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setMuteAudio(!muteAudio)}
                    className={`p-1.5 rounded ${
                      !muteAudio ? "text-emerald-400" : "text-red-400"
                    }`}
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {mode === "live" ? (
                <div>
                  <div className="mb-4">
                    <h2 className="text-2xl md:text-3xl font-black text-white">
                      {activeSong.title}
                    </h2>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-lg bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 font-bold text-amber-400">
                        Tonalità: {activeSong.musicalKey || "N/D"}
                      </span>
                      <span className="rounded-lg bg-zinc-800 px-2.5 py-1 font-mono font-bold text-zinc-200">
                        {activeSong.bpm} BPM ({activeSong.beatsPerMeasure}/4)
                      </span>
                      {activeSong.instrumentNote && (
                        <span className="flex items-center gap-1 rounded-lg bg-sky-500/15 border border-sky-500/30 px-2.5 py-1 font-semibold text-sky-300">
                          <Guitar className="h-3.5 w-3.5" /> {activeSong.instrumentNote}
                        </span>
                      )}
                    </div>
                  </div>

                  <div
                    style={{ fontSize: `${fontSize}px`, lineHeight: 1.55 }}
                    className="rounded-xl bg-zinc-950 border border-zinc-800/90 p-4 md:p-6 font-sans whitespace-pre-wrap select-none"
                  >
                    {activeSong.lyricsAndNotes.split("\n").map((line, i) => {
                      const trimmed = line.trim();
                      const isNote = trimmed.startsWith("[") || trimmed.startsWith("#");
                      if (isNote) {
                        return (
                          <div
                            key={i}
                            className="my-1.5 inline-block rounded-md bg-amber-500/20 border-l-4 border-amber-500 px-2.5 py-0.5 font-mono text-[0.82em] font-bold text-amber-300"
                          >
                            {line}
                          </div>
                        );
                      }
                      return (
                        <div key={i} className="text-zinc-100 min-h-[1.2em]">
                          {line}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">Titolo Brano</label>
                      <input
                        type="text"
                        value={activeSong.title}
                        onChange={(e) => handleUpdateSong({ title: e.target.value })}
                        className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">Artista / Autore</label>
                      <input
                        type="text"
                        value={activeSong.artist}
                        onChange={(e) => handleUpdateSong({ artist: e.target.value })}
                        className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">BPM</label>
                      <input
                        type="number"
                        value={activeSong.bpm}
                        onChange={(e) =>
                          handleUpdateSong({ bpm: Number(e.target.value) || 120 })
                        }
                        className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">Misura</label>
                      <select
                        value={activeSong.beatsPerMeasure}
                        onChange={(e) =>
                          handleUpdateSong({ beatsPerMeasure: Number(e.target.value) })
                        }
                        className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
                      >
                        {[3, 4, 5, 6, 7].map((b) => (
                          <option key={b} value={b}>
                            {b}/4
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">Tonalità</label>
                      <input
                        type="text"
                        value={activeSong.musicalKey}
                        onChange={(e) => handleUpdateSong({ musicalKey: e.target.value })}
                        className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">Durata (sec)</label>
                      <input
                        type="number"
                        value={activeSong.durationSec}
                        onChange={(e) =>
                          handleUpdateSong({ durationSec: Number(e.target.value) || 0 })
                        }
                        className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">
                      Cambio Chitarra / Patch / Note Strumento
                    </label>
                    <input
                      type="text"
                      value={activeSong.instrumentNote}
                      onChange={(e) => handleUpdateSong({ instrumentNote: e.target.value })}
                      className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">
                      Testo & Note Palco (# o [parentesi] per evidenziare)
                    </label>
                    <textarea
                      rows={8}
                      value={activeSong.lyricsAndNotes}
                      onChange={(e) => handleUpdateSong({ lyricsAndNotes: e.target.value })}
                      className="w-full rounded-xl bg-zinc-950 border border-zinc-700 p-3 font-mono text-sm text-zinc-100"
                    />
                  </div>

                  <button
                    onClick={() => handleDeleteSong(activeSong.id)}
                    className="flex items-center gap-1.5 rounded-xl bg-red-500/15 border border-red-500/30 px-3 py-2 text-xs font-bold text-red-400 hover:bg-red-500/25"
                  >
                    <Trash2 className="h-4 w-4" /> Elimina questo brano
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
