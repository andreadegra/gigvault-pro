"use client";

import React, { useState, useEffect } from "react";
import {
  Plus,
  Trash2,
  Share2,
  Check,
  Users,
  Wallet,
  Receipt,
  Euro,
  PiggyBank,
} from "lucide-react";
import { loadStoreData, saveStoreData } from "@/lib/storage";

export interface BandMember {
  id: string;
  name: string;
  weight: number;
}

export interface GigExpense {
  id: string;
  description: string;
  paidBy: string;
  amount: number;
}

export interface GigSplitData {
  gigName: string;
  grossFee: number;
  bandFundPercent: number;
  members: BandMember[];
  expenses: GigExpense[];
}

const DEFAULT_DATA: GigSplitData = {
  gigName: "",
  grossFee: 0,
  bandFundPercent: 10,
  members: [],
  expenses: [],
};

const TEXTS = {
  it: {
    intro:
      "Calcola cachet netto, rimborsi spese, cassa comune e quote per ogni musicista.",
    title: "Pro GigSplit",
    share: "Copia Riepilogo",
    copied: "Copiato!",
    gigLabel: "Serata / Locale",
    gigPh: "Es. Live Club Milano",
    feeLabel: "Cachet Totale (€)",
    fundLabel: "Cassa Band (%)",
    expensesTitle: "Spese da Rimborsare",
    addBtn: "Aggiungi Spesa",
    noExpenses: "Nessuna spesa registrata per questa serata.",
    expDescPh: "Es. Benzina furgone",
    expPaidByPh: "Pagata da...",
    membersTitle: "Divisione Quote",
    addMember: "Aggiungi Musicista",
    noMembers: "Aggiungi i musicisti per calcolare le quote.",
    memberPh: "Nome musicista",
    shareFull: "1x (Intera)",
    shareThreeQuarter: "0.75x (3/4)",
    shareHalf: "0.5x (Mezza)",
    shareDouble: "2x (Doppia)",
    summaryTitle: "Riepilogo Finale",
    sumGross: "Cachet Lordo",
    sumExp: "Rimborsi Spese",
    sumFund: "Cassa Band",
    sumNet: "Netto Divisibile",
    reimbursesTitle: "Rimborsi diretti da consegnare:",
    reportHeader: "RIEPILOGO CACHET",
    reportGross: "Cachet Lordo",
    reportExp: "Spese totali",
    reportFund: "Cassa Band",
    reportNet: "Netto da dividere",
    reportShares: "QUOTE MUSICISTI:",
    reportReimb: "RIMBORSI SPESE:",
  },
  en: {
    intro:
      "Calculate net gig payout, expense reimbursements, band fund and individual member shares.",
    title: "Pro GigSplit",
    share: "Copy Summary",
    copied: "Copied!",
    gigLabel: "Gig / Venue",
    gigPh: "E.g. Blue Note Club",
    feeLabel: "Total Gross Fee (€)",
    fundLabel: "Band Fund (%)",
    expensesTitle: "Expenses to Reimburse",
    addBtn: "Add Expense",
    noExpenses: "No expenses recorded for this gig.",
    expDescPh: "E.g. Van fuel",
    expPaidByPh: "Paid by...",
    membersTitle: "Payout Split",
    addMember: "Add Musician",
    noMembers: "Add band members to calculate shares.",
    memberPh: "Musician name",
    shareFull: "1x (Full)",
    shareThreeQuarter: "0.75x (3/4)",
    shareHalf: "0.5x (Half)",
    shareDouble: "2x (Double)",
    summaryTitle: "Final Summary",
    sumGross: "Gross Fee",
    sumExp: "Expenses",
    sumFund: "Band Fund",
    sumNet: "Net Distributable",
    reimbursesTitle: "Direct expense reimbursements:",
    reportHeader: "GIG PAYOUT SUMMARY",
    reportGross: "Gross Fee",
    reportExp: "Total Expenses",
    reportFund: "Band Fund",
    reportNet: "Net Distributable",
    reportShares: "MUSICIAN SHARES:",
    reportReimb: "EXPENSE REIMBURSEMENTS:",
  },
};
export default function GigSplitCalculator({
  lang = "it",
}: {
  lang?: "it" | "en";
}) {
  const t = TEXTS[lang];
  const [data, setData] = useState<GigSplitData>(DEFAULT_DATA);
  const [isLoaded, setIsLoaded] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadStoreData<GigSplitData>("gigsplit", DEFAULT_DATA).then((saved) => {
      if (saved && Array.isArray(saved.members)) {
        setData(saved);
      }
      setIsLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (isLoaded) saveStoreData("gigsplit", data);
  }, [data, isLoaded]);

  const totalExpenses = data.expenses.reduce(
    (sum, item) => sum + (Number(item.amount) || 0),
    0
  );
  const afterExpenses = Math.max(
    0,
    (Number(data.grossFee) || 0) - totalExpenses
  );
  const bandFundAmount =
    (afterExpenses * (Number(data.bandFundPercent) || 0)) / 100;
  const distributablePool = Math.max(0, afterExpenses - bandFundAmount);

  const totalWeights = data.members.reduce(
    (sum, m) => sum + (Number(m.weight) || 0),
    0
  );
  const singleShareValue =
    totalWeights > 0 ? distributablePool / totalWeights : 0;

  const handleAddMember = () => {
    setData((prev) => ({
      ...prev,
      members: [
        ...prev.members,
        { id: `m-${Date.now()}`, name: "", weight: 1 },
      ],
    }));
  };

  const handleAddExpense = () => {
    setData((prev) => ({
      ...prev,
      expenses: [
        ...prev.expenses,
        { id: `e-${Date.now()}`, description: "", paidBy: "", amount: 0 },
      ],
    }));
  };

  const handleCopySummary = () => {
    const lines = [
      `💰 ${t.reportHeader}: ${data.gigName || "Live Gig"}`,
      `• ${t.reportGross}: € ${(Number(data.grossFee) || 0).toFixed(2)}`,
      `• ${t.reportExp}: -€ ${totalExpenses.toFixed(2)}`,
      `• ${t.reportFund} (${data.bandFundPercent}%): -€ ${bandFundAmount.toFixed(
        2
      )}`,
      `• ${t.reportNet}: € ${distributablePool.toFixed(2)}`,
      ``,
      t.reportShares,
      ...data.members.map(
        (m, idx) =>
          `- ${m.name || `Member ${idx + 1}`} (${m.weight}x): € ${(
            singleShareValue * (Number(m.weight) || 0)
          ).toFixed(2)}`
      ),
    ];

    if (data.expenses.some((e) => e.paidBy && e.amount > 0)) {
      lines.push(``, t.reportReimb);
      data.expenses
        .filter((e) => e.paidBy && e.amount > 0)
        .forEach((e) => {
          lines.push(
            `- ${e.paidBy}: +€ ${Number(e.amount).toFixed(2)} (${
              e.description || "Expense"
            })`
          );
        });
    }

    navigator.clipboard.writeText(lines.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-4 pb-24">
      <p className="text-xs text-zinc-400 px-1">{t.intro}</p>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
        <div className="flex items-center gap-2">
          <Wallet className="h-5 w-5 text-emerald-400" />
          <h2 className="text-lg sm:text-xl font-black tracking-tight text-white">
            {t.title}
          </h2>
        </div>

        <button
          onClick={handleCopySummary}
          className="flex items-center gap-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 px-4 py-2 text-xs font-black text-zinc-950 shadow transition"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4" />
              <span>{t.copied}</span>
            </>
          ) : (
            <>
              <Share2 className="h-4 w-4" />
              <span>{t.share}</span>
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
        <div>
          <label className="block text-xs font-semibold text-zinc-400 mb-1">
            {t.gigLabel}
          </label>
          <input
            type="text"
            placeholder={t.gigPh}
            value={data.gigName}
            onChange={(e) => setData({ ...data, gigName: e.target.value })}
            className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm font-bold text-white"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-400 mb-1">
            {t.feeLabel}
          </label>
          <div className="relative">
            <Euro className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-400" />
            <input
              type="number"
              min={0}
              step={10}
              value={data.grossFee || ""}
              placeholder="0"
              onChange={(e) =>
                setData({ ...data, grossFee: Number(e.target.value) })
              }
              className="w-full rounded-xl bg-zinc-950 border border-zinc-700 pl-9 pr-3 py-2 font-mono text-sm font-black text-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-400 mb-1">
            {t.fundLabel}
          </label>
          <div className="relative">
            <PiggyBank className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-400" />
            <input
              type="number"
              min={0}
              max={100}
              value={data.bandFundPercent}
              onChange={(e) =>
                setData({ ...data, bandFundPercent: Number(e.target.value) })
              }
              className="w-full rounded-xl bg-zinc-950 border border-zinc-700 pl-9 pr-3 py-2 font-mono text-sm font-bold text-white"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <Receipt className="h-4 w-4 text-emerald-400" />
              <span>
                {t.expensesTitle} ({data.expenses.length})
              </span>
            </h3>
            <button
              onClick={handleAddExpense}
              className="flex items-center gap-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 px-3 py-1.5 text-xs font-bold text-emerald-300"
            >
              <Plus className="h-3.5 w-3.5" /> {t.addBtn}
            </button>
          </div>

          {data.expenses.length === 0 ? (
            <p className="py-6 text-center text-xs text-zinc-500">
              {t.noExpenses}
            </p>
          ) : (
            <div className="space-y-2">
              {data.expenses.map((exp) => (
                <div
                  key={exp.id}
                  className="flex flex-wrap sm:flex-nowrap items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 p-2.5"
                >
                  <input
                    type="text"
                    value={exp.description}
                    onChange={(e) =>
                      setData((prev) => ({
                        ...prev,
                        expenses: prev.expenses.map((item) =>
                          item.id === exp.id
                            ? { ...item, description: e.target.value }
                            : item
                        ),
                      }))
                    }
                    placeholder={t.expDescPh}
                    className="flex-1 min-w-[140px] rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-xs font-bold text-white"
                  />
                  <input
                    type="text"
                    value={exp.paidBy}
                    onChange={(e) =>
                      setData((prev) => ({
                        ...prev,
                        expenses: prev.expenses.map((item) =>
                          item.id === exp.id
                            ? { ...item, paidBy: e.target.value }
                            : item
                        ),
                      }))
                    }
                    placeholder={t.expPaidByPh}
                    className="w-28 rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-300"
                  />
                  <input
                    type="number"
                    min={0}
                    value={exp.amount || ""}
                    onChange={(e) =>
                      setData((prev) => ({
                        ...prev,
                        expenses: prev.expenses.map((item) =>
                          item.id === exp.id
                            ? { ...item, amount: Number(e.target.value) }
                            : item
                        ),
                      }))
                    }
                    className="w-20 rounded-lg bg-zinc-900 border border-zinc-700 px-2 py-1.5 font-mono text-xs font-bold text-emerald-400 text-right"
                  />
                  <button
                    onClick={() =>
                      setData((prev) => ({
                        ...prev,
                        expenses: prev.expenses.filter((i) => i.id !== exp.id),
                      }))
                    }
                    className="p-1.5 text-zinc-500 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <Users className="h-4 w-4 text-emerald-400" />
              <span>
                {t.membersTitle} ({data.members.length})
              </span>
            </h3>
            <button
              onClick={handleAddMember}
              className="flex items-center gap-1 rounded-xl bg-emerald-400 hover:bg-emerald-300 px-3 py-1.5 text-xs font-black text-zinc-950"
            >
              <Plus className="h-3.5 w-3.5" /> {t.addMember}
            </button>
          </div>

          {data.members.length === 0 ? (
            <p className="py-6 text-center text-xs text-zinc-500">
              {t.noMembers}
            </p>
          ) : (
            <div className="space-y-2">
              {data.members.map((member) => {
                const payout = singleShareValue * (Number(member.weight) || 0);
                return (
                  <div
                    key={member.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-950 p-2.5"
                  >
                    <input
                      type="text"
                      value={member.name}
                      onChange={(e) =>
                        setData((prev) => ({
                          ...prev,
                          members: prev.members.map((m) =>
                            m.id === member.id
                              ? { ...m, name: e.target.value }
                              : m
                          ),
                        }))
                      }
                      placeholder={t.memberPh}
                      className="flex-1 min-w-[100px] rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-xs font-bold text-white"
                    />

                    <select
                      value={member.weight}
                      onChange={(e) =>
                        setData((prev) => ({
                          ...prev,
                          members: prev.members.map((m) =>
                            m.id === member.id
                              ? { ...m, weight: Number(e.target.value) }
                              : m
                          ),
                        }))
                      }
                      className="rounded-lg bg-zinc-900 border border-zinc-700 px-2 py-1.5 font-mono text-xs text-zinc-200"
                    >
                      <option value={1}>{t.shareFull}</option>
                      <option value={0.75}>{t.shareThreeQuarter}</option>
                      <option value={0.5}>{t.shareHalf}</option>
                      <option value={2}>{t.shareDouble}</option>
                    </select>

                    <span className="font-mono text-sm font-black text-emerald-400 min-w-[75px] text-right">
                      € {payout.toFixed(2)}
                    </span>

                    <button
                      onClick={() =>
                        setData((prev) => ({
                          ...prev,
                          members: prev.members.filter(
                            (m) => m.id !== member.id
                          ),
                        }))
                      }
                      className="p-1.5 text-zinc-500 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-emerald-400/30 bg-emerald-950/15 p-4 space-y-3">
        <h3 className="text-sm font-black text-emerald-300 uppercase tracking-wider">
          {t.summaryTitle}
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl bg-zinc-950/80 border border-zinc-800 p-3">
            <span className="text-[11px] text-zinc-400 block">{t.sumGross}</span>
            <span className="font-mono text-base font-black text-white">
              € {(Number(data.grossFee) || 0).toFixed(2)}
            </span>
          </div>
          <div className="rounded-xl bg-zinc-950/80 border border-zinc-800 p-3">
            <span className="text-[11px] text-zinc-400 block">{t.sumExp}</span>
            <span className="font-mono text-base font-black text-red-400">
              - € {totalExpenses.toFixed(2)}
            </span>
          </div>
          <div className="rounded-xl bg-zinc-950/80 border border-zinc-800 p-3">
            <span className="text-[11px] text-zinc-400 block">
              {t.sumFund} ({data.bandFundPercent}%)
            </span>
            <span className="font-mono text-base font-black text-amber-300">
              - € {bandFundAmount.toFixed(2)}
            </span>
          </div>
          <div className="rounded-xl bg-emerald-400/15 border border-emerald-400/40 p-3">
            <span className="text-[11px] font-bold text-emerald-300 block">
              {t.sumNet}
            </span>
            <span className="font-mono text-lg font-black text-emerald-400">
              € {distributablePool.toFixed(2)}
            </span>
          </div>
        </div>

        {data.expenses.some((e) => e.paidBy) && (
          <div className="pt-2 border-t border-zinc-800/80">
            <p className="text-xs font-bold text-zinc-300 mb-1.5">
              {t.reimbursesTitle}
            </p>
            <div className="flex flex-wrap gap-2">
              {data.expenses
                .filter((e) => e.paidBy)
                .map((e) => (
                  <span
                    key={e.id}
                    className="rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1 text-xs text-zinc-200"
                  >
                    <strong>{e.paidBy}</strong>: +€ {e.amount.toFixed(2)} (
                    {e.description})
                  </span>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
