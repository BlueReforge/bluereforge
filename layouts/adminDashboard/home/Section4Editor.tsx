"use client";

import React, { useEffect, useRef, useState } from "react";
import { Image as ImageIcon, Layers, Sparkles, UploadCloud } from "lucide-react";
import { HudButton } from "../../../components/hudButton";
import { HudInput } from "../../../components/hudInput";
import {
    BackendOfflineError,
    fetchGamesCatalog,
    getIconifySvgUrl,
    publishSection,
    SECTION3_ICON_MAX_BYTES,
    slugifyGameName,
    uploadSection3Icon,
    uploadSectionImageWithProgress,
    type Section4Card,
    type Section4ContentData,
    type StudioGameOption,
    type UploadProgressState,
} from "../../../lib/studioApi";
import type { SectionEditorProps } from "../types";
import { IconPickerModal } from "./iconPickerModal";

const CARD_COUNT = 4;

function createEmptyCard(): Section4Card {
    return {
        title: "",
        subtitle: "",
        meta: "",
        gameSlug: "",
        imageSrc: "",
        iconType: "library",
        iconValue: "",
    };
}

function createEmptySection4(): Section4ContentData {
    return {
        eyebrow: "",
        headline: "",
        description: "",
        backgroundSrc: "",
        backgroundAlt: "",
        ctaLabel: "",
        ctaHref: "",
        cards: Array.from({ length: CARD_COUNT }, createEmptyCard),
    };
}

function normalizeSection4(raw: unknown): Section4ContentData {
    const empty = createEmptySection4();
    if (!raw || typeof raw !== "object") return empty;

    const obj = raw as Partial<Section4ContentData>;
    const rawCards = Array.isArray(obj.cards) ? obj.cards : [];

    return {
        eyebrow: typeof obj.eyebrow === "string" ? obj.eyebrow : "",
        headline: typeof obj.headline === "string" ? obj.headline : "",
        description: typeof obj.description === "string" ? obj.description : "",
        backgroundSrc: typeof obj.backgroundSrc === "string" ? obj.backgroundSrc : "",
        backgroundAlt: typeof obj.backgroundAlt === "string" ? obj.backgroundAlt : "",
        ctaLabel: typeof obj.ctaLabel === "string" ? obj.ctaLabel : "",
        ctaHref: typeof obj.ctaHref === "string" ? obj.ctaHref : "",
        cards: Array.from({ length: CARD_COUNT }, (_, i) => {
            const cur = rawCards[i] as Partial<Section4Card> | undefined;
            return {
                title: typeof cur?.title === "string" ? cur.title : "",
                subtitle: typeof cur?.subtitle === "string" ? cur.subtitle : "",
                meta: typeof cur?.meta === "string" ? cur.meta : "",
                gameSlug: typeof cur?.gameSlug === "string" ? cur.gameSlug : "",
                imageSrc: typeof cur?.imageSrc === "string" ? cur.imageSrc : "",
                iconType: cur?.iconType === "upload" ? "upload" : "library",
                iconValue: typeof cur?.iconValue === "string" ? cur.iconValue : "",
            };
        }),
    };
}

export const Section4Editor: React.FC<SectionEditorProps> = ({
                                                                 initialData,
                                                                 meta,
                                                                 onMetaChange,
                                                                 onBackendOffline,
                                                                 onSessionExpired,
                                                                 onError,
                                                             }) => {
    const [savedData, setSavedData] = useState<Section4ContentData>(() => normalizeSection4(initialData));
    const [draftData, setDraftData] = useState<Section4ContentData>(() => normalizeSection4(initialData));
    const [games, setGames] = useState<StudioGameOption[]>([]);

    const [bgUploading, setBgUploading] = useState(false);
    const [bgProgress, setBgProgress] = useState<UploadProgressState>({ percent: 0, status: "idle" });

    const [cardBgUploading, setCardBgUploading] = useState<number | null>(null);
    const [iconUploading, setIconUploading] = useState<number | null>(null);
    const [pickerIndex, setPickerIndex] = useState<number | null>(null);
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState<string | null>(null);

    const sectionBgInputRef = useRef<HTMLInputElement | null>(null);
    const cardBgRefs = useRef<(HTMLInputElement | null)[]>([]);
    const cardIconRefs = useRef<(HTMLInputElement | null)[]>([]);

    useEffect(() => {
        const normalized = normalizeSection4(initialData);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSavedData(normalized);
        setDraftData(normalized);
        setFeedback(null);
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

    const updateCard = (idx: number, patch: Partial<Section4Card>) => {
        setFeedback(null);
        setDraftData((prev) => ({
            ...prev,
            cards: prev.cards.map((c, i) => (i === idx ? { ...c, ...patch } : c)),
        }));
    };

    const isDirty = JSON.stringify(draftData) !== JSON.stringify(savedData);
    const isValid =
        draftData.headline.trim().length > 0 ||
        draftData.eyebrow.trim().length > 0 ||
        draftData.description.trim().length > 0 ||
        draftData.cards.some((c) => c.title.trim().length > 0 || c.subtitle.trim().length > 0);

    return (
        <section className="relative border border-cyan-400/25 bg-[#071521]/85 backdrop-blur-md p-4 sm:p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-400/15 pb-3 text-xs font-mono text-cyan-300">
                <span className="inline-flex items-center gap-2"><Layers size={14} />Universe Section • section4.json</span>
                <span className="text-slate-400 text-[11px]">MAJ : {meta.updatedAt ?? "jamais"} • {meta.updatedBy ?? "—"}</span>
            </div>

            {/* Section Backdrop Upload */}
            <div className="border border-cyan-400/20 bg-[#040b12] p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="h-14 w-24 shrink-0 border border-cyan-400/20 bg-zinc-950 overflow-hidden flex items-center justify-center">
                        {draftData.backgroundSrc ? (
                            <img src={draftData.backgroundSrc} alt="Backdrop Section 4" className="h-full w-full object-cover" />
                        ) : (
                            <ImageIcon size={18} className="text-slate-500" />
                        )}
                    </div>
                    <div className="min-w-0 text-xs">
                        <p className="font-mono text-slate-200 truncate">{draftData.backgroundSrc || "Aucun arrière-plan section"}</p>
                        <p className="text-[11px] text-slate-400">Optionnel • PNG, JPG, WEBP, GIF</p>
                    </div>
                </div>
                <HudButton
                    variant="normal"
                    size="sm"
                    loading={bgUploading}
                    leftIcon={<UploadCloud size={14} />}
                    onClick={() => sectionBgInputRef.current?.click()}
                >
                    Uploader fond
                </HudButton>
                <input
                    ref={sectionBgInputRef}
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,.gif,image/*"
                    className="hidden"
                    onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        setBgUploading(true);
                        onError(null);
                        try {
                            const uploaded = await uploadSectionImageWithProgress(file, setBgProgress);
                            setDraftData((p) => ({ ...p, backgroundSrc: uploaded.url }));
                            setFeedback(null);
                        } catch (err) {
                            if (err instanceof BackendOfflineError) return onBackendOffline();
                            const msg = err instanceof Error ? err.message : "Erreur upload fond.";
                            onError(msg);
                            setBgProgress({ percent: 100, status: "error", message: msg });
                            if (msg.includes("Session expirée")) onSessionExpired();
                        } finally {
                            setBgUploading(false);
                        }
                    }}
                />
            </div>
            {bgProgress.status !== "idle" && (
                <p className="text-[11px] font-mono text-cyan-300">{bgProgress.message} ({bgProgress.percent}%)</p>
            )}

            {/* Header Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <HudInput
                    label="Eyebrow"
                    value={draftData.eyebrow}
                    onChange={(e) => { setDraftData((p) => ({ ...p, eyebrow: e.target.value })); setFeedback(null); }}
                />
                <HudInput
                    required
                    label="Titre"
                    value={draftData.headline}
                    onChange={(e) => { setDraftData((p) => ({ ...p, headline: e.target.value })); setFeedback(null); }}
                />
            </div>

            <HudInput
                multiline
                rows={2}
                required
                label="Description"
                value={draftData.description}
                onChange={(e) => { setDraftData((p) => ({ ...p, description: e.target.value })); setFeedback(null); }}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <HudInput
                    label="Texte bouton (ex: notre technologie)"
                    value={draftData.ctaLabel}
                    onChange={(e) => { setDraftData((p) => ({ ...p, ctaLabel: e.target.value })); setFeedback(null); }}
                />
                <HudInput
                    label="Lien bouton (ex: /technology ou /games)"
                    value={draftData.ctaHref}
                    onChange={(e) => { setDraftData((p) => ({ ...p, ctaHref: e.target.value })); setFeedback(null); }}
                />
            </div>

            {/* 4 Cards */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {draftData.cards.map((card, idx) => {
                    const iconPreview =
                        card.iconType === "library"
                            ? getIconifySvgUrl(card.iconValue)
                            : card.iconValue;

                    return (
                        <article key={idx} className="border border-cyan-400/20 bg-[#040b12]/80 p-4 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-400/15 pb-2">
                                <span className="font-mono text-xs uppercase text-cyan-300">Carte 0{idx + 1}</span>
                                <div className="flex items-center gap-2">
                                    <div className="flex h-8 w-8 items-center justify-center border border-cyan-400/25 bg-[#071521]">
                                        {iconPreview ? (
                                            <img
                                                src={iconPreview}
                                                alt={card.title}
                                                className={`h-5 w-5 ${card.iconType === "library" ? "invert" : "object-cover"}`}
                                            />
                                        ) : (
                                            <span className="font-mono text-[10px] text-slate-500">—</span>
                                        )}
                                    </div>
                                    <HudButton variant="normal" size="sm" leftIcon={<Sparkles size={13} />} onClick={() => setPickerIndex(idx)}>
                                        Icône
                                    </HudButton>
                                    <HudButton
                                        variant="normal"
                                        size="sm"
                                        loading={iconUploading === idx}
                                        leftIcon={<UploadCloud size={13} />}
                                        onClick={() => cardIconRefs.current[idx]?.click()}
                                    >
                                        Icône ≤ 10 Mo
                                    </HudButton>
                                    <input
                                        ref={(el) => { cardIconRefs.current[idx] = el; }}
                                        type="file"
                                        accept=".png,.jpg,.jpeg,.webp,.gif,.svg,image/*"
                                        className="hidden"
                                        onChange={async (e) => {
                                            const file = e.target.files?.[0];
                                            e.target.value = "";
                                            if (!file) return;
                                            if (file.size > SECTION3_ICON_MAX_BYTES) {
                                                onError("L'icône ne doit pas dépasser 10 Mo.");
                                                return;
                                            }
                                            setIconUploading(idx);
                                            onError(null);
                                            try {
                                                const uploaded = await uploadSection3Icon(file);
                                                updateCard(idx, { iconType: "upload", iconValue: uploaded.url });
                                            } catch (err) {
                                                if (err instanceof BackendOfflineError) return onBackendOffline();
                                                const msg = err instanceof Error ? err.message : "Erreur upload icône.";
                                                onError(msg);
                                                if (msg.includes("Session expirée")) onSessionExpired();
                                            } finally {
                                                setIconUploading(null);
                                            }
                                        }}
                                    />
                                </div>
                            </div>

                            {/* Card Background Image */}
                            <div className="border border-cyan-400/15 bg-[#071521]/70 p-2.5 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="h-10 w-16 shrink-0 border border-cyan-400/20 bg-zinc-950 overflow-hidden">
                                        {card.imageSrc && (
                                            <img src={card.imageSrc} alt={card.title} className="h-full w-full object-cover" />
                                        )}
                                    </div>
                                    <span className="truncate font-mono text-[11px] text-slate-300">
                                        {card.imageSrc || "Aucun fond de carte"}
                                    </span>
                                </div>
                                <HudButton
                                    variant="normal"
                                    size="sm"
                                    loading={cardBgUploading === idx}
                                    onClick={() => cardBgRefs.current[idx]?.click()}
                                >
                                    Fond carte
                                </HudButton>
                                <input
                                    ref={(el) => { cardBgRefs.current[idx] = el; }}
                                    type="file"
                                    accept=".png,.jpg,.jpeg,.webp,.gif,image/*"
                                    className="hidden"
                                    onChange={async (e) => {
                                        const file = e.target.files?.[0];
                                        e.target.value = "";
                                        if (!file) return;
                                        setCardBgUploading(idx);
                                        onError(null);
                                        try {
                                            const uploaded = await uploadSectionImageWithProgress(file, () => {});
                                            updateCard(idx, { imageSrc: uploaded.url });
                                        } catch (err) {
                                            if (err instanceof BackendOfflineError) return onBackendOffline();
                                            const msg = err instanceof Error ? err.message : "Erreur upload fond carte.";
                                            onError(msg);
                                            if (msg.includes("Session expirée")) onSessionExpired();
                                        } finally {
                                            setCardBgUploading(null);
                                        }
                                    }}
                                />
                            </div>

                            <HudInput
                                required
                                label="Titre de la carte"
                                value={card.title}
                                onChange={(e) => updateCard(idx, { title: e.target.value })}
                            />
                            <HudInput
                                multiline
                                rows={2}
                                required
                                label="Description"
                                value={card.subtitle}
                                onChange={(e) => updateCard(idx, { subtitle: e.target.value })}
                            />

                            {/* Game Select -> /games/<gameSlug> */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <label className="flex flex-col gap-1.5 text-xs font-mono">
                                    <span className="uppercase tracking-wider text-slate-300">Jeu lié (/games/...)</span>
                                    <select
                                        value={card.gameSlug}
                                        onChange={(e) => updateCard(idx, { gameSlug: e.target.value })}
                                        className="border border-cyan-400/25 bg-[#071521] px-3 py-2 text-slate-100"
                                    >
                                        <option value="">Sélectionner un jeu</option>
                                        {games.map((g) => (
                                            <option key={g.slug} value={g.slug}>
                                                {g.title} ({g.slug})
                                            </option>
                                        ))}
                                        {card.gameSlug && !games.some((g) => g.slug === card.gameSlug) && (
                                            <option value={card.gameSlug}>{card.gameSlug}</option>
                                        )}
                                    </select>
                                    <span className="text-[11px] text-cyan-300">
                                        Lien : {card.gameSlug ? `/games/${slugifyGameName(card.gameSlug)}` : "—"}
                                    </span>
                                </label>

                                <HudInput
                                    label="Meta (optionnel, ex: 2024)"
                                    value={card.meta ?? ""}
                                    onChange={(e) => updateCard(idx, { meta: e.target.value })}
                                />
                            </div>
                        </article>
                    );
                })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-cyan-400/15">
                <span className="text-xs font-mono text-emerald-300">{feedback ?? "Synchronisé avec section4.json"}</span>
                <HudButton
                    variant={isDirty && isValid ? "success" : "normal"}
                    size="lg"
                    disabled={!isDirty || !isValid || bgUploading || cardBgUploading !== null || iconUploading !== null}
                    loading={saving}
                    onClick={async () => {
                        setSaving(true);
                        onError(null);
                        try {
                            const cleaned: Section4ContentData = {
                                ...draftData,
                                eyebrow: draftData.eyebrow.trim(),
                                headline: draftData.headline.trim(),
                                ctaLabel: draftData.ctaLabel.trim(),
                                ctaHref: draftData.ctaHref.trim(),
                                cards: draftData.cards.map((c) => ({
                                    ...c,
                                    gameSlug: c.gameSlug.trim() ? slugifyGameName(c.gameSlug) : "",
                                })),
                            };
                            const doc = await publishSection("section4", cleaned);
                            setSavedData(cleaned);
                            setDraftData(cleaned);
                            onMetaChange({ updatedAt: doc.updatedAt ?? null, updatedBy: doc.updatedBy ?? null });
                            setFeedback("Section4 mise à jour.");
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

            <IconPickerModal
                open={pickerIndex !== null}
                value={pickerIndex !== null ? draftData.cards[pickerIndex]?.iconValue ?? "" : ""}
                onSelect={(iconName) => {
                    if (pickerIndex !== null) {
                        updateCard(pickerIndex, { iconType: "library", iconValue: iconName });
                    }
                }}
                onClose={() => setPickerIndex(null)}
            />
        </section>
    );
};