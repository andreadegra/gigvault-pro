"use client";

import React from "react";

export function LiveCueIcon({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      xmlns="http://w3.org"
      viewBox="0 0 64 64"
      fill="none"
      className={className}
    >
      <rect width="64" height="64" rx="16" fill="#18181B" />
      <path
        d="M32 8C20 8 12 16.5 12 27.5C12 40.5 25.5 52.5 32 56C38.5 52.5 52 40.5 52 27.5C52 16.5 44 8 32 8Z"
        fill="#10B981"
        fillOpacity="0.18"
        stroke="#34D399"
        strokeWidth="3.2"
      />
      <rect x="21" y="26" width="3.5" height="10" rx="1.75" fill="#34D399" />
      <rect x="27.25" y="19" width="3.5" height="22" rx="1.75" fill="#6EE7B7" />
      <rect x="33.5" y="22" width="3.5" height="16" rx="1.75" fill="#34D399" />
      <rect x="39.75" y="27" width="3.5" height="8" rx="1.75" fill="#FDE68A" />
    </svg>
  );
}

export function SplashScreen({ lang }: { lang: "it" | "en" }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-zinc-950 px-6 text-center">
      <div className="relative flex items-center justify-center">
        <div className="absolute h-28 w-28 rounded-full bg-emerald-400/20 animate-ping" />
        <div className="relative rounded-3xl border border-emerald-400/40 bg-zinc-900 p-4 shadow-2xl shadow-emerald-500/20 animate-bounce">
          <LiveCueIcon className="h-16 w-16" />
        </div>
      </div>

      <h1 className="mt-6 text-2xl font-black tracking-tight text-white">
        LiveCue <span className="text-emerald-400">PRO</span>
      </h1>
      <p className="mt-1 text-xs font-medium text-zinc-400">
        {lang === "it"
          ? "Preparazione strumentazione sul palco..."
          : "Preparing your stage rig..."}
      </p>

      <div className="mt-5 h-1.5 w-44 overflow-hidden rounded-full bg-zinc-800">
        <div className="h-full w-full origin-left animate-pulse rounded-full bg-gradient-to-r from-emerald-400 via-emerald-300 to-amber-200" />
      </div>
    </div>
  );
}
