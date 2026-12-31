"use client";

import React, { useEffect, useState } from "react";
import { Image as ImageIcon, Layers } from "lucide-react";
import { HudButton } from "../../../components/hudButton";
import { HudInput } from "../../../components/hudInput";
import {
    BackendOfflineError,
    fetchGamesCatalog,
    publishSection,
    slugifyGameName,
    type PlatformKey,
    type Section1ContentData,
    type Section1Slide,
    type StudioGameOption,
} from "../../../lib/studioApi";
import type { SectionEditorProps } from "../types";

export interface Section1EditorProps extends SectionEditorProps {
    onNavigateToGamesTab?: () => void;
}

const SLOT_IDS = ["01", "02", "03", "04"] as const;

const PLATFORM_LABELS: Record<PlatformKey, string> = {
    pc: "PC",
    playstation: "PlayStation",
    xbox: "Xbox",
    switch: "Switch",
    android: "Android",
    ios: "iOS",
};

function createEmptySection1(): Section1ContentData {
    return {
        sectionLabel: "",
        slides: SLOT_IDS.map((id) => ({
            id,
            eyebrow: "",
            title: "",
            genre: "",
            platforms: [],
            release: "",
            backgroundSrc: "",
            backgroundAlt: "",
            gameSlug: "",
        })),
    };
}

function normalizeSection1(raw: unknown): Section1ContentData {
    const empty = createEmptySection1();
    if (!raw || typeof raw !== "object") return empty;
    const obj = raw as Partial<Section1ContentData>;
    const rawSlides = Array.isArray(obj.slides) ? obj.slides : [];
    return {
        sectionLabel: typeof obj.sectionLabel === "string" ? obj.sectionLabel : "",
        slides: SLOT_IDS.map((slotId, idx) => {
            const cur = rawSlides[idx] as Partial<Section1Slide> | undefined;
            const platforms = Array.isArray(cur?.platforms)
                ? cur.platforms.filter((p): p is PlatformKey => p in PLATFORM_LABELS)
                : [];
            return {
                id: typeof cur?.id === "string" && cur.id.trim() ? cur.id : slotId,
                eyebrow: typeof cur?.eyebrow === "string" ? cur.eyebrow : "",
                title: typeof cur?.title === "string" ? cur.title : "",
                genre: typeof cur?.genre === "string" ? cur.genre : "",
                platforms,
                release: typeof cur?.release === "string" ? cur.release : "",
                backgroundSrc: typeof cur?.backgroundSrc === "string" ? cur.backgroundSrc : "",
                backgroundAlt: typeof cur?.backgroundAlt === "string" ? cur.backgroundAlt : "",
                gameSlug: typeof cur?.gameSlug === "string" ? cur.gameSlug : "",
            };
        }),
    };
}

export const Section1Editor: React.FC<Section1EditorProps> = ({
                                                                  initialData,
                                                                  meta,
                                                                  onMetaChange,
                                                                  onBackendOffline,
                                                                  onSessionExpired,
                                                                  onError,
                                                                  onNavigateToGamesTab,
                                                              }) => {
    const [savedData, setSavedData] = useState<Section1ContentData>(() => normalizeSection1(initialData));
    const [draftData, setDraftData] = useState<Section1ContentData>(() => normalizeSection1(initialData));
    const [games, setGames] = useState<StudioGameOption[]>([]);
    const [savingHeader, setSavingHeader] = useState(false);
    const [headerFeedback, setHeaderFeedback] = useState<string | null>(null);

    useEffect(() => {
        const normalized = normalizeSection1(initialData);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSavedData(normalized);
        setDraftData(normalized);
        setHeaderFeedback(null);
    }, [initialData]);

    useEffect(() => {
        let active = true;
        void fetchGamesCatalog().then((list) => {
            if (active) setGames(list);
        });
        return () => {
            active = false;
        };
    }, []);

    const headerDirty = draftData.sectionLabel.trim() !== savedData.sectionLabel.trim();

    const saveHeader = async () => {
        setSavingHeader(true);
        onError(null);
        try {
            const nextPayload: Section1ContentData = {
                ...savedData,
                sectionLabel: draftData.sectionLabel.trim(),
            };
            const doc = await publishSection("section1", nextPayload);
            setSavedData(nextPayload);
            setDraftData(nextPayload);
            onMetaChange({ updatedAt: doc.updatedAt ?? null, updatedBy: doc.updatedBy ?? null });
            setHeaderFeedback("Eyebrow mis à jour.");
        } catch (err) {
            if (err instanceof BackendOfflineError) return onBackendOffline();
            const msg = err instanceof Error ? err.message : "Erreur de publication.";
            onError(msg);
            if (msg.includes("Session expirée")) onSessionExpired();
        } finally {
            setSavingHeader(false);
        }
    };

    return (
        <section className="space-y-5">
            <div className="relative border border-cyan-400/25 bg-[#071521]/85 backdrop-blur-md px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-cyan-300">
                <span className="inline-flex items-center gap-2"><Layers size={14} />Slider Section • section1.json (4 Carousels • Lecture seule)</span>
                <span className="text-slate-400 text-[11px]">MAJ : {meta.updatedAt ?? "jamais"} • {meta.updatedBy ?? "—"}</span>
            </div>

            <div className="relative border border-cyan-400/25 bg-[#071521]/85 backdrop-blur-md p-4 sm:p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div className="flex-1">
                    <HudInput
                        label="Eyebrow (en-tête de section)"
                        value={draftData.sectionLabel}
                        onChange={(e) => {
                            const v = e.target.value;
                            setHeaderFeedback(null);
                            setDraftData((prev) => ({ ...prev, sectionLabel: v }));
                        }}
                    />
                </div>
                <div className="flex items-center gap-3">
                    {headerFeedback && <span className="text-xs font-mono text-emerald-300">{headerFeedback}</span>}
                    <HudButton
                        variant={headerDirty ? "success" : "normal"}
                        size="md"
                        disabled={!headerDirty || savingHeader}
                        loading={savingHeader}
                        onClick={() => void saveHeader()}
                    >
                        Enregistrer l&apos;eyebrow
                    </HudButton>
                </div>
            </div>

            <div className="relative border border-amber-400/30 bg-[#071521]/85 backdrop-blur-md px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono">
                <p className="text-amber-200/90">
                    Les 4 carrousels affichent automatiquement les <span className="text-cyan-300">4 derniers jeux créés</span> dans l&apos;onglet <span className="text-cyan-300">Jeux</span>. L&apos;édition directe des cartes est désactivée ici.
                </p>
                {onNavigateToGamesTab && (
                    <HudButton
                        variant="normal"
                        size="sm"
                        onClick={onNavigateToGamesTab}
                        className="shrink-0"
                    >
                        Gérer les jeux
                    </HudButton>
                )}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                {draftData.slides.slice(0, 4).map((slide, idx) => {
                    const normalizedSlug = slide.gameSlug?.trim() ? slugifyGameName(slide.gameSlug) : "";
                    const linkedGame = games.find((g) => g.slug === slide.gameSlug);
                    const isEmpty = !slide.title.trim() && !slide.backgroundSrc.trim();

                    return (
                        <article
                            key={slide.id}
                            aria-disabled="true"
                            className="relative border border-cyan-400/20 bg-[#040b12]/90 p-4 sm:p-5 flex flex-col justify-between gap-4 opacity-90 select-none"
                        >
                            <span className="pointer-events-none absolute top-0 left-0 h-2.5 w-2.5 border-t-2 border-l-2 border-cyan-400/60" />
                            <span className="pointer-events-none absolute bottom-0 right-0 h-2.5 w-2.5 border-b-2 border-r-2 border-cyan-400/60" />

                            <div className="space-y-4">
                                <div className="flex items-center justify-between border-b border-cyan-400/15 pb-2.5">
                                    <span className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-300">
                                        Carousel {slide.id} • Slot #{idx + 1}
                                    </span>
                                    <span className="font-mono text-[10px] uppercase tracking-wider text-amber-300/90">
                                        Auto-sync Jeux
                                    </span>
                                </div>

                                <div className="border border-cyan-400/15 bg-[#071521]/60 p-3 flex items-center gap-3">
                                    <div className="h-16 w-28 shrink-0 border border-white/10 bg-zinc-950 overflow-hidden flex items-center justify-center">
                                        {slide.backgroundSrc ? (
                                            <img
                                                src={slide.backgroundSrc}
                                                alt={slide.backgroundAlt || slide.title || `Carousel ${slide.id}`}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <ImageIcon size={18} className="text-slate-500" />
                                        )}
                                    </div>
                                    <div className="min-w-0 flex-1 space-y-1 text-xs">
                                        <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                                            {slide.genre || "Genre non défini"} • {slide.release || "Date —"}
                                        </p>
                                        <h3 className="text-sm font-medium text-white truncate">
                                            {linkedGame?.title || slide.title || "Aucun jeu assigné à ce slot"}
                                        </h3>
                                        <p className="font-mono text-[11px] text-cyan-300/90 truncate">
                                            {normalizedSlug ? `/games/${normalizedSlug}` : "/games"}
                                        </p>
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                                        Plateformes synchronisées
                                    </span>
                                    <div className="flex flex-wrap gap-2">
                                        {slide.platforms.length > 0 ? (
                                            slide.platforms.map((pKey) => (
                                                <span
                                                    key={pKey}
                                                    className="border border-cyan-400/25 bg-cyan-400/10 px-2.5 py-1 text-[11px] font-mono uppercase text-cyan-200"
                                                >
                                                    {PLATFORM_LABELS[pKey]}
                                                </span>
                                            ))
                                        ) : (
                                            <span className="text-[11px] font-mono text-slate-500">Aucune</span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="pt-3 border-t border-cyan-400/15 flex items-center justify-between gap-3 text-[11px] font-mono">
                                <span className={isEmpty ? "text-slate-500" : "text-emerald-300/90"}>
                                    {isEmpty ? "Slot vide (ajoutez un jeu dans /games)" : "Synchronisé depuis Jeux"}
                                </span>
                                <span className="text-slate-400">Lecture seule</span>
                            </div>
                        </article>
                    );
                })}
            </div>
        </section>
    );
};