"use client";

import React, { useState, useEffect } from "react";
import {
  Calculator,
  Copy,
  Check,
  Plus,
  Trash2,
  Save,
  Users,
  Fuel,
  Percent,
} from "lucide-react";
import { loadStoreData, saveStoreData } from "@/lib/storage";

interface BandMember {
  id: string;
  name: string;
  shareWeight: number; // es. 1 = quota standard, 1.5 = quota maggiorata
}

interface SavedGig {
  id: string;
  eventName: string;
  date: string;
  grossAmount: number;
  netPerStandardShare: number;
  summaryText: string;
}

export default function GigSplitCalculator() {
  const [eventName, setEventName] = useState<string>("Serata Live Club");
  const [eventDate, setEventDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );

  // Dati economici
  const [grossTotal, setGrossTotal] = useState<number>(800);
  const [vatMode, setVatMode] = useState<"none" | "included22" | "excluded22">("none");
  const [agencyPct, setAgencyPct] = useState<number>(0);
  const [withholdingPct, setWithholdingPct] = useState<number>(20);
  const [enpalsPct, setEnpalsPct] = useState<number>(9.19);

  // Spese vive da rimborsare prima della divisione
  const [travelExpense, setTravelExpense] = useState<number>(40);
  const [gearRentalExpense, setGearRentalExpense] = useState<number>(0);
  const [soundTechFee, setSoundTechFee] = useState<number>(0);

  // Membri band
  const [members, setMembers] = useState<BandMember[]>([
    { id: "m-1", name: "Voce", shareWeight: 1 },
    { id: "m-2", name: "Chitarra", shareWeight: 1 },
    { id: "m-3", name: "Basso", shareWeight: 1 },
    { id: "m-4", name: "Batteria", shareWeight: 1 },
  ]);

  const [savedGigs, setSavedGigs] = useState<SavedGig[]>([]);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    loadStoreData<SavedGig[]>("saved_gigs", []).then((data) => {
      if (data) setSavedGigs(data);
    });
  }, []);

  // CALCOLI FISCALI E NETTO
  const taxableBase =
    vatMode === "included22" ? grossTotal / 1.22 : grossTotal;
  const vatAmount =
    vatMode === "included22"
      ? grossTotal - taxableBase
      : vatMode === "excluded22"
      ? grossTotal * 0.22
      : 0;

  const agencyFee = (taxableBase * agencyPct) / 100;
  const afterAgency = taxableBase - agencyFee;

  const withholdingAmount = (afterAgency * withholdingPct) / 100;
  const enpalsAmount = (afterAgency * enpalsPct) / 100;

  const netAfterTaxes = Math.max(
    0,
    afterAgency - withholdingAmount - enpalsAmount
  );

  const totalExpenses = travelExpense + gearRentalExpense + soundTechFee;
  const distributableNet = Math.max(0, netAfterTaxes - totalExpenses);

  const totalWeights = members.reduce((sum, m) => sum + (m.shareWeight || 0), 0);
  const singleShareNet =
    totalWeights > 0 ? distributableNet / totalWeights : 0;

  const formatEuro = (val: number) =>
    val.toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";

  const addMember = () => {
    setMembers([
      ...members,
      { id: `m-${Date.now()}`, name: `Musicista ${members.length + 1}`, shareWeight: 1 },
    ]);
  };

  const removeMember = (id: string) => {
    if (members.length <= 1) return;
    setMembers(members.filter((m) => m.id !== id));
  };

  const updateMember = (id: string, patch: Partial<BandMember>) => {
    setMembers(members.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const buildWhatsappSummary = () => {
    const lines = [
      `🎸 *RIEPILOGO CACHET — ${eventName}* (${eventDate})`,
      `• Cachet pattuito: ${formatEuro(grossTotal)}${
        vatMode === "included22" ? " (IVA inclusa)" : vatMode === "excluded22" ? " (+ IVA 22%)" : ""
      }`,
    ];
    if (vatAmount > 0) lines.push(`• Scorporo IVA (22%): -${formatEuro(vatAmount)}`);
    if (agencyFee > 0) lines.push(`• Agenzia (${agencyPct}%): -${formatEuro(agencyFee)}`);
    if (withholdingAmount > 0)
      lines.push(`• Ritenuta d'acconto (${withholdingPct}%): -${formatEuro(withholdingAmount)}`);
    if (enpalsAmount > 0)
      lines.push(`• INPS/Ex-ENPALS (${enpalsPct}%): -${formatEuro(enpalsAmount)}`);
    if (travelExpense > 0) lines.push(`• Rimborso viaggio: -${formatEuro(travelExpense)}`);
    if (gearRentalExpense > 0) lines.push(`• Spese extra/service: -${formatEuro(gearRentalExpense)}`);
    if (soundTechFee > 0) lines.push(`• Compenso Fonico: -${formatEuro(soundTechFee)}`);

    lines.push(`💰 *Netto da dividere:* ${formatEuro(distributableNet)}`);
    lines.push(`---`);
    members.forEach((m) => {
      const memberNet = singleShareNet * (m.shareWeight || 0);
      lines.push(`• ${m.name} (quota ${m.shareWeight}x): *${formatEuro(memberNet)}*`);
    });

    return lines.join("\n");
  };

  const handleCopyWhatsapp = () => {
    navigator.clipboard.writeText(buildWhatsappSummary());
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleSaveGig = () => {
    const entry: SavedGig = {
      id: `gig-${Date.now()}`,
      eventName,
      date: eventDate,
      grossAmount: grossTotal,
      netPerStandardShare: singleShareNet,
      summaryText: buildWhatsappSummary(),
    };
    const updated = [entry, ...savedGigs];
    setSavedGigs(updated);
    saveStoreData("saved_gigs", updated);
  };

  const handleDeleteGig = (id: string) => {
    const updated = savedGigs.filter((g) => g.id !== id);
    setSavedGigs(updated);
    saveStoreData("saved_gigs", updated);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* COLONNA SINISTRA: PARAMETRI SERATA E TRATTENUTE */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-4">
            <div className="flex items-center gap-2 text-amber-500 font-bold text-sm uppercase tracking-wider">
              <Calculator className="h-4 w-4" /> Dati Serata & Cachet
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs text-zinc-400 mb-1">Locale / Evento</label>
                <input
                  type="text"
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Data</label>
                <input
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Cachet Pattuito (€)
                </label>
                <input
                  type="number"
                  value={grossTotal}
                  onChange={(e) => setGrossTotal(Number(e.target.value) || 0)}
                  className="w-full rounded-xl bg-zinc-950 border border-amber-500/50 px-3 py-2.5 text-lg font-black text-amber-400"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Regime IVA</label>
                <select
                  value={vatMode}
                  onChange={(e) =>
                    setVatMode(e.target.value as "none" | "included22" | "excluded22")
                  }
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-3 text-sm text-white"
                >
                  <option value="none">Esente / Forfettario / Netto IVA</option>
                  <option value="included22">IVA 22% già inclusa nel cachet</option>
                  <option value="excluded22">Cachet + IVA 22% a parte</option>
                </select>
              </div>
            </div>

            {/* PERCENTUALI FISCALI E AGENZIA */}
            <div className="pt-2 border-t border-zinc-800">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-400 mb-3">
                <Percent className="h-3.5 w-3.5 text-amber-500" /> Trattenute (%)
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Agenzia (%)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={agencyPct}
                    onChange={(e) => setAgencyPct(Number(e.target.value) || 0)}
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Ritenuta (%)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={withholdingPct}
                    onChange={(e) => setWithholdingPct(Number(e.target.value) || 0)}
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    INPS/ENPALS (%)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={enpalsPct}
                    onChange={(e) => setEnpalsPct(Number(e.target.value) || 0)}
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
            </div>

            {/* SPESE VIVE PRIMA DELLA DIVISIONE */}
            <div className="pt-2 border-t border-zinc-800">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-400 mb-3">
                <Fuel className="h-3.5 w-3.5 text-amber-500" /> Spese da detrarre prima della divisione (€)
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Viaggio / Benzina</label>
                  <input
                    type="number"
                    value={travelExpense}
                    onChange={(e) => setTravelExpense(Number(e.target.value) || 0)}
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Service / Extra</label>
                  <input
                    type="number"
                    value={gearRentalExpense}
                    onChange={(e) => setGearRentalExpense(Number(e.target.value) || 0)}
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Fonico Fisso</label>
                  <input
                    type="number"
                    value={soundTechFee}
                    onChange={(e) => setSoundTechFee(Number(e.target.value) || 0)}
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* GESTIONE MEMBRI BAND E QUOTE */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Users className="h-4 w-4 text-amber-500" /> Formazione & Quote
              </div>
              <button
                onClick={addMember}
                className="flex items-center gap-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 px-2.5 py-1.5 text-xs font-semibold text-amber-400 border border-zinc-700"
              >
                <Plus className="h-3.5 w-3.5" /> Aggiungi Elemento
              </button>
            </div>

            <div className="space-y-2">
              {members.map((m) => (
                <div key={m.id} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={m.name}
                    onChange={(e) => updateMember(m.id, { name: e.target.value })}
                    className="flex-1 rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-white"
                  />
                  <select
                    value={m.shareWeight}
                    onChange={(e) =>
                      updateMember(m.id, { shareWeight: Number(e.target.value) })
                    }
                    className="w-28 rounded-xl bg-zinc-950 border border-zinc-700 px-2.5 py-2 text-xs font-bold text-amber-400"
                  >
                    <option value={0.5}>0.5x (Mezza)</option>
                    <option value={1}>1.0x (Standard)</option>
                    <option value={1.25}>1.25x (+25%)</option>
                    <option value={1.5}>1.5x (+50%)</option>
                    <option value={2}>2.0x (Doppia)</option>
                  </select>
                  {members.length > 1 && (
                    <button
                      onClick={() => removeMember(m.id)}
                      className="p-2 text-zinc-500 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* COLONNA DESTRA: RIEPILOGO NETTO E WHATSAPP */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-amber-500/40 bg-zinc-900/90 p-6 space-y-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Quota Standard (1.0x) Netto in Tasca
              </span>
              <div className="text-4xl font-black text-emerald-400 mt-1 tabular-nums">
                {formatEuro(singleShareNet)}
              </div>
              <p className="text-xs text-zinc-400 mt-1">
                Totale netto band da dividere:{" "}
                <strong className="text-white">{formatEuro(distributableNet)}</strong>
              </p>
            </div>

            {/* DETTAGLIO VOCI */}
            <div className="space-y-1.5 border-y border-zinc-800 py-3 text-xs">
              <div className="flex justify-between text-zinc-300">
                <span>Imponibile base:</span>
                <span className="font-mono">{formatEuro(taxableBase)}</span>
              </div>
              {vatAmount > 0 && (
                <div className="flex justify-between text-zinc-400">
                  <span>IVA (22%):</span>
                  <span className="font-mono">{formatEuro(vatAmount)}</span>
                </div>
              )}
              {agencyFee > 0 && (
                <div className="flex justify-between text-red-400">
                  <span>Agenzia ({agencyPct}%):</span>
                  <span className="font-mono">-{formatEuro(agencyFee)}</span>
                </div>
              )}
              {withholdingAmount > 0 && (
                <div className="flex justify-between text-red-400">
                  <span>Ritenuta d&apos;acconto ({withholdingPct}%):</span>
                  <span className="font-mono">-{formatEuro(withholdingAmount)}</span>
                </div>
              )}
              {enpalsAmount > 0 && (
                <div className="flex justify-between text-red-400">
                  <span>INPS / Ex-ENPALS ({enpalsPct}%):</span>
                  <span className="font-mono">-{formatEuro(enpalsAmount)}</span>
                </div>
              )}
              {totalExpenses > 0 && (
                <div className="flex justify-between text-amber-400">
                  <span>Spese & Fonico rimborsati:</span>
                  <span className="font-mono">-{formatEuro(totalExpenses)}</span>
                </div>
              )}
            </div>

            {/* RIPARTIZIONE NOMINATIVA */}
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Ripartizione Elementi
              </p>
              {members.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm"
                >
                  <span className="font-medium text-zinc-200">
                    {m.name}{" "}
                    <span className="text-xs text-zinc-500">({m.shareWeight}x)</span>
                  </span>
                  <span className="font-mono font-bold text-emerald-400">
                    {formatEuro(singleShareNet * (m.shareWeight || 0))}
                  </span>
                </div>
              ))}
            </div>

            {/* AZIONI WHATSAPP E SALVATAGGIO */}
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                onClick={handleCopyWhatsapp}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 py-3 px-3 text-xs font-black text-zinc-950 transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" /> COPIATO!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" /> COPIA WHATSAPP
                  </>
                )}
              </button>

              <button
                onClick={handleSaveGig}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 py-3 px-3 text-xs font-bold text-white border border-zinc-700"
              >
                <Save className="h-4 w-4 text-amber-500" /> SALVA SERATA
              </button>
            </div>
          </div>

          {/* STORICO SERATE SALVATE */}
          {savedGigs.length > 0 && (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Storico Serate ({savedGigs.length})
              </h3>
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {savedGigs.map((g) => (
                  <div
                    key={g.id}
                    className="flex items-center justify-between rounded-xl bg-zinc-950 border border-zinc-800 p-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-white">{g.eventName}</p>
                      <p className="text-zinc-400">
                        {g.date} • Lordo: {formatEuro(g.grossAmount)} • Quota:{" "}
                        <span className="text-emerald-400 font-bold">
                          {formatEuro(g.netPerStandardShare)}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => navigator.clipboard.writeText(g.summaryText)}
                        title="Copia riepilogo"
                        className="p-1.5 text-zinc-400 hover:text-emerald-400"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteGig(g.id)}
                        title="Elimina"
                        className="p-1.5 text-zinc-400 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

