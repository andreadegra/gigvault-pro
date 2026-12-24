"use client";

import React, { useState, useEffect } from "react";
import {
  Music,
  MapPin,
  Calculator,
  Package,
  Home,
  Wrench,
  Download,
  Upload,
  Trash2,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import SetlistManager from "@/components/SetlistManager";
import StagePlotBuilder from "@/components/StagePlotBuilder";
import GigSplitCalculator from "@/components/GigSplitCalculator";
import GearVault from "@/components/GearVault";
import StageTools from "@/components/StageTools";
import {
  exportFullBackup,
  importFullBackup,
  resetAllAppData,
  loadStoreData,
  saveStoreData,
} from "@/lib/storage";

type TabType = "home" | "setlist" | "utility" | "stageplot" | "split" | "gear";

export default function GigVaultApp() {
  const [activeTab, setActiveTab] = useState<TabType>("home");
  const [activeSetlistId, setActiveSetlistId] = useState<string>("default-1");

  useEffect(() => {
    loadStoreData<TabType>("activeTab", "home").then((savedTab) => {
      if (savedTab) setActiveTab(savedTab);
    });
  }, []);

  const handleSelectTab = (tab: TabType) => {
    setActiveTab(tab);
    saveStoreData("activeTab", tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await importFullBackup(file);
      alert("Backup caricato con successo! Ricarico l'app...");
      window.location.reload();
    } catch (err) {
      alert("Errore durante l'importazione del file.");
      console.error(err);
    }
  };

  const handleReset = async () => {
    const check = prompt(
      "ATTENZIONE: Stai per eliminare TUTTI i dati salvati.\nScrivi CANCELLA per confermare:"
    );
    if (check !== "CANCELLA") return;
    await resetAllAppData();
    window.location.reload();
  };

  const navItems: { id: TabType; label: string; icon: React.ReactNode }[] = [
    { id: "home", label: "Home", icon: <Home className="h-4 w-4" /> },
    { id: "setlist", label: "Setlist", icon: <Music className="h-4 w-4" /> },
    { id: "utility", label: "Utility", icon: <Wrench className="h-4 w-4" /> },
    { id: "stageplot", label: "Palco", icon: <MapPin className="h-4 w-4" /> },
    { id: "split", label: "Split", icon: <Calculator className="h-4 w-4" /> },
    { id: "gear", label: "Gear", icon: <Package className="h-4 w-4" /> },
  ];

  const featureCards: {
    tab: TabType;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
  }[] = [
    {
      tab: "setlist",
      title: "Setlist & Testi Live",
      subtitle: "Scalette, click BPM e auto-scroll",
      icon: <Music className="h-4 w-4 text-emerald-400" />,
    },
    {
      tab: "utility",
      title: "Metronomo & Tuner",
      subtitle: "Click preciso, Tap e accordatore",
      icon: <Wrench className="h-4 w-4 text-emerald-400" />,
    },
    {
      tab: "stageplot",
      title: "Stage Plot & Input List",
      subtitle: "Pianta palco, canali e PDF fonico",
      icon: <MapPin className="h-4 w-4 text-emerald-400" />,
    },
    {
      tab: "split",
      title: "Pro GigSplit",
      subtitle: "Divisione cachet, spese e cassa",
      icon: <Calculator className="h-4 w-4 text-emerald-400" />,
    },
    {
      tab: "gear",
      title: "Gear Vault",
      subtitle: "Inventario, seriali e report furto",
      icon: <Package className="h-4 w-4 text-emerald-400" />,
    },
  ];
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      {/* Header superiore compatto */}
      <header className="no-print sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-3 py-2.5">
          <button
            onClick={() => handleSelectTab("home")}
            className="flex items-center gap-2 text-left"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-400 text-zinc-950 font-black shadow">
              <Music className="h-4 w-4" />
            </div>
            <span className="text-base font-black tracking-tight text-white">
              GigVault <span className="text-emerald-400">PRO</span>
            </span>
          </button>

          {/* Menu Desktop */}
          <nav className="hidden md:flex items-center gap-1 rounded-xl bg-zinc-900 p-1 border border-zinc-800">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleSelectTab(item.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  activeTab === item.id
                    ? "bg-emerald-400 text-zinc-950 shadow"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          {/* Azioni Backup & Reset */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={exportFullBackup}
              title="Esporta Backup"
              className="flex items-center gap-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 px-2.5 py-1.5 text-[11px] font-bold text-emerald-300"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Invia</span>
            </button>

            <label
              title="Importa Backup"
              className="flex items-center gap-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 px-2.5 py-1.5 text-[11px] font-bold text-zinc-200 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Importa</span>
              <input
                type="file"
                accept=".json"
                onChange={handleImport}
                className="hidden"
              />
            </label>

            <button
              onClick={handleReset}
              title="Reset Completo"
              className="rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 p-1.5 text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Contenuto Principale */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-3 md:px-6 md:py-6">
        {activeTab === "home" && (
          <div className="space-y-3 pb-20">
            {/* Hero Compatto per Mobile */}
            <div className="rounded-2xl border border-emerald-400/25 bg-gradient-to-br from-emerald-950/35 via-zinc-900 to-zinc-950 p-4 md:p-6 space-y-2.5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/10 border border-emerald-400/30 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-emerald-300">
                <Sparkles className="h-3 w-3" /> Suite Live All-in-One • 100% Offline
              </div>

              <h1 className="text-xl sm:text-3xl font-black tracking-tight text-white leading-snug">
                Tutto ciò che serve alla tua band,{" "}
                <span className="text-emerald-400">pronto sul palco.</span>
              </h1>

              <p className="text-xs text-zinc-400 leading-relaxed max-w-2xl">
                Scalette con click e testi a scorrimento, scheda tecnica per il
                fonico, accordatore, divisione cachet e inventario strumenti.
              </p>

              <div className="grid grid-cols-2 gap-2 pt-1 max-w-md">
                <button
                  onClick={() => handleSelectTab("setlist")}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 px-3 py-2.5 text-xs font-black text-zinc-950 shadow transition"
                >
                  <span>Scaletta Live</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => handleSelectTab("stageplot")}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 px-3 py-2.5 text-xs font-bold text-white transition"
                >
                  <span>Mappa Palco</span>
                </button>
              </div>
            </div>

            {/* Griglia Rapida Moduli subito visibile */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {featureCards.map((card) => (
                <button
                  key={card.tab}
                  onClick={() => handleSelectTab(card.tab)}
                  className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/60 hover:border-emerald-400/40 hover:bg-zinc-900 p-3 text-left transition active:scale-[0.99]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10 border border-emerald-400/20">
                      {card.icon}
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm font-black text-white truncate">
                        {card.title}
                      </h2>
                      <p className="text-[11px] text-zinc-400 truncate">
                        {card.subtitle}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-zinc-500" />
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTab === "setlist" && (
          <SetlistManager
            activeSetlistId={activeSetlistId}
            onChangeSetlistId={setActiveSetlistId}
          />
        )}
        {activeTab === "utility" && <StageTools />}
        {activeTab === "stageplot" && <StagePlotBuilder />}
        {activeTab === "split" && <GigSplitCalculator />}
        {activeTab === "gear" && <GearVault />}
      </main>

      {/* Barra Navigazione Mobile Inferiore */}
      <nav className="no-print md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-zinc-800 bg-zinc-950/95 backdrop-blur-md">
        <div className="grid grid-cols-6 py-1.5">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold transition ${
                  isActive ? "text-emerald-400" : "text-zinc-400"
                }`}
              >
                <div
                  className={`rounded-lg p-1 ${
                    isActive ? "bg-emerald-400/15" : ""
                  }`}
                >
                  {item.icon}
                </div>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
