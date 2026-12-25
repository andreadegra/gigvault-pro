"use client";

import React from "react";

interface IconProps {
  className?: string;
}

export function LiveCueIcon({ className = "h-8 w-8" }: IconProps) {
  return (
    <img
      src="/logo.png"
      alt="LiveCue PRO"
      className={`object-contain ${className}`}
    />
  );
}

interface SplashProps {
  lang?: "it" | "en";
}

export function SplashScreen({ lang = "it" }: SplashProps) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-zinc-950 text-white">
      <div className="flex flex-col items-center gap-4 animate-pulse">
        <img
          src="/logo.png"
          alt="LiveCue PRO"
          className="h-24 w-24 sm:h-28 sm:w-28 rounded-3xl object-contain shadow-2xl shadow-emerald-500/20"
        />
        <div className="text-center space-y-1">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            LiveCue <span className="text-emerald-400">PRO</span>
          </h1>
          <p className="text-xs font-bold uppercase tracking-widest text-zinc-400">
            {lang === "it"
              ? "Suite Live All-in-One • Pronta sul Palco"
              : "All-in-One Live Suite • Stage Ready"}
          </p>
        </div>
      </div>
    </div>
  );
}
