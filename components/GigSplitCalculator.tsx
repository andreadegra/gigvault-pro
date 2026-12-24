"use client";

import React, { useState, useEffect } from "react";
import {
  Plus,
  Trash2,
  Calculator,
  Share2,
  Check,
  Users,
  Receipt,
  Wallet,
} from "lucide-react";
import { loadStoreData, saveStoreData } from "@/lib/storage";

interface BandMember {
  id: string;
  name: string;
  role: string;
  expense: number;
}

interface GigSplitState {
  gigName: string;
  gigDate: string;
  totalCachet: number;
  bandFundPercent: number;
  members: BandMember[];
}

const DEFAULT_SPLIT: GigSplitState = {
  gigName: "",
  gigDate: new Date().toISOString().slice(0, 10),
  totalCachet: 0,
  bandFundPercent: 0,
  members: [],
};

export default function GigSplitCalculator({ lang = "it" }: { lang?: "it" | "en" }) {
  const [data, setData] = useState<GigSplitState>(DEFAULT_SPLIT);
  const [isLoaded, setIsLoaded] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadStoreData<GigSplitState>("gigsplit", DEFAULT_SPLIT).then((saved) => {
      if (saved) setData(saved);
      setIsLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (isLoaded) saveStoreData("gigsplit", data);
  }, [data, isLoaded]);

  const addMember = () => {
    const newMember: BandMember = {
      id: `mem-${Date.now()}`,
      name: "",
      role: "",
      expense: 0,
    };
    setData((prev) => ({
      ...prev,
      members: [...prev.members, newMember],
    }));
  };

  const updateMember = (id: string, patch: Partial<BandMember>) => {
    setData((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
  };

  const removeMember = (id: string) => {
    setData((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m.id !== id),
    }));
  };

  const totalExpenses = data.members.reduce(
    (sum, m) => sum + (Number(m.expense) || 0),
    0
  );
  const bandFundAmount =
    ((Number(data.totalCachet) || 0) * (Number(data.bandFundPercent) || 0)) /
    100;
  const netDistributable = Math.max(
    0,
    (Number(data.totalCachet) || 0) - totalExpenses - bandFundAmount
  );
  const sharePerMember =
    data.members.length > 0 ? netDistributable / data.members.length : 0;

  const copySummary = async () => {
    const title = data.gigName.trim() || "Serata Live";
    const lines = [
      `🎸 RIEPILOGO CACHET — ${title} (${data.gigDate})`,
      `• Cachet Totale: € ${data.totalCachet.toFixed(2)}`,
      `• Rimborsi Spese: € ${totalExpenses.toFixed(2)}`,
      data.bandFundPercent > 0
        ? `• Cassa Band (${data.bandFundPercent}%): € ${bandFundAmount.toFixed(2)}`
        : null,
      `• Quota Netta a Testa: € ${sharePerMember.toFixed(2)}`,
      ``,
      `DETTAGLIO MUSICISTI:`,
      ...data.members.map((m, idx) => {
        const mName = m.name.trim() || `Musicista ${idx + 1}`;
        const totalForMember = sharePerMember + (Number(m.expense) || 0);
        return `- ${mName}: € ${totalForMember.toFixed(2)} (Quota € ${sharePerMember.toFixed(2)} + Rimborso € ${(Number(m.expense) || 0).toFixed(2)})`;
      }),
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      alert(lines.join("\n"));
    }
  };
  return (
    <div className="space-y-4 pb-24">
      {/* Intestazione Compatta */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3.5">
        <div>
          <h2 className="text-lg sm:text-xl font-black tracking-tight text-white flex items-center gap-2">
            <Calculator className="h-5 w-5 text-emerald-400" />
            <span>
              Pro <span className="text-emerald-400">GigSplit</span>
            </span>
          </h2>
          <p className="text-xs text-zinc-400">
            1. Inserisci i musicisti • 2. Inserisci il cachet • 3. Dividi le quote
          </p>
        </div>

        <button
          type="button"
          onClick={copySummary}
          disabled={data.members.length === 0}
          className="flex items-center gap-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-40 px-3.5 py-2 text-xs font-black text-zinc-950 shadow transition"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4" /> Copiato!
            </>
          ) : (
            <>
              <Share2 className="h-4 w-4" /> Copia Riepilogo
            </>
          )}
        </button>
      </div>

      {/* STEP 1: Prima i Componenti della Band */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-white">
            1. Componenti Band ({data.members.length})
          </h3>
          <button
            type="button"
            onClick={addMember}
            className="flex items-center gap-1 rounded-xl bg-emerald-400 hover:bg-emerald-300 px-3 py-1.5 text-xs font-black text-zinc-950 shadow"
          >
            <Plus className="h-3.5 w-3.5" /> Aggiungi Musicista
          </button>
        </div>

        {data.members.length === 0 ? (
          <div className="py-6 text-center">
            <p className="text-xs text-zinc-400">
              Inizia aggiungendo i nomi dei componenti della band e le eventuali spese anticipate.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {data.members.map((member, idx) => {
              const totalToReceive =
                sharePerMember + (Number(member.expense) || 0);
              return (
                <div
                  key={member.id}
                  className="grid grid-cols-12 gap-2 items-center rounded-xl border border-zinc-800 bg-zinc-950 p-2.5"
                >
                  <div className="col-span-12 sm:col-span-4">
                    <input
                      type="text"
                      placeholder={`Nome musicista ${idx + 1}`}
                      value={member.name}
                      onChange={(e) =>
                        updateMember(member.id, { name: e.target.value })
                      }
                      className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-xs font-bold text-white"
                    />
                  </div>

                  <div className="col-span-6 sm:col-span-3">
                    <input
                      type="text"
                      placeholder="Ruolo (es. Batteria)"
                      value={member.role}
                      onChange={(e) =>
                        updateMember(member.id, { role: e.target.value })
                      }
                      className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-300"
                    />
                  </div>

                  <div className="col-span-6 sm:col-span-2">
                    <div className="relative">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-zinc-500">
                        Spese €
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={member.expense || ""}
                        placeholder="0"
                        onChange={(e) =>
                          updateMember(member.id, {
                            expense: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full rounded-lg bg-zinc-900 border border-zinc-700 pl-12 pr-2 py-1.5 font-mono text-xs text-white text-right"
                      />
                    </div>
                  </div>

                  <div className="col-span-10 sm:col-span-2 text-right">
                    <span className="text-[10px] uppercase text-zinc-500 block">
                      Totale Dovuto
                    </span>
                    <span className="font-mono text-sm font-black text-emerald-400">
                      € {totalToReceive.toFixed(2)}
                    </span>
                  </div>

                  <div className="col-span-2 sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeMember(member.id)}
                      className="p-1.5 text-zinc-500 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      {/* STEP 2: Dati Serata & Cachet */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-3.5 space-y-3">
        <h3 className="text-sm font-black text-white">
          2. Dati Serata & Cachet
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
              Locale / Evento
            </label>
            <input
              type="text"
              placeholder="Es. Live Club Milano"
              value={data.gigName}
              onChange={(e) => setData({ ...data, gigName: e.target.value })}
              className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-xs sm:text-sm font-bold text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
              Data Serata
            </label>
            <input
              type="date"
              value={data.gigDate}
              onChange={(e) => setData({ ...data, gigDate: e.target.value })}
              className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-xs sm:text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
              Cachet Totale (€)
            </label>
            <input
              type="number"
              min={0}
              step="10"
              value={data.totalCachet || ""}
              placeholder="0"
              onChange={(e) =>
                setData({ ...data, totalCachet: Number(e.target.value) || 0 })
              }
              className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 font-mono text-sm font-black text-emerald-400"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
              Cassa Comune Band (%)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={data.bandFundPercent || ""}
              placeholder="0"
              onChange={(e) =>
                setData({
                  ...data,
                  bandFundPercent: Math.min(
                    100,
                    Math.max(0, Number(e.target.value) || 0)
                  ),
                })
              }
              className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 font-mono text-sm text-white"
            />
          </div>
        </div>
      </div>

      {/* STEP 3: Riepilogo Quote e Totali */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-400">
            <Receipt className="h-4 w-4 text-sky-400" />
            <span>Totale Rimborsi Spese</span>
          </div>
          <p className="mt-1 font-mono text-xl font-black text-white">
            € {totalExpenses.toFixed(2)}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-400">
            <Wallet className="h-4 w-4 text-violet-400" />
            <span>Accantonato Cassa Band</span>
          </div>
          <p className="mt-1 font-mono text-xl font-black text-white">
            € {bandFundAmount.toFixed(2)}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-3.5">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
            <Users className="h-4 w-4" />
            <span>Quota Netta a Musicista</span>
          </div>
          <p className="mt-1 font-mono text-xl font-black text-emerald-400">
            € {sharePerMember.toFixed(2)}
          </p>
        </div>
      </div>
    </div>
  );
}
