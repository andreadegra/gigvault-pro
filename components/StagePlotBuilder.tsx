"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Plus,
  Trash2,
  Printer,
  Copy,
  Drum,
  Guitar,
  Mic2,
  Piano,
  Speaker,
  Headphones,
  Zap,
  Music,
  LayoutGrid,
  ListOrdered,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  FileText,
} from "lucide-react";
import { loadStoreData, saveStoreData } from "@/lib/storage";

type ElementCategory = "instrument" | "wedge" | "iem" | "power";

interface PlotElement {
  id: string;
  category: ElementCategory;
  iconType: string;
  label: string;
  x: number;
  y: number;
  channelNumber?: number;
}

interface InputRow {
  id: string;
  ch: number;
  instrument: string;
  micOrDi: string;
  stand: string;
  phantom48v: boolean;
}

interface AuxRow {
  id: string;
  aux: number;
  musician: string;
  type: "Wedge" | "IEM Stereo" | "IEM Mono";
  notes: string;
}

interface StagePlotConfig {
  id: string;
  name: string;
  contact: string;
  generalNotes: string;
  elements: PlotElement[];
  inputs: InputRow[];
  auxes: AuxRow[];
}

const DEFAULT_PLOTS: StagePlotConfig[] = [
  {
    id: "plot-default-1",
    name: "Setup Palco Principale",
    contact: "",
    generalNotes: "",
    elements: [],
    inputs: [],
    auxes: [],
  },
];

const TEXTS = {
  it: {
    intro: "Disegna la pianta del palco, compila canali input/aux ed esporta il PDF per il fonico.",
    newPlotBtn: "Nuovo",
    clonePlotBtn: "Clona",
    promptNewPlot: "Nome nuova configurazione palco:",
    promptClonePlot: "Nome copia configurazione:",
    confirmDeletePlot: "Eliminare",
    headerTitle: "Intestazione Scheda Tecnica",
    lblSetupName: "Nome Configurazione",
    lblContact: "Contatto Referente Tecnico",
    phContact: "Nome e Telefono referente band",
    lblNotes: "Note Generali Palco & Corrente",
    phNotes: "Es. Richieste prese 220V Schuko, pedana batteria...",
    tabMap: "Mappa",
    tabInputs: "Input",
    tabAux: "Aux",
    mapTitle: "Pianta Palco",
    btnInstrument: "Strumento",
    btnWedge: "Spia",
    btnIem: "IEM",
    btnPower: "220V",
    defInstrument: "Strumento",
    defWedge: "Spia Monitor",
    defIem: "IEM",
    defPower: "220V",
    promptLabel: "Etichetta per",
    stageBack: "FONDO PALCO",
    stageFront: "▼ FRONTE PALCO / PUBBLICO ▼",
    emptyStage:
      "Palco vuoto. Usa i pulsanti qui sopra per posizionare strumenti, spie, IEM e prese 220V.",
    btnRemove: "Rimuovi",
    inputTitle: "Input List",
    channelsCount: "canali",
    addChannel: "Aggiungi Canale",
    emptyInputs: "Nessun canale inserito nella Input List.",
    phInstrument: "Strumento / Voce",
    phMic: "Mic / DI",
    phStand: "Asta",
    defStand: "Asta Giraffa",
    auxTitle: "Monitor & Aux Sends",
    addLine: "Aggiungi Linea",
    emptyAux: "Nessuna linea monitor / IEM configurata.",
    phMusician: "Musicista / Postazione",
    optWedge: "Spia a terra (Wedge)",
    phAuxNotes: "Richieste mix...",
    pdfBtn: "PDF FONICO",
    instDrum: "Batteria",
    instBass: "Basso",
    instGuitar: "Chitarra",
    instKeys: "Tastiere / Synth",
    instMic: "Voce / Fiati",
    instOther: "Altro Strumento",
  },
  en: {
    intro: "Design your stage layout, fill in input/aux channels and export the sound engineer PDF.",
    newPlotBtn: "New",
    clonePlotBtn: "Clone",
    promptNewPlot: "New stage setup name:",
    promptClonePlot: "Cloned setup name:",
    confirmDeletePlot: "Delete",
    headerTitle: "Tech Rider Header",
    lblSetupName: "Setup Name",
    lblContact: "Technical Contact",
    phContact: "Band contact name & phone",
    lblNotes: "General Stage & Power Notes",
    phNotes: "E.g. 220V/110V outlets required, drum riser...",
    tabMap: "Map",
    tabInputs: "Inputs",
    tabAux: "Aux",
    mapTitle: "Stage Plot",
    btnInstrument: "Instr.",
    btnWedge: "Wedge",
    btnIem: "IEM",
    btnPower: "Power",
    defInstrument: "Instrument",
    defWedge: "Stage Wedge",
    defIem: "IEM",
    defPower: "Power",
    promptLabel: "Label for",
    stageBack: "UPSTAGE / BACK",
    stageFront: "▼ DOWNSTAGE / AUDIENCE ▼",
    emptyStage:
      "Empty stage. Use the buttons above to place instruments, wedges, IEMs and power drops.",
    btnRemove: "Remove",
    inputTitle: "Input List",
    channelsCount: "channels",
    addChannel: "Add Channel",
    emptyInputs: "No channels added to the Input List yet.",
    phInstrument: "Instrument / Vocal",
    phMic: "Mic / DI",
    phStand: "Stand",
    defStand: "Boom Stand",
    auxTitle: "Monitors & Aux Sends",
    addLine: "Add Line",
    emptyAux: "No monitor / IEM lines configured yet.",
    phMusician: "Musician / Position",
    optWedge: "Floor Wedge",
    phAuxNotes: "Mix requests...",
    pdfBtn: "SOUND PDF",
    instDrum: "Drums",
    instBass: "Bass",
    instGuitar: "Guitar",
    instKeys: "Keys / Synth",
    instMic: "Vocals / Horns",
    instOther: "Other Instrument",
  },
};

export default function StagePlotBuilder({
  lang = "it",
}: {
  lang?: "it" | "en";
}) {
  const t = TEXTS[lang];

  const INSTRUMENT_OPTIONS = [
    { value: "drum", label: t.instDrum },
    { value: "bass", label: t.instBass },
    { value: "guitar", label: t.instGuitar },
    { value: "keys", label: t.instKeys },
    { value: "mic", label: t.instMic },
    { value: "other", label: t.instOther },
  ];

  const [plots, setPlots] = useState<StagePlotConfig[]>(DEFAULT_PLOTS);
  const [activePlotId, setActivePlotId] = useState<string>("plot-default-1");
  const [isLoaded, setIsLoaded] = useState(false);

  const [subTab, setSubTab] = useState<"map" | "inputs" | "aux">("map");
  const [isHeaderOpen, setIsHeaderOpen] = useState(false);
  const [selectedElId, setSelectedElId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    loadStoreData<StagePlotConfig[]>("stageplot", DEFAULT_PLOTS).then((data) => {
      if (data && data.length > 0) {
        setPlots(data);
        setActivePlotId(data[0].id);
      }
      setIsLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (isLoaded) saveStoreData("stageplot", plots);
  }, [plots, isLoaded]);

  const activePlot = plots.find((p) => p.id === activePlotId) || plots[0];

  const updateActivePlot = (updater: (plot: StagePlotConfig) => StagePlotConfig) => {
    setPlots((prev) =>
      prev.map((p) => (p.id === activePlot.id ? updater(p) : p))
    );
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingId || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const rawX = ((e.clientX - rect.left) / rect.width) * 100;
    const rawY = ((e.clientY - rect.top) / rect.height) * 100;
    const x = Math.min(94, Math.max(6, Math.round(rawX)));
    const y = Math.min(92, Math.max(8, Math.round(rawY)));

    updateActivePlot((plot) => ({
      ...plot,
      elements: plot.elements.map((el) =>
        el.id === draggingId ? { ...el, x, y } : el
      ),
    }));
  };

  const handleAddElement = (category: ElementCategory) => {
    const defaultLabels: Record<ElementCategory, string> = {
      instrument: t.defInstrument,
      wedge: t.defWedge,
      iem: t.defIem,
      power: t.defPower,
    };
    const label = prompt(
      `${t.promptLabel} ${defaultLabels[category]}:`,
      defaultLabels[category]
    );
    if (!label || !label.trim()) return;

    const existingNums = activePlot.elements
      .map((e) => e.channelNumber || 0)
      .filter((n) => n > 0);
    const nextNum = existingNums.length > 0 ? Math.max(...existingNums) + 1 : 1;

    const newEl: PlotElement = {
      id: `el-${Date.now()}`,
      category,
      iconType: category === "instrument" ? "guitar" : category,
      label: label.trim(),
      x: 50,
      y: 50,
      channelNumber: category === "power" ? undefined : nextNum,
    };

    updateActivePlot((plot) => ({
      ...plot,
      elements: [...plot.elements, newEl],
    }));
    setSelectedElId(newEl.id);
  };

  const handleDeleteElement = (id: string) => {
    updateActivePlot((plot) => ({
      ...plot,
      elements: plot.elements.filter((e) => e.id !== id),
    }));
    if (selectedElId === id) setSelectedElId(null);
  };

  const handleAddInput = () => {
    const nextCh =
      activePlot.inputs.length > 0
        ? Math.max(...activePlot.inputs.map((i) => i.ch)) + 1
        : 1;
    const newRow: InputRow = {
      id: `in-${Date.now()}`,
      ch: nextCh,
      instrument: "",
      micOrDi: "SM58 / DI",
      stand: t.defStand,
      phantom48v: false,
    };
    updateActivePlot((plot) => ({ ...plot, inputs: [...plot.inputs, newRow] }));
  };

  const handleAddAux = () => {
    const nextAux =
      activePlot.auxes.length > 0
        ? Math.max(...activePlot.auxes.map((a) => a.aux)) + 1
        : 1;
    const newRow: AuxRow = {
      id: `aux-${Date.now()}`,
      aux: nextAux,
      musician: "",
      type: "Wedge",
      notes: "",
    };
    updateActivePlot((plot) => ({ ...plot, auxes: [...plot.auxes, newRow] }));
  };

  const renderElementIcon = (el: PlotElement) => {
    if (el.category === "wedge") return <Speaker className="h-3.5 w-3.5" />;
    if (el.category === "iem") return <Headphones className="h-3.5 w-3.5" />;
    if (el.category === "power") return <Zap className="h-3.5 w-3.5" />;

    switch (el.iconType) {
      case "drum":
        return <Drum className="h-3.5 w-3.5" />;
      case "bass":
      case "guitar":
        return <Guitar className="h-3.5 w-3.5" />;
      case "keys":
        return <Piano className="h-3.5 w-3.5" />;
      case "mic":
        return <Mic2 className="h-3.5 w-3.5" />;
      default:
        return <Music className="h-3.5 w-3.5" />;
    }
  };

  const getBadgeStyle = (category: ElementCategory) => {
    switch (category) {
      case "instrument":
        return "border-amber-300/70 bg-amber-300/15 text-amber-200 shadow-amber-300/10";
      case "wedge":
        return "border-sky-400/70 bg-sky-500/15 text-sky-300";
      case "iem":
        return "border-violet-400/70 bg-violet-500/15 text-violet-300";
      case "power":
        return "border-emerald-400/70 bg-emerald-500/15 text-emerald-300";
    }
  };
  const selectedEl =
    activePlot.elements.find((e) => e.id === selectedElId) || null;

  return (
    <div className="space-y-2.5 pb-24">
      {/* Breve Descrizione Sezione */}
      <p className="no-print text-xs text-zinc-400 px-1">{t.intro}</p>

      {/* Barra Configurazioni su UNA SOLA RIGA */}
      <div className="no-print flex items-center gap-1.5 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-2">
        <select
          value={activePlot.id}
          onChange={(e) => {
            setSelectedElId(null);
            setActivePlotId(e.target.value);
          }}
          className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-2.5 py-2 text-xs sm:text-sm font-bold text-white"
        >
          {plots.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <button
          onClick={() => {
            const name = prompt(t.promptNewPlot);
            if (!name || !name.trim()) return;
            const newPlot: StagePlotConfig = {
              id: `plot-${Date.now()}`,
              name: name.trim(),
              contact: "",
              generalNotes: "",
              elements: [],
              inputs: [],
              auxes: [],
            };
            setPlots((prev) => [...prev, newPlot]);
            setActivePlotId(newPlot.id);
          }}
          title={t.newPlotBtn}
          className="shrink-0 flex items-center gap-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 px-2.5 py-2 text-xs font-bold text-zinc-200 border border-zinc-700"
        >
          <Plus className="h-3.5 w-3.5 text-emerald-400" />
          <span className="hidden sm:inline">{t.newPlotBtn}</span>
        </button>

        <button
          onClick={() => {
            const name = prompt(
              t.promptClonePlot,
              `${activePlot.name} (Copy)`
            );
            if (!name || !name.trim()) return;
            const copy: StagePlotConfig = {
              ...activePlot,
              id: `plot-${Date.now()}`,
              name: name.trim(),
            };
            setPlots((prev) => [...prev, copy]);
            setActivePlotId(copy.id);
          }}
          title={t.clonePlotBtn}
          className="shrink-0 flex items-center gap-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 px-2.5 py-2 text-xs font-bold text-zinc-200 border border-zinc-700"
        >
          <Copy className="h-3.5 w-3.5 text-emerald-400" />
          <span className="hidden sm:inline">{t.clonePlotBtn}</span>
        </button>

        {plots.length > 1 && (
          <button
            onClick={() => {
              if (!confirm(`${t.confirmDeletePlot} "${activePlot.name}"?`))
                return;
              const rem = plots.filter((p) => p.id !== activePlot.id);
              setPlots(rem);
              setActivePlotId(rem[0].id);
            }}
            title={t.confirmDeletePlot}
            className="shrink-0 p-2 rounded-xl bg-zinc-800 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 border border-zinc-700"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Menu a Tendina: Intestazione Scheda Tecnica */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 overflow-hidden">
        <button
          type="button"
          onClick={() => setIsHeaderOpen(!isHeaderOpen)}
          className="no-print w-full flex items-center justify-between px-3.5 py-2.5 text-left hover:bg-zinc-800/40 transition"
        >
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="h-4 w-4 shrink-0 text-emerald-400" />
            <span className="text-xs font-black text-white truncate">
              {t.headerTitle}
            </span>
            {activePlot.contact && (
              <span className="hidden sm:inline text-[11px] text-zinc-400 truncate">
                • {activePlot.contact}
              </span>
            )}
          </div>
          {isHeaderOpen ? (
            <ChevronUp className="h-4 w-4 shrink-0 text-zinc-400" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0 text-zinc-400" />
          )}
        </button>

        <div
          className={`${
            isHeaderOpen ? "block" : "hidden print:block"
          } border-t border-zinc-800/80 p-3.5 space-y-2.5`}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                {t.lblSetupName}
              </label>
              <input
                type="text"
                value={activePlot.name}
                onChange={(e) =>
                  updateActivePlot((p) => ({ ...p, name: e.target.value }))
                }
                className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-1.5 text-xs sm:text-sm font-bold text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                {t.lblContact}
              </label>
              <input
                type="text"
                placeholder={t.phContact}
                value={activePlot.contact}
                onChange={(e) =>
                  updateActivePlot((p) => ({ ...p, contact: e.target.value }))
                }
                className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-1.5 text-xs sm:text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
              {t.lblNotes}
            </label>
            <input
              type="text"
              placeholder={t.phNotes}
              value={activePlot.generalNotes}
              onChange={(e) =>
                updateActivePlot((p) => ({ ...p, generalNotes: e.target.value }))
              }
              className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-1.5 text-xs sm:text-sm text-white"
            />
          </div>
        </div>
      </div>

      {/* Selettore Schede: Mappa / Input / Aux */}
      <div className="no-print grid grid-cols-3 gap-1.5">
        <button
          onClick={() => setSubTab("map")}
          className={`flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-black transition ${
            subTab === "map"
              ? "bg-emerald-400 text-zinc-950 shadow"
              : "bg-zinc-900 text-zinc-400 border border-zinc-800 hover:text-white"
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          <span>
            {t.tabMap} ({activePlot.elements.length})
          </span>
        </button>

        <button
          onClick={() => setSubTab("inputs")}
          className={`flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-black transition ${
            subTab === "inputs"
              ? "bg-emerald-400 text-zinc-950 shadow"
              : "bg-zinc-900 text-zinc-400 border border-zinc-800 hover:text-white"
          }`}
        >
          <ListOrdered className="h-3.5 w-3.5" />
          <span>
            {t.tabInputs} ({activePlot.inputs.length})
          </span>
        </button>

        <button
          onClick={() => setSubTab("aux")}
          className={`flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-black transition ${
            subTab === "aux"
              ? "bg-emerald-400 text-zinc-950 shadow"
              : "bg-zinc-900 text-zinc-400 border border-zinc-800 hover:text-white"
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>
            {t.tabAux} ({activePlot.auxes.length})
          </span>
        </button>
      </div>
      {subTab === "map" && (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-3.5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <h3 className="text-xs sm:text-sm font-black text-white flex items-center gap-1.5">
              <LayoutGrid className="h-4 w-4 text-emerald-400" />
              <span>
                {t.mapTitle} ({activePlot.elements.length})
              </span>
            </h3>

            {/* 4 Pulsanti su UNA SOLA RIGA anche su mobile */}
            <div className="no-print grid grid-cols-4 gap-1 w-full sm:w-auto">
              <button
                onClick={() => handleAddElement("instrument")}
                className="flex items-center justify-center gap-1 rounded-full bg-amber-300/20 hover:bg-amber-300/30 border border-amber-300/50 px-2 py-1.5 text-[10px] sm:text-[11px] font-black text-amber-200 transition truncate"
              >
                <Plus className="h-3 w-3 shrink-0" />
                <span className="truncate">{t.btnInstrument}</span>
              </button>
              <button
                onClick={() => handleAddElement("wedge")}
                className="flex items-center justify-center gap-1 rounded-full bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 px-2 py-1.5 text-[10px] sm:text-[11px] font-bold text-sky-300 transition truncate"
              >
                <Speaker className="h-3 w-3 shrink-0" />
                <span className="truncate">+ {t.btnWedge}</span>
              </button>
              <button
                onClick={() => handleAddElement("iem")}
                className="flex items-center justify-center gap-1 rounded-full bg-violet-500/15 hover:bg-violet-500/25 border border-violet-400/40 px-2 py-1.5 text-[10px] sm:text-[11px] font-bold text-violet-300 transition truncate"
              >
                <Headphones className="h-3 w-3 shrink-0" />
                <span className="truncate">+ {t.btnIem}</span>
              </button>
              <button
                onClick={() => handleAddElement("power")}
                className="flex items-center justify-center gap-1 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 px-2 py-1.5 text-[10px] sm:text-[11px] font-bold text-emerald-300 transition truncate"
              >
                <Zap className="h-3 w-3 shrink-0" />
                <span className="truncate">{t.btnPower}</span>
              </button>
            </div>
          </div>

          <div
            ref={stageRef}
            onPointerMove={handlePointerMove}
            onPointerUp={() => setDraggingId(null)}
            onPointerLeave={() => setDraggingId(null)}
            style={{
              backgroundImage:
                "radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px)",
              backgroundSize: "20px 20px",
            }}
            className="relative h-[340px] sm:h-[420px] w-full rounded-2xl border border-zinc-800 bg-zinc-950 overflow-hidden select-none touch-none"
          >
            <span className="absolute top-2 left-3 text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-600">
              {t.stageBack}
            </span>
            <span className="absolute bottom-2 inset-x-0 text-center text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-500">
              {t.stageFront}
            </span>

            {activePlot.elements.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center text-xs text-zinc-500 px-6 text-center">
                {t.emptyStage}
              </div>
            )}

            {activePlot.elements.map((el) => {
              const isSelected = selectedElId === el.id;
              return (
                <div
                  key={el.id}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelectedElId(el.id);
                    setDraggingId(el.id);
                  }}
                  style={{ left: `${el.x}%`, top: `${el.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing flex items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-xs font-black shadow-lg backdrop-blur-sm transition-transform ${getBadgeStyle(
                    el.category
                  )} ${isSelected ? "ring-2 ring-white scale-105 z-20" : "z-10"}`}
                >
                  {renderElementIcon(el)}
                  {el.channelNumber !== undefined && (
                    <span className="font-mono">{el.channelNumber}</span>
                  )}
                  <span className="max-w-[95px] truncate hidden sm:inline">
                    {el.label}
                  </span>
                </div>
              );
            })}
          </div>

          {selectedEl && (
            <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-700 bg-zinc-950 p-2.5">
              <div className="flex flex-wrap items-center gap-2 flex-1">
                <input
                  type="text"
                  value={selectedEl.label}
                  onChange={(e) =>
                    updateActivePlot((plot) => ({
                      ...plot,
                      elements: plot.elements.map((el) =>
                        el.id === selectedEl.id
                          ? { ...el, label: e.target.value }
                          : el
                      ),
                    }))
                  }
                  className="rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-xs font-bold text-white"
                />

                {selectedEl.category === "instrument" && (
                  <select
                    value={selectedEl.iconType}
                    onChange={(e) =>
                      updateActivePlot((plot) => ({
                        ...plot,
                        elements: plot.elements.map((el) =>
                          el.id === selectedEl.id
                            ? { ...el, iconType: e.target.value }
                            : el
                        ),
                      }))
                    }
                    className="rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-200"
                  >
                    {INSTRUMENT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                )}

                {selectedEl.category !== "power" && (
                  <input
                    type="number"
                    min={1}
                    max={64}
                    value={selectedEl.channelNumber || 1}
                    onChange={(e) =>
                      updateActivePlot((plot) => ({
                        ...plot,
                        elements: plot.elements.map((el) =>
                          el.id === selectedEl.id
                            ? { ...el, channelNumber: Number(e.target.value) }
                            : el
                        ),
                      }))
                    }
                    className="w-16 rounded-lg bg-zinc-900 border border-zinc-700 px-2 py-1.5 font-mono text-xs text-white"
                  />
                )}
              </div>

              <button
                onClick={() => handleDeleteElement(selectedEl.id)}
                className="flex items-center gap-1 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 px-2.5 py-1.5 text-xs font-bold text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" /> {t.btnRemove}
              </button>
            </div>
          )}

          {activePlot.elements.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              {activePlot.elements.map((el) => (
                <button
                  key={el.id}
                  type="button"
                  onClick={() => setSelectedElId(el.id)}
                  className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left text-xs transition ${
                    selectedElId === el.id
                      ? "border-emerald-400 bg-zinc-800"
                      : "border-zinc-800 bg-zinc-950/70 hover:border-zinc-700"
                  }`}
                >
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-black ${getBadgeStyle(
                      el.category
                    )}`}
                  >
                    {renderElementIcon(el)}
                    {el.channelNumber !== undefined && el.channelNumber}
                  </span>
                  <span className="truncate font-semibold text-zinc-200">
                    {el.label}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {subTab === "inputs" && (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-white">
              {t.inputTitle} ({activePlot.inputs.length} {t.channelsCount})
            </h3>
            <button
              onClick={handleAddInput}
              className="flex items-center gap-1 rounded-xl bg-emerald-400 hover:bg-emerald-300 px-3 py-1.5 text-xs font-black text-zinc-950"
            >
              <Plus className="h-3.5 w-3.5" /> {t.addChannel}
            </button>
          </div>

          {activePlot.inputs.length === 0 ? (
            <p className="py-8 text-center text-xs text-zinc-500">
              {t.emptyInputs}
            </p>
          ) : (
            <div className="space-y-2">
              {activePlot.inputs.map((row) => (
                <div
                  key={row.id}
                  className="grid grid-cols-12 gap-2 items-center rounded-xl border border-zinc-800 bg-zinc-950 p-2.5"
                >
                  <input
                    type="number"
                    value={row.ch}
                    onChange={(e) =>
                      updateActivePlot((p) => ({
                        ...p,
                        inputs: p.inputs.map((r) =>
                          r.id === row.id
                            ? { ...r, ch: Number(e.target.value) }
                            : r
                        ),
                      }))
                    }
                    className="col-span-2 sm:col-span-1 rounded-lg bg-zinc-900 border border-zinc-700 px-2 py-1.5 font-mono text-xs font-bold text-emerald-400 text-center"
                  />
                  <input
                    type="text"
                    placeholder={t.phInstrument}
                    value={row.instrument}
                    onChange={(e) =>
                      updateActivePlot((p) => ({
                        ...p,
                        inputs: p.inputs.map((r) =>
                          r.id === row.id
                            ? { ...r, instrument: e.target.value }
                            : r
                        ),
                      }))
                    }
                    className="col-span-10 sm:col-span-4 rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-xs font-bold text-white"
                  />
                  <input
                    type="text"
                    placeholder={t.phMic}
                    value={row.micOrDi}
                    onChange={(e) =>
                      updateActivePlot((p) => ({
                        ...p,
                        inputs: p.inputs.map((r) =>
                          r.id === row.id
                            ? { ...r, micOrDi: e.target.value }
                            : r
                        ),
                      }))
                    }
                    className="col-span-5 sm:col-span-3 rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-200"
                  />
                  <input
                    type="text"
                    placeholder={t.phStand}
                    value={row.stand}
                    onChange={(e) =>
                      updateActivePlot((p) => ({
                        ...p,
                        inputs: p.inputs.map((r) =>
                          r.id === row.id ? { ...r, stand: e.target.value } : r
                        ),
                      }))
                    }
                    className="col-span-4 sm:col-span-2 rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-200"
                  />
                  <div className="col-span-3 sm:col-span-2 flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateActivePlot((p) => ({
                          ...p,
                          inputs: p.inputs.map((r) =>
                            r.id === row.id
                              ? { ...r, phantom48v: !r.phantom48v }
                              : r
                          ),
                        }))
                      }
                      className={`rounded-lg px-2 py-1 font-mono text-[10px] font-black border ${
                        row.phantom48v
                          ? "bg-emerald-400 text-zinc-950 border-emerald-400"
                          : "bg-zinc-900 text-zinc-500 border-zinc-700"
                      }`}
                    >
                      48V
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateActivePlot((p) => ({
                          ...p,
                          inputs: p.inputs.filter((r) => r.id !== row.id),
                        }))
                      }
                      className="p-1.5 text-zinc-500 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {subTab === "aux" && (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-white">
              {t.auxTitle} ({activePlot.auxes.length})
            </h3>
            <button
              onClick={handleAddAux}
              className="flex items-center gap-1 rounded-xl bg-emerald-400 hover:bg-emerald-300 px-3 py-1.5 text-xs font-black text-zinc-950"
            >
              <Plus className="h-3.5 w-3.5" /> {t.addLine}
            </button>
          </div>

          {activePlot.auxes.length === 0 ? (
            <p className="py-8 text-center text-xs text-zinc-500">
              {t.emptyAux}
            </p>
          ) : (
            <div className="space-y-2">
              {activePlot.auxes.map((row) => (
                <div
                  key={row.id}
                  className="grid grid-cols-12 gap-2 items-center rounded-xl border border-zinc-800 bg-zinc-950 p-2.5"
                >
                  <input
                    type="number"
                    value={row.aux}
                    onChange={(e) =>
                      updateActivePlot((p) => ({
                        ...p,
                        auxes: p.auxes.map((r) =>
                          r.id === row.id
                            ? { ...r, aux: Number(e.target.value) }
                            : r
                        ),
                      }))
                    }
                    className="col-span-2 sm:col-span-1 rounded-lg bg-zinc-900 border border-zinc-700 px-2 py-1.5 font-mono text-xs font-bold text-emerald-400 text-center"
                  />
                  <input
                    type="text"
                    placeholder={t.phMusician}
                    value={row.musician}
                    onChange={(e) =>
                      updateActivePlot((p) => ({
                        ...p,
                        auxes: p.auxes.map((r) =>
                          r.id === row.id
                            ? { ...r, musician: e.target.value }
                            : r
                        ),
                      }))
                    }
                    className="col-span-10 sm:col-span-4 rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-xs font-bold text-white"
                  />
                  <select
                    value={row.type}
                    onChange={(e) =>
                      updateActivePlot((p) => ({
                        ...p,
                        auxes: p.auxes.map((r) =>
                          r.id === row.id
                            ? {
                                ...r,
                                type: e.target.value as AuxRow["type"],
                              }
                            : r
                        ),
                      }))
                    }
                    className="col-span-5 sm:col-span-3 rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-200"
                  >
                    <option value="Wedge">{t.optWedge}</option>
                    <option value="IEM Stereo">IEM Stereo</option>
                    <option value="IEM Mono">IEM Mono</option>
                  </select>
                  <input
                    type="text"
                    placeholder={t.phAuxNotes}
                    value={row.notes}
                    onChange={(e) =>
                      updateActivePlot((p) => ({
                        ...p,
                        auxes: p.auxes.map((r) =>
                          r.id === row.id ? { ...r, notes: e.target.value } : r
                        ),
                      }))
                    }
                    className="col-span-5 sm:col-span-3 rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-200"
                  />
                  <div className="col-span-2 sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        updateActivePlot((p) => ({
                          ...p,
                          auxes: p.auxes.filter((r) => r.id !== row.id),
                        }))
                      }
                      className="p-1.5 text-zinc-500 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Bottone PDF FONICO in giallo tenue */}
      <button
        onClick={() => window.print()}
        className="no-print fixed bottom-20 right-4 md:bottom-6 md:right-6 z-40 flex items-center gap-2 rounded-full bg-amber-200 hover:bg-amber-100 active:scale-95 px-4 py-3 text-xs font-extrabold text-zinc-950 shadow-xl shadow-black/70 border border-amber-300/80"
      >
        <Printer className="h-4 w-4" />
        <span>{t.pdfBtn}</span>
      </button>
    </div>
  );
}
