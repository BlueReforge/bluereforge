"use client";

import React, { useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import { getIconifySvgUrl } from "../../../lib/studioApi";

interface IconPickerModalProps {
    open: boolean;
    value: string;
    onSelect: (iconName: string) => void;
    onClose: () => void;
}

const CATEGORIES: { id: string; label: string; query: string; fallback: string[] }[] = [
    {
        id: "gaming",
        label: "Gaming & RPG",
        query: "sword",
        fallback: ["lucide:swords", "lucide:gamepad-2", "lucide:trophy", "lucide:crown", "lucide:flame", "lucide:sparkles"],
    },
    {
        id: "worlds",
        label: "Mondes & Nature",
        query: "compass",
        fallback: ["lucide:compass", "lucide:globe", "lucide:mountain", "lucide:map", "lucide:trees", "lucide:sun"],
    },
    {
        id: "tech",
        label: "Tech & UI",
        query: "cpu",
        fallback: ["lucide:cpu", "lucide:layers", "lucide:zap", "lucide:code-2", "lucide:terminal", "lucide:database"],
    },
    {
        id: "social",
        label: "Équipe & Sécurité",
        query: "shield",
        fallback: ["lucide:users", "lucide:shield-check", "lucide:heart", "lucide:user-check", "lucide:lock", "lucide:award"],
    },
];

const LIBRARIES = ["lucide", "tabler", "mdi", "game-icons"] as const;

export const IconPickerModal: React.FC<IconPickerModalProps> = ({
                                                                    open,
                                                                    value,
                                                                    onSelect,
                                                                    onClose,
                                                                }) => {
    const [categoryId, setCategoryId] = useState<string>("gaming");
    const [prefix, setPrefix] = useState<string>("lucide");
    const [search, setSearch] = useState("");
    const [icons, setIcons] = useState<string[]>(CATEGORIES[0].fallback);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!open) return;
        let cancelled = false;
        const cat = CATEGORIES.find((c) => c.id === categoryId) ?? CATEGORIES[0];
        const term = (search.trim() || cat.query);

        // eslint-disable-next-line react-hooks/set-state-in-effect
        setLoading(true);
        const url = `https://api.iconify.design/search?query=${encodeURIComponent(term)}&prefix=${encodeURIComponent(prefix)}&limit=48`;

        fetch(url)
            .then((r) => (r.ok ? r.json() : Promise.reject()))
            .then((data: { icons?: string[] }) => {
                if (cancelled) return;
                if (Array.isArray(data.icons) && data.icons.length > 0) {
                    setIcons(data.icons);
                } else {
                    setIcons(cat.fallback);
                }
            })
            .catch(() => {
                if (!cancelled) setIcons(cat.fallback);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [open, categoryId, prefix, search]);

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
            <div className="w-full max-w-2xl border border-cyan-400/30 bg-[#071521] text-slate-100 shadow-2xl">
                <div className="flex items-center justify-between border-b border-cyan-400/20 px-4 py-3">
                    <span className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-300">
                        Choisir une icône (Iconify API)
                    </span>
                    <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-white cursor-pointer" aria-label="Fermer">
                        <X size={16} />
                    </button>
                </div>

                <div className="space-y-3 p-4">
                    {/* Categories */}
                    <div className="flex flex-wrap gap-1.5">
                        {CATEGORIES.map((cat) => (
                            <button
                                key={cat.id}
                                type="button"
                                onClick={() => { setCategoryId(cat.id); setSearch(""); }}
                                className={`border px-2.5 py-1 text-xs font-mono cursor-pointer ${
                                    categoryId === cat.id
                                        ? "border-cyan-400 bg-cyan-400/15 text-cyan-200"
                                        : "border-cyan-400/20 bg-[#040b12] text-slate-400 hover:text-slate-200"
                                }`}
                            >
                                {cat.label}
                            </button>
                        ))}
                    </div>

                    {/* Library filter + search */}
                    <div className="flex flex-col sm:flex-row gap-2">
                        <select
                            value={prefix}
                            onChange={(e) => setPrefix(e.target.value)}
                            className="border border-cyan-400/25 bg-[#040b12] px-3 py-2 text-xs font-mono text-slate-100"
                        >
                            {LIBRARIES.map((lib) => (
                                <option key={lib} value={lib}>{lib}</option>
                            ))}
                        </select>
                        <div className="relative flex-1">
                            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Rechercher une icône (ex: sword, shield, spark)..."
                                className="w-full border border-cyan-400/25 bg-[#040b12] pl-9 pr-3 py-2 text-xs font-mono text-slate-100"
                            />
                        </div>
                    </div>

                    {/* Emoji-menu grid */}
                    <div className="grid max-h-72 grid-cols-6 sm:grid-cols-8 gap-2 overflow-y-auto border border-cyan-400/15 bg-[#040b12] p-3">
                        {loading ? (
                            <span className="col-span-full py-8 text-center text-xs font-mono text-cyan-300">Chargement...</span>
                        ) : (
                            icons.map((name) => {
                                const active = value === name;
                                return (
                                    <button
                                        key={name}
                                        type="button"
                                        title={name}
                                        onClick={() => { onSelect(name); onClose(); }}
                                        className={`flex h-12 w-full items-center justify-center border transition-colors cursor-pointer ${
                                            active
                                                ? "border-cyan-400 bg-cyan-400/20"
                                                : "border-cyan-400/10 bg-[#071521] hover:border-cyan-400/50"
                                        }`}
                                    >
                                        <img
                                            src={getIconifySvgUrl(name)}
                                            alt={name}
                                            loading="lazy"
                                            className="h-6 w-6 invert opacity-90"
                                        />
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};