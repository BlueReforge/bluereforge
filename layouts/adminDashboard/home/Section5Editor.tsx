"use client";

import React, { useEffect, useRef, useState } from "react";
import { Image as ImageIcon, Layers, Sparkles, UploadCloud } from "lucide-react";
import { HudButton } from "../../../components/hudButton";
import { HudInput } from "../../../components/hudInput";
import {
    BackendOfflineError,
    getIconifySvgUrl,
    publishSection,
    SECTION3_ICON_MAX_BYTES,
    uploadSection3Icon,
    uploadSectionImageWithProgress,
    type Section5ContentData,
    type Section5TechItem,
    type UploadProgressState,
} from "../../../lib/studioApi";
import type { SectionEditorProps } from "../types";
import { IconPickerModal } from "./iconPickerModal";

const ITEM_COUNT = 4;

function createEmptyTechItem(): Section5TechItem {
    return {
        title: "",
        subtitle: "",
        iconType: "library",
        iconValue: "",
    };
}

function createEmptySection5(): Section5ContentData {
    return {
        eyebrow: "",
        headlineLines: [],
        description: "",
        backgroundSrc: "",
        backgroundAlt: "",
        ctaLabel: "",
        ctaHref: "",
        items: Array.from({ length: ITEM_COUNT }, createEmptyTechItem),
    };
}

function normalizeSection5(raw: unknown): Section5ContentData {
    const empty = createEmptySection5();
    if (!raw || typeof raw !== "object") return empty;

    const obj = raw as Partial<Section5ContentData>;
    const rawItems = Array.isArray(obj.items) ? obj.items : [];

    return {
        eyebrow: typeof obj.eyebrow === "string" ? obj.eyebrow : "",
        headlineLines: Array.isArray(obj.headlineLines) ? obj.headlineLines.map(String) : [],
        description: typeof obj.description === "string" ? obj.description : "",
        backgroundSrc: typeof obj.backgroundSrc === "string" ? obj.backgroundSrc : "",
        backgroundAlt: typeof obj.backgroundAlt === "string" ? obj.backgroundAlt : "",
        ctaLabel: typeof obj.ctaLabel === "string" ? obj.ctaLabel : "",
        ctaHref: typeof obj.ctaHref === "string" ? obj.ctaHref : "",
        items: Array.from({ length: ITEM_COUNT }, (_, i) => {
            const cur = rawItems[i] as Partial<Section5TechItem> | undefined;
            return {
                title: typeof cur?.title === "string" ? cur.title : "",
                subtitle: typeof cur?.subtitle === "string" ? cur.subtitle : "",
                iconType: cur?.iconType === "upload" ? "upload" : "library",
                iconValue: typeof cur?.iconValue === "string" ? cur.iconValue : "",
            };
        }),
    };
}

export const Section5Editor: React.FC<SectionEditorProps> = ({
                                                                 initialData,
                                                                 meta,
                                                                 onMetaChange,
                                                                 onBackendOffline,
                                                                 onSessionExpired,
                                                                 onError,
                                                             }) => {
    const [savedData, setSavedData] = useState<Section5ContentData>(() => normalizeSection5(initialData));
    const [draftData, setDraftData] = useState<Section5ContentData>(() => normalizeSection5(initialData));
    const [headlineText, setHeadlineText] = useState(() =>
        normalizeSection5(initialData).headlineLines.join("\n")
    );

    const [bgUploading, setBgUploading] = useState(false);
    const [bgReady, setBgReady] = useState(false);
    const [bgProgress, setBgProgress] = useState<UploadProgressState>({ percent: 0, status: "idle" });

    const [iconUploading, setIconUploading] = useState<number | null>(null);
    const [pickerIndex, setPickerIndex] = useState<number | null>(null);
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState<string | null>(null);

    const bgInputRef = useRef<HTMLInputElement | null>(null);
    const iconInputRefs = useRef<(HTMLInputElement | null)[]>([]);

    useEffect(() => {
        const normalized = normalizeSection5(initialData);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSavedData(normalized);
        setDraftData(normalized);
        setHeadlineText(normalized.headlineLines.join("\n"));
        setBgReady(false);
        setBgProgress({ percent: 0, status: "idle" });
        setFeedback(null);
    }, [initialData]);

    const parsedLines = headlineText
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);

    const buildNormalizedDraft = (): Section5ContentData => ({
        ...draftData,
        eyebrow: draftData.eyebrow.trim(),
        headlineLines: parsedLines,
        description: draftData.description.trim(),
        backgroundSrc: draftData.backgroundSrc.trim(),
        backgroundAlt: draftData.backgroundAlt.trim(),
        ctaLabel: draftData.ctaLabel.trim(),
        ctaHref: draftData.ctaHref.trim(),
        items: draftData.items.map((it) => ({
            title: it.title.trim(),
            subtitle: it.subtitle.trim(),
            iconType: it.iconType === "upload" ? "upload" : "library",
            iconValue: it.iconValue.trim(),
        })),
    });

    const normalizedDraft = buildNormalizedDraft();
    const isDirty = bgReady || JSON.stringify(normalizedDraft) !== JSON.stringify(savedData);
    const isValid =
        normalizedDraft.eyebrow.length > 0 ||
        normalizedDraft.headlineLines.length > 0 ||
        normalizedDraft.description.length > 0 ||
        normalizedDraft.ctaLabel.length > 0 ||
        normalizedDraft.items.some((it) => it.title.length > 0 || it.subtitle.length > 0);

    const updateItem = (idx: number, patch: Partial<Section5TechItem>) => {
        setFeedback(null);
        setDraftData((prev) => ({
            ...prev,
            items: prev.items.map((it, i) => (i === idx ? { ...it, ...patch } : it)),
        }));
    };

    return (
        <section className="relative border border-cyan-400/25 bg-[#071521]/85 backdrop-blur-md p-4 sm:p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-400/15 pb-3 text-xs font-mono text-cyan-300">
                <span className="inline-flex items-center gap-2"><Layers size={14} />Technology Section • section5.json</span>
                <span className="text-slate-400 text-[11px]">MAJ : {meta.updatedAt ?? "jamais"} • {meta.updatedBy ?? "—"}</span>
            </div>

            {/* Background Upload */}
            <div className="space-y-2">
                <input
                    ref={bgInputRef}
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,.gif,image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        setBgUploading(true);
                        setBgReady(false);
                        setFeedback(null);
                        onError(null);
                        try {
                            const uploaded = await uploadSectionImageWithProgress(file, setBgProgress);
                            setDraftData((prev) => ({
                                ...prev,
                                backgroundSrc: uploaded.url,
                                backgroundAlt:
                                    prev.backgroundAlt || file.name.replace(/\.[^.]+$/, ""),
                            }));
                            setBgReady(true);
                        } catch (err) {
                            if (err instanceof BackendOfflineError) return onBackendOffline();
                            const msg = err instanceof Error ? err.message : "Échec de l'upload.";
                            onError(msg);
                            setBgProgress({ percent: 100, status: "error", message: msg });
                            if (msg.includes("Session expirée")) onSessionExpired();
                        } finally {
                            setBgUploading(false);
                        }
                    }}
                />
                <div className="border border-cyan-400/20 bg-[#040b12] p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="h-14 w-24 shrink-0 border border-cyan-400/20 bg-zinc-950 overflow-hidden flex items-center justify-center">
                            {draftData.backgroundSrc ? (
                                <img
                                    src={draftData.backgroundSrc}
                                    alt={draftData.backgroundAlt || "Aperçu Section 5"}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <ImageIcon size={18} className="text-slate-500" />
                            )}
                        </div>
                        <div className="min-w-0 text-xs">
                            <p className="font-mono text-slate-200 truncate">
                                {draftData.backgroundSrc || "Aucun arrière-plan défini"}
                            </p>
                            <p className="text-[11px] text-slate-400">PNG, JPG, JPEG, WEBP, GIF (≤ 60 Mo)</p>
                        </div>
                    </div>
                    <HudButton
                        variant="normal"
                        size="sm"
                        loading={bgUploading}
                        leftIcon={<UploadCloud size={14} />}
                        onClick={() => bgInputRef.current?.click()}
                    >
                        Uploader fond
                    </HudButton>
                </div>
                {bgProgress.status !== "idle" && (
                    <p className="text-[11px] font-mono text-cyan-300">
                        {bgProgress.message} ({bgProgress.percent}%)
                    </p>
                )}
            </div>

            {/* Eyebrow + Headline */}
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
                    multiline
                    rows={2}
                    label="Titre (1 ligne = 1 ligne)"
                    value={headlineText}
                    onChange={(e) => {
                        setHeadlineText(e.target.value);
                        setFeedback(null);
                    }}
                />
            </div>

            {/* Description */}
            <HudInput
                multiline
                rows={3}
                label="Description"
                value={draftData.description}
                onChange={(e) => {
                    const v = e.target.value;
                    setDraftData((p) => ({ ...p, description: v }));
                    setFeedback(null);
                }}
            />

            {/* CTA */}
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
                    label="Lien bouton (ex: /technology)"
                    value={draftData.ctaHref}
                    onChange={(e) => {
                        const v = e.target.value;
                        setDraftData((p) => ({ ...p, ctaHref: v }));
                        setFeedback(null);
                    }}
                />
            </div>

            {/* Right-column Tech Items */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {draftData.items.map((item, idx) => {
                    const previewSrc =
                        item.iconType === "library"
                            ? getIconifySvgUrl(item.iconValue)
                            : item.iconValue;

                    return (
                        <article
                            key={idx}
                            className="border border-cyan-400/20 bg-[#040b12]/80 p-4 space-y-3"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-400/15 pb-2">
                                <span className="font-mono text-xs uppercase text-cyan-300">
                                    Technologie 0{idx + 1}
                                </span>
                                <div className="flex items-center gap-2">
                                    <div className="flex h-8 w-8 items-center justify-center border border-cyan-400/25 bg-[#071521]">
                                        {previewSrc ? (
                                            <img
                                                src={previewSrc}
                                                alt={item.title}
                                                className={`h-5 w-5 ${
                                                    item.iconType === "library"
                                                        ? "invert"
                                                        : "object-cover"
                                                }`}
                                            />
                                        ) : (
                                            <span className="font-mono text-[10px] text-slate-500">—</span>
                                        )}
                                    </div>
                                    <HudButton
                                        variant="normal"
                                        size="sm"
                                        leftIcon={<Sparkles size={13} />}
                                        onClick={() => setPickerIndex(idx)}
                                    >
                                        Icône
                                    </HudButton>
                                    <HudButton
                                        variant="normal"
                                        size="sm"
                                        loading={iconUploading === idx}
                                        leftIcon={<UploadCloud size={13} />}
                                        onClick={() => iconInputRefs.current[idx]?.click()}
                                    >
                                        Upload (≤ 10 Mo)
                                    </HudButton>
                                    <input
                                        ref={(el) => { iconInputRefs.current[idx] = el; }}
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
                                                updateItem(idx, {
                                                    iconType: "upload",
                                                    iconValue: uploaded.url,
                                                });
                                            } catch (err) {
                                                if (err instanceof BackendOfflineError) return onBackendOffline();
                                                const msg =
                                                    err instanceof Error
                                                        ? err.message
                                                        : "Erreur upload icône.";
                                                onError(msg);
                                                if (msg.includes("Session expirée")) onSessionExpired();
                                            } finally {
                                                setIconUploading(null);
                                            }
                                        }}
                                    />
                                </div>
                            </div>

                            <HudInput
                                label="Titre"
                                value={item.title}
                                onChange={(e) => updateItem(idx, { title: e.target.value })}
                            />
                            <HudInput
                                multiline
                                rows={2}
                                label="Description"
                                value={item.subtitle}
                                onChange={(e) => updateItem(idx, { subtitle: e.target.value })}
                            />
                        </article>
                    );
                })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-cyan-400/15">
                <span className="text-xs font-mono text-emerald-300">
                    {feedback ?? "Synchronisé avec section5.json"}
                </span>
                <HudButton
                    variant={isDirty && isValid ? "success" : "normal"}
                    size="lg"
                    disabled={!isDirty || !isValid || bgUploading || iconUploading !== null}
                    loading={saving}
                    onClick={async () => {
                        setSaving(true);
                        onError(null);
                        try {
                            const doc = await publishSection("section5", normalizedDraft);
                            setSavedData(normalizedDraft);
                            setDraftData(normalizedDraft);
                            setBgReady(false);
                            onMetaChange({
                                updatedAt: doc.updatedAt ?? null,
                                updatedBy: doc.updatedBy ?? null,
                            });
                            setFeedback("Section5 mise à jour.");
                        } catch (err) {
                            if (err instanceof BackendOfflineError) return onBackendOffline();
                            const msg =
                                err instanceof Error ? err.message : "Erreur de publication.";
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
                value={pickerIndex !== null ? draftData.items[pickerIndex]?.iconValue ?? "" : ""}
                onSelect={(iconName) => {
                    if (pickerIndex !== null) {
                        updateItem(pickerIndex, { iconType: "library", iconValue: iconName });
                    }
                }}
                onClose={() => setPickerIndex(null)}
            />
        </section>
    );
};