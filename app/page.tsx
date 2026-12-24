"use client";

import React, { useState, useRef } from "react";
import {
  ListMusic,
  SlidersHorizontal,
  Calculator,
  ShieldCheck,
  Gauge,
  Mail,
  Upload,
} from "lucide-react";
import StageTools from "@/components/StageTools";
import SetlistManager from "@/components/SetlistManager";
import GigSplitCalculator from "@/components/GigSplitCalculator";
import StagePlotBuilder from "@/components/StagePlotBuilder";
import GearVault from "@/components/GearVault";
import { exportFullBackup, importFullBackup } from "@/lib/storage";

type TabId = "setlist" | "stageplot" | "gigsplit" | "vault" | "tools";

export default function GigVaultApp() {
  const [activeTab, setActiveTab] = useState<TabId>("setlist");
  const [activeSetlistId, setActiveSetlistId] = useState<string>("default-1");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ok = await importFullBackup(file);
    if (ok) {
      alert("Backup ripristinato! Ricarico l'app.");
      window.location.reload();
    } else {
      alert("File di backup non valido.");
    }
  };

  const navItems: { id: TabId; label: string; shortLabel: string; icon: React.ElementType }[] = [
    { id: "setlist", label: "Setlist", shortLabel: "Setlist", icon: ListMusic },
    { id: "tools", label: "Click & Tuner", shortLabel: "Tools", icon: Gauge },
    { id: "stageplot", label: "Stage Plot", shortLabel: "Palco", icon: SlidersHorizontal },
    { id: "gigsplit", label: "Pro GigSplit", shortLabel: "Cachet", icon: Calculator },
    { id: "vault", label: "Gear Vault", shortLabel: "Strumenti", icon: ShieldCheck },
  ];

    const handleResetAll = async () => {
    const firstCheck = window.confirm(
      "⚠️ ATTENZIONE: Stai per cancellare TUTTE le scalette, i testi, lo stage plot e l'inventario.\n\nSei sicuro di voler procedere?"
    );
    if (!firstCheck) return;

    const secondCheck = window.prompt(
      "🛑 SECONDA CONFERMA DI SICUREZZA:\nQuesta operazione è irreversibile.\n\nScrivi CANCELLA in maiuscolo per resettare completamente l'app:"
    );
    if (secondCheck?.trim().toUpperCase() !== "CANCELLA") {
      alert("Operazione annullata. Nessun dato è stato eliminato.");
      return;
    }

    try {
      localStorage.clear();
      sessionStorage.clear();
      if ("databases" in indexedDB) {
        const dbs = await indexedDB.databases();
        for (const db of dbs) {
          if (db.name) indexedDB.deleteDatabase(db.name);
        }
      }
    } catch (e) {
      console.error("Errore durante il reset:", e);
    }

    window.location.reload();
  };


  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={handleImportFile}
        className="hidden"
      />

      <aside className="no-print hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-zinc-800 bg-zinc-900/60 p-4">
        <div className="mb-8 px-2">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-amber-500 animate-pulse" />
            <h1 className="text-xl font-bold tracking-tight text-white">
              GigVault <span className="text-amber-500">PRO</span>
            </h1>
          </div>
          <p className="mt-1 text-xs text-zinc-400">Valigetta digitale per il live</p>
        </div>

        <nav className="flex-1 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-medium transition-all ${
                  isActive
                    ? "bg-amber-500 text-zinc-950 font-semibold shadow-lg shadow-amber-500/10"
                    : "text-zinc-300 hover:bg-zinc-800/70 hover:text-white"
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-zinc-800 pt-4 space-y-2">
          <p className="px-2 text-[11px] uppercase tracking-wider text-zinc-500 font-semibold">
            Backup & Sync (.JSON)
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={exportFullBackup}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/20"
            >
              <Mail className="h-3.5 w-3.5" />
              Invia Mail
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800/60 px-2.5 py-2 text-xs text-zinc-300 hover:bg-zinc-800"
            >
              <Upload className="h-3.5 w-3.5" />
              Importa
            </button>
          <button
          type="button"
          onClick={handleResetAll}
          className="mt-2 w-full flex items-center justify-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 px-3 py-2 text-xs font-bold text-red-400 transition"
        >
          <span>🗑️ Cancella Tutto (Reset App)</span>
        </button>

          </div>
        </div>
      </aside>

      <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-zinc-800 bg-zinc-950/90 px-4 py-3 backdrop-blur md:hidden">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
          <span className="text-lg font-bold tracking-tight text-white">
            GigVault <span className="text-amber-500">PRO</span>
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={exportFullBackup}
            title="Invia Backup via Mail"
            className="flex items-center gap-1 rounded-lg bg-amber-500/15 border border-amber-500/40 px-2.5 py-1.5 text-[11px] font-bold text-amber-300"
          >
            <Mail className="h-3.5 w-3.5" />
            <span>Invia</span>
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            title="Importa Backup"
            className="flex items-center gap-1 rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Importa</span>
          </button>
        </div>
      </header>

      <main className="flex-1 pb-24 md:pb-8 md:pl-64 print:pl-0 print:pb-0">
        <div className="mx-auto max-w-6xl p-4 md:p-8">
          {activeTab === "setlist" && (
            <SetlistManager
              activeSetlistId={activeSetlistId}
              onChangeSetlistId={setActiveSetlistId}
            />
          )}
          {activeTab === "tools" && <StageTools />}
          {activeTab === "stageplot" && <StagePlotBuilder />}
          {activeTab === "gigsplit" && <GigSplitCalculator />}
          {activeTab === "vault" && <GearVault />}
        </div>
      </main>

      <nav className="no-print fixed bottom-0 inset-x-0 z-30 border-t border-zinc-800 bg-zinc-950/95 backdrop-blur md:hidden">
        <div className="grid grid-cols-5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center py-2.5 text-[10px] font-medium transition-colors ${
                  isActive ? "text-amber-500 font-bold" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Icon className={`h-5 w-5 mb-1 ${isActive ? "stroke-[2.5]" : ""}`} />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
