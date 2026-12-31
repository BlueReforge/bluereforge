"use client";

import React from "react";

export const HudSkeletonCard: React.FC<{ className?: string; lines?: number }> = ({className = "", lines = 3,}) => (
    <div className={`relative overflow-hidden border border-cyan-400/20 bg-[#071521]/80 p-5 ${className}`}>
        <span className="pointer-events-none absolute top-0 left-0 h-2.5 w-2.5 border-t-2 border-l-2 border-cyan-400/70" />
        <span className="pointer-events-none absolute bottom-0 right-0 h-2.5 w-2.5 border-b-2 border-r-2 border-cyan-400/70" />
        <div className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-cyan-300/15 to-transparent" style={{ animation: "hudSweep 1.15s ease-in-out infinite" }}/>
        <div className="space-y-3">
            <div className="h-3 w-28 bg-cyan-400/15" />
            {Array.from({ length: lines }).map((_, idx) => (
                <div key={idx} className={`h-4 bg-slate-700/45 ${idx === lines - 1 ? "w-2/3" : "w-full"}`}/>
            ))}
        </div>
    </div>
);