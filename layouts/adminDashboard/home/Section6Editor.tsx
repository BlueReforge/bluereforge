"use client";

import React, { useEffect, useState } from "react";
import { ArrowUpRight, Lock, Newspaper } from "lucide-react";
import { HudButton } from "../../../components/hudButton";
import { HudInput } from "../../../components/hudInput";
import {
    BackendOfflineError,
    extractLatestNewsArticles,
    fetchSection,
    publishSection,
    type NewsArticleItem,
    type Section6ContentData,
} from "../../../lib/studioApi";
import type { SectionEditorProps } from "../types";

function createEmptySection6(): Section6ContentData {
    return {
        eyebrow: "",
        headline: "",
        ctaLabel: "",
        ctaHref: "",
        quoteText: "",
        quoteAuthor: "",
        articles: [],
    };
}

function normalizeSection6(raw: unknown): Section6ContentData {
    const empty = createEmptySection6();
    if (!raw || typeof raw !== "object") return empty;
    const obj = raw as Partial<Section6ContentData>;

    return {
        eyebrow: typeof obj.eyebrow === "string" ? obj.eyebrow : "",
        headline: typeof obj.headline === "string" ? obj.headline : "",
        ctaLabel: typeof obj.ctaLabel === "string" ? obj.ctaLabel : "",
        ctaHref: typeof obj.ctaHref === "string" ? obj.ctaHref : "",
        quoteText: typeof obj.quoteText === "string" ? obj.quoteText : "",
        quoteAuthor: typeof obj.quoteAuthor === "string" ? obj.quoteAuthor : "",
        articles: extractLatestNewsArticles(obj.articles, 3),
    };
}

export interface Section6EditorProps extends SectionEditorProps {
    onNavigateToNewsTab?: () => void;
}

export const Section6Editor: React.FC<Section6EditorProps> = ({
                                                                  initialData,
                                                                  meta,
                                                                  onMetaChange,
                                                                  onBackendOffline,
                                                                  onSessionExpired,
                                                                  onError,
                                                                  onNavigateToNewsTab,
                                                              }) => {
    const [savedData, setSavedData] = useState<Section6ContentData>(() => normalizeSection6(initialData));
    const [draftData, setDraftData] = useState<Section6ContentData>(() => normalizeSection6(initialData));
    const [latestNews, setLatestNews] = useState<NewsArticleItem[]>(() =>
        normalizeSection6(initialData).articles ?? []
    );
    const [totalNewsCount, setTotalNewsCount] = useState<number>(0);
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState<string | null>(null);

    useEffect(() => {
        const normalized = normalizeSection6(initialData);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSavedData(normalized);
        setDraftData(normalized);
        setFeedback(null);
    }, [initialData]);

    useEffect(() => {
        let active = true;
        (async () => {
            try {
                const doc = await fetchSection<unknown>("news");
                if (!active) return;
                const rawList = Array.isArray(doc.items)
                    ? doc.items
                    : Array.isArray(doc.data)
                        ? doc.data
                        : [];
                setTotalNewsCount(rawList.length);
                const latest = extractLatestNewsArticles(doc.items ?? doc.data, 3);
                if (latest.length > 0) setLatestNews(latest);
            } catch {
                // Keep cached articles from section6 if news endpoint is offline
            }
        })();
        return () => {
            active = false;
        };
    }, []);

    const normalizedDraft: Section6ContentData = {
        eyebrow: draftData.eyebrow.trim(),
        headline: draftData.headline.trim(),
        ctaLabel: draftData.ctaLabel.trim(),
        ctaHref: draftData.ctaHref.trim(),
        quoteText: draftData.quoteText.trim(),
        quoteAuthor: draftData.quoteAuthor.trim(),
        articles: latestNews,
    };

    const savedComparable = {
        eyebrow: savedData.eyebrow,
        headline: savedData.headline,
        ctaLabel: savedData.ctaLabel,
        ctaHref: savedData.ctaHref,
        quoteText: savedData.quoteText,
        quoteAuthor: savedData.quoteAuthor,
    };
    const draftComparable = {
        eyebrow: normalizedDraft.eyebrow,
        headline: normalizedDraft.headline,
        ctaLabel: normalizedDraft.ctaLabel,
        ctaHref: normalizedDraft.ctaHref,
        quoteText: normalizedDraft.quoteText,
        quoteAuthor: normalizedDraft.quoteAuthor,
    };

    const isDirty = JSON.stringify(draftComparable) !== JSON.stringify(savedComparable);
    const isValid =
        normalizedDraft.eyebrow.length > 0 ||
        normalizedDraft.headline.length > 0 ||
        normalizedDraft.quoteText.length > 0;

    return (
        <section className="relative border border-cyan-400/25 bg-[#071521]/85 backdrop-blur-md p-4 sm:p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-400/15 pb-3 text-xs font-mono text-cyan-300">
                <span className="inline-flex items-center gap-2">
                    <Newspaper size={14} />News Section • section6.json
                </span>
                <span className="text-slate-400 text-[11px]">
                    MAJ : {meta.updatedAt ?? "jamais"} • {meta.updatedBy ?? "—"}
                </span>
            </div>

            {/* Header & Editorial Copy */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <HudInput
                    label="Eyebrow"
                    value={draftData.eyebrow}
                    onChange={(e) => {
                        const v = e.target.value;
                        setDraftData((p) => ({ ...p, eyebrow: v }));
                        setFeedback(null);
                    }}
                />
                <HudInput
                    label="Titre"
                    value={draftData.headline}
                    onChange={(e) => {
                        const v = e.target.value;
                        setDraftData((p) => ({ ...p, headline: v }));
                        setFeedback(null);
                    }}
                />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <HudInput
                    label="Texte bouton"
                    value={draftData.ctaLabel}
                    onChange={(e) => {
                        const v = e.target.value;
                        setDraftData((p) => ({ ...p, ctaLabel: v }));
                        setFeedback(null);
                    }}
                />
                <HudInput
                    label="Lien bouton (ex: /news)"
                    value={draftData.ctaHref}
                    onChange={(e) => {
                        const v = e.target.value;
                        setDraftData((p) => ({ ...p, ctaHref: v }));
                        setFeedback(null);
                    }}
                />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                    <HudInput
                        multiline
                        rows={2}
                        label="Citation studio"
                        className={"h-25"}
                        value={draftData.quoteText}
                        onChange={(e) => {
                            const v = e.target.value;
                            setDraftData((p) => ({ ...p, quoteText: v }));
                            setFeedback(null);
                        }}
                    />
                </div>
                <HudInput
                    label="Auteur"
                    value={draftData.quoteAuthor}
                    onChange={(e) => {
                        const v = e.target.value;
                        setDraftData((p) => ({ ...p, quoteAuthor: v }));
                        setFeedback(null);
                    }}
                />
            </div>

            {/* Spectator-Only Latest 3 News Cards */}
            <div className="border border-cyan-400/20 bg-[#040b12]/90 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cyan-400/15 pb-3">
                    <div className="space-y-0.5">
                        <p className="inline-flex items-center gap-2 font-mono text-xs uppercase text-amber-300">
                            <Lock size={13} />
                            Aperçu spectateur (lecture seule — 3 plus récentes)
                        </p>
                        <p className="text-[11px] text-slate-400">
                            Synchronisé automatiquement avec l&apos;onglet Actualités
                            {totalNewsCount > 0 ? ` (${Math.min(3, totalNewsCount)}/${totalNewsCount} affichées)` : ""}.
                            Modifiez les articles depuis l&apos;onglet Actualités.
                        </p>
                    </div>
                    {onNavigateToNewsTab && (
                        <HudButton
                            variant="normal"
                            size="sm"
                            rightIcon={<ArrowUpRight size={13} />}
                            onClick={onNavigateToNewsTab}
                        >
                            Ouvrir Actualités
                        </HudButton>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {latestNews.length > 0 ? (
                        latestNews.slice(0, 3).map((article, idx) => (
                            <article
                                key={article.id ?? article.href ?? idx}
                                aria-disabled="true"
                                className="relative flex min-h-48 flex-col justify-end overflow-hidden border border-foreground/15 bg-zinc-950 p-4 opacity-85 select-none pointer-events-none"
                            >
                                {article.imageSrc && (
                                    <img
                                        src={article.imageSrc}
                                        alt={article.imageAlt ?? article.title}
                                        className="absolute inset-0 h-full w-full object-cover opacity-55"
                                    />
                                )}
                                <div className="absolute inset-0 bg-linear-to-t from-zinc-950 via-zinc-950/70 to-zinc-950/20" />
                                <div className="relative z-10 space-y-1.5">
                                    <span className="inline-flex items-center gap-1 rounded border border-white/15 bg-black/60 px-1.5 py-0.5 font-mono text-[9px] uppercase text-slate-300">
                                        <Lock size={10} /> #{idx + 1}
                                    </span>
                                    <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-400">
                                        {article.date || "—"}
                                    </p>
                                    <h4 className="text-sm font-normal leading-snug text-white line-clamp-2">
                                        {article.title}
                                    </h4>
                                </div>
                            </article>
                        ))
                    ) : (
                        <div className="md:col-span-3 border border-dashed border-cyan-400/20 p-6 text-center font-mono text-xs text-slate-400">
                            Aucun article trouvé dans la section Actualités.
                        </div>
                    )}
                </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-cyan-400/15">
                <span className="text-xs font-mono text-emerald-300">
                    {feedback ?? "Synchronisé avec section6.json"}
                </span>
                <HudButton
                    variant={isDirty && isValid ? "success" : "normal"}
                    size="lg"
                    disabled={!isDirty || !isValid}
                    loading={saving}
                    onClick={async () => {
                        setSaving(true);
                        onError(null);
                        try {
                            const doc = await publishSection("section6", normalizedDraft);
                            setSavedData(normalizedDraft);
                            setDraftData(normalizedDraft);
                            onMetaChange({
                                updatedAt: doc.updatedAt ?? null,
                                updatedBy: doc.updatedBy ?? null,
                            });
                            setFeedback("Section6 mise à jour.");
                        } catch (err) {
                            if (err instanceof BackendOfflineError) return onBackendOffline();
                            const msg = err instanceof Error ? err.message : "Erreur de publication.";
                            onError(msg);
                            if (msg.includes("Session expirée")) onSessionExpired();
                        } finally {
                            setSaving(false);
                        }
                    }}
                >
                    Mettre à jour
                </HudButton>
            </div>
        </section>
    );
};