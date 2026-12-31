"use client";

import React from "react";
import type { SectionKey } from "../../../lib/studioApi";

export const SectionPlaceholder: React.FC<{ section: SectionKey }> = ({ section }) => (
    <section className="relative border border-cyan-400/25 bg-[#071521]/85 backdrop-blur-md p-6 text-xs font-mono text-slate-300">
        Prêt pour la configuration des champs de <span className="text-cyan-300">{section}.json</span>.
    </section>
);