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
  Globe,
} from "lucide-react";
import SetlistManager from "@/components/SetlistManager";
import StagePlotBuilder from "@/components/StagePlotBuilder";
import GigSplitCalculator from "@/components/GigSplitCalculator";
import GearVault from "@/components/GearVault";
import StageTools from "@/components/StageTools";
import { loadStoreData, saveStoreData } from "@/lib/storage";

type TabType = "home" | "setlist" | "utility" | "stageplot" | "split" | "gear";
type LangType = "it" | "en";

const TRANSLATIONS = {
  it: {
    navHome: "Home",
    navSetlist: "Setlist",
    navUtility: "Utility",
    navPalco: "Palco",
    navSplit: "Split",
    navGear: "Gear",
    btnExport: "Invia",
    btnImport: "Importa",
    badgeOffline: "Suite Live All-in-One • 100% Offline",
    heroTitle1: "Tutto ciò che serve alla tua band,",
    heroTitleHighlight: "pronto sul palco.",
    heroDesc:
      "Scalette con click e testi a scorrimento, scheda tecnica per il fonico, accordatore, divisione cachet e inventario strumenti.",
    ctaSetlist: "Scaletta Live",
    ctaStage: "Mappa Palco",
    cardSetlistTitle: "Setlist & Testi Live",
    cardSetlistSub: "Scalette, click BPM e auto-scroll",
    cardUtilityTitle: "Metronomo & Tuner",
    cardUtilitySub: "Click preciso, Tap e accordatore",
    cardStageTitle: "Stage Plot & Input List",
    cardStageSub: "Pianta palco, canali e PDF fonico",
    cardSplitTitle: "Pro GigSplit",
    cardSplitSub: "Divisione cachet, spese e cassa",
    cardGearTitle: "Gear Vault",
    cardGearSub: "Inventario, seriali e report furto",
    alertImportOk: "Backup caricato con successo! Ricarico l'app...",
    alertImportErr: "Errore durante l'importazione del file.",
    promptReset:
      "ATTENZIONE: Stai per eliminare TUTTI i dati salvati.\nScrivi CANCELLA per confermare:",
    resetKeyword: "CANCELLA",
  },
  en: {
    navHome: "Home",
    navSetlist: "Setlist",
    navUtility: "Utility",
    navPalco: "Stage",
    navSplit: "Split",
    navGear: "Gear",
    btnExport: "Export",
    btnImport: "Import",
    badgeOffline: "All-in-One Live Suite • 100% Offline",
    heroTitle1: "Everything your band needs,",
    heroTitleHighlight: "stage-ready.",
    heroDesc:
      "Setlists with built-in click and auto-scroll lyrics, sound engineer stage plots, tuner, gig payout splitter, and gear inventory.",
    ctaSetlist: "Live Setlist",
    ctaStage: "Stage Plot",
    cardSetlistTitle: "Setlists & Live Lyrics",
    cardSetlistSub: "Setlists, BPM click & auto-scroll",
    cardUtilityTitle: "Metronome & Tuner",
    cardUtilitySub: "Precision click, Tap & tuner",
    cardStageTitle: "Stage Plot & Input List",
    cardStageSub: "Stage layout, channels & sound PDF",
    cardSplitTitle: "Pro GigSplit",
    cardSplitSub: "Fee split, expenses & band fund",
    cardGearTitle: "Gear Vault",
    cardGearSub: "Inventory, serials & theft report",
    alertImportOk: "Backup loaded successfully! Reloading app...",
    alertImportErr: "Error importing the backup file.",
    promptReset:
      "WARNING: You are about to delete ALL saved data.\nType DELETE to confirm:",
    resetKeyword: "DELETE",
  },
};

export default function GigVaultApp() {
  const [activeTab, setActiveTab] = useState<TabType>("home");
  const [activeSetlistId, setActiveSetlistId] = useState<string>("default-1");
  const [lang, setLang] = useState<LangType>("it");

  useEffect(() => {
    loadStoreData<TabType>("activeTab", "home").then((savedTab) => {
      if (savedTab) setActiveTab(savedTab);
    });
    loadStoreData<LangType>("lang", "it").then((savedLang) => {
      if (savedLang === "it" || savedLang === "en") setLang(savedLang);
    });
  }, []);

  const t = TRANSLATIONS[lang];

  const toggleLang = () => {
    const nextLang: LangType = lang === "it" ? "en" : "it";
    setLang(nextLang);
    saveStoreData("lang", nextLang);
  };

  const handleSelectTab = (tab: TabType) => {
    setActiveTab(tab);
    saveStoreData("activeTab", tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const exportFullBackup = async () => {
    const keys = ["setlists", "stageplot", "gigsplit", "gear", "activeTab"];
    const payload: Record<string, unknown> = {
      app: "GigVault PRO",
      exportedAt: new Date().toISOString(),
      data: {},
    };
    for (const k of keys) {
      (payload.data as Record<string, unknown>)[k] = await loadStoreData(k, null);
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `GigVault-Backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const dataObj = parsed?.data ?? parsed;
      if (!dataObj || typeof dataObj !== "object") throw new Error("Invalid file");
      for (const [k, v] of Object.entries(dataObj)) {
        if (v !== null && v !== undefined) {
          await saveStoreData(k, v);
        }
      }
      alert(t.alertImportOk);
      window.location.reload();
    } catch (err) {
      alert(t.alertImportErr);
      console.error(err);
    }
  };

  const handleReset = async () => {
    const check = prompt(t.promptReset);
    if (check !== t.resetKeyword) return;
    try {
      localStorage.clear();
      if ("indexedDB" in window) {
        const dbs = await window.indexedDB.databases?.();
        if (dbs) {
          for (const db of dbs) {
            if (db.name) window.indexedDB.deleteDatabase(db.name);
          }
        }
      }
    } catch {
      // Ignora eventuali blocchi browser
    }
    window.location.reload();
  };

  const navItems: { id: TabType; label: string; icon: React.ReactNode }[] = [
    { id: "home", label: t.navHome, icon: <Home className="h-4 w-4" /> },
    { id: "setlist", label: t.navSetlist, icon: <Music className="h-4 w-4" /> },
    { id: "utility", label: t.navUtility, icon: <Wrench className="h-4 w-4" /> },
    { id: "stageplot", label: t.navPalco, icon: <MapPin className="h-4 w-4" /> },
    { id: "split", label: t.navSplit, icon: <Calculator className="h-4 w-4" /> },
    { id: "gear", label: t.navGear, icon: <Package className="h-4 w-4" /> },
  ];

  const featureCards: {
    tab: TabType;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
  }[] = [
    {
      tab: "setlist",
      title: t.cardSetlistTitle,
      subtitle: t.cardSetlistSub,
      icon: <Music className="h-4 w-4 text-emerald-400" />,
    },
    {
      tab: "utility",
      title: t.cardUtilityTitle,
      subtitle: t.cardUtilitySub,
      icon: <Wrench className="h-4 w-4 text-emerald-400" />,
    },
    {
      tab: "stageplot",
      title: t.cardStageTitle,
      subtitle: t.cardStageSub,
      icon: <MapPin className="h-4 w-4 text-emerald-400" />,
    },
    {
      tab: "split",
      title: t.cardSplitTitle,
      subtitle: t.cardSplitSub,
      icon: <Calculator className="h-4 w-4 text-emerald-400" />,
    },
    {
      tab: "gear",
      title: t.cardGearTitle,
      subtitle: t.cardGearSub,
      icon: <Package className="h-4 w-4 text-emerald-400" />,
    },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      {/* Header superiore compatto */}
      <header className="no-print sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-2.5 sm:px-4 py-2.5 gap-1.5">
          <button
            onClick={() => handleSelectTab("home")}
            className="flex items-center gap-1.5 sm:gap-2 text-left shrink-0"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-400 text-zinc-950 font-black shadow">
              <Music className="h-4 w-4" />
            </div>
            <span className="text-sm sm:text-base font-black tracking-tight text-white">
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

          {/* Selettore Lingua IT/EN + Backup & Reset */}
          <div className="flex items-center gap-1 sm:gap-1.5">
            <button
              onClick={toggleLang}
              title="Switch Language IT / EN"
              className="flex items-center gap-1 rounded-lg bg-emerald-400/15 hover:bg-emerald-400/25 border border-emerald-400/40 px-2 py-1.5 text-[11px] font-black text-emerald-300 uppercase"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>{lang}</span>
            </button>

            <button
              onClick={exportFullBackup}
              title={t.btnExport}
              className="flex items-center gap-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 px-2 py-1.5 text-[11px] font-bold text-emerald-300"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden xs:inline sm:inline">{t.btnExport}</span>
            </button>

            <label
              title={t.btnImport}
              className="flex items-center gap-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 px-2 py-1.5 text-[11px] font-bold text-zinc-200 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              <span className="hidden xs:inline sm:inline">{t.btnImport}</span>
              <input
                type="file"
                accept=".json"
                onChange={handleImport}
                className="hidden"
              />
            </label>

            <button
              onClick={handleReset}
              title="Reset"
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
                <Sparkles className="h-3 w-3" /> {t.badgeOffline}
              </div>

              <h1 className="text-xl sm:text-3xl font-black tracking-tight text-white leading-snug">
                {t.heroTitle1}{" "}
                <span className="text-emerald-400">{t.heroTitleHighlight}</span>
              </h1>

              <p className="text-xs text-zinc-400 leading-relaxed max-w-2xl">
                {t.heroDesc}
              </p>

              <div className="grid grid-cols-2 gap-2 pt-1 max-w-md">
                <button
                  onClick={() => handleSelectTab("setlist")}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 px-3 py-2.5 text-xs font-black text-zinc-950 shadow transition"
                >
                  <span>{t.ctaSetlist}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => handleSelectTab("stageplot")}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 px-3 py-2.5 text-xs font-bold text-white transition"
                >
                  <span>{t.ctaStage}</span>
                </button>
              </div>
            </div>

            {/* Griglia Rapida Moduli */}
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
