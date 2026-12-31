"use client";

import React, { useEffect, useRef, useState } from "react";
import { Layers, Sparkles, UploadCloud } from "lucide-react";
import { HudButton } from "../../../components/hudButton";
import { HudInput } from "../../../components/hudInput";
import {
    BackendOfflineError,
    getIconifySvgUrl,
    publishSection,
    SECTION3_ICON_MAX_BYTES,
    uploadSection3Icon,
    type Section3ContentData,
    type Section3Pillar,
} from "../../../lib/studioApi";
import type { SectionEditorProps } from "../types";
import { IconPickerModal } from "./iconPickerModal";

const PILLAR_COUNT = 4;

function createEmptyPillar(): Section3Pillar {
    return {
        title: "",
        description: "",
        iconType: "library",
        iconValue: "",
    };
}

function createEmptySection3(): Section3ContentData {
    return {
        eyebrow: "",
        headline: "",
        description: "",
        ctaLabel: "",
        ctaHref: "",
        pillars: Array.from({ length: PILLAR_COUNT }, createEmptyPillar),
    };
}

function normalizeSection3(raw: unknown): Section3ContentData {
    const empty = createEmptySection3();
    if (!raw || typeof raw !== "object") return empty;

    const obj = raw as Partial<Section3ContentData>;
    const rawPillars = Array.isArray(obj.pillars) ? obj.pillars : [];

    const pillars: Section3Pillar[] = Array.from({ length: PILLAR_COUNT }, (_, i) => {
        const cur = rawPillars[i] as Partial<Section3Pillar> | undefined;
        return {
            title: typeof cur?.title === "string" ? cur.title : "",
            description: typeof cur?.description === "string" ? cur.description : "",
            iconType: cur?.iconType === "upload" ? "upload" : "library",
            iconValue: typeof cur?.iconValue === "string" ? cur.iconValue : "",
        };
    });

    return {
        eyebrow: typeof obj.eyebrow === "string" ? obj.eyebrow : "",
        headline: typeof obj.headline === "string" ? obj.headline : "",
        description: typeof obj.description === "string" ? obj.description : "",
        ctaLabel: typeof obj.ctaLabel === "string" ? obj.ctaLabel : "",
        ctaHref: typeof obj.ctaHref === "string" ? obj.ctaHref : "",
        pillars,
    };
}

export const Section3Editor: React.FC<SectionEditorProps> = ({
                                                                 initialData,
                                                                 meta,
                                                                 onMetaChange,
                                                                 onBackendOffline,
                                                                 onSessionExpired,
                                                                 onError,
                                                             }) => {
    const [savedData, setSavedData] = useState<Section3ContentData>(() => normalizeSection3(initialData));
    const [draftData, setDraftData] = useState<Section3ContentData>(() => normalizeSection3(initialData));
    const [pickerIndex, setPickerIndex] = useState<number | null>(null);
    const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState<string | null>(null);

    const fileRefs = useRef<(HTMLInputElement | null)[]>([]);

    useEffect(() => {
        const normalized = normalizeSection3(initialData);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSavedData(normalized);
        setDraftData(normalized);
        setFeedback(null);
    }, [initialData]);

    const updatePillar = (idx: number, patch: Partial<Section3Pillar>) => {
        setFeedback(null);
        setDraftData((prev) => ({
            ...prev,
            pillars: prev.pillars.map((p, i) => (i === idx ? { ...p, ...patch } : p)),
        }));
    };

    const isDirty = JSON.stringify(draftData) !== JSON.stringify(savedData);
    const isValid =
        draftData.eyebrow.trim().length > 0 ||
        draftData.headline.trim().length > 0 ||
        draftData.description.trim().length > 0 ||
        (draftData.ctaLabel ?? "").trim().length > 0 ||
        draftData.pillars.some((p) => p.title.trim().length > 0 || p.description.trim().length > 0);

    return (
        <section className="relative border border-cyan-400/25 bg-[#071521]/85 backdrop-blur-md p-4 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-400/15 pb-3 text-xs font-mono text-cyan-300">
                <span className="inline-flex items-center gap-2"><Layers size={14} />Philosophy Section • section3.json</span>
                <span className="text-slate-400 text-[11px]">MAJ : {meta.updatedAt ?? "jamais"} • {meta.updatedBy ?? "—"}</span>
            </div>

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
                    label="Texte bouton"
                    value={draftData.ctaLabel ?? ""}
                    onChange={(e) => { setDraftData((p) => ({ ...p, ctaLabel: e.target.value })); setFeedback(null); }}
                />
                <HudInput
                    label="Lien bouton (ex: /minecraft)"
                    value={draftData.ctaHref ?? ""}
                    onChange={(e) => { setDraftData((p) => ({ ...p, ctaHref: e.target.value })); setFeedback(null); }}
                />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {draftData.pillars.map((pillar, idx) => {
                    const previewSrc =
                        pillar.iconType === "library"
                            ? getIconifySvgUrl(pillar.iconValue)
                            : pillar.iconValue;

                    return (
                        <article key={idx} className="border border-cyan-400/20 bg-[#040b12]/80 p-4 space-y-3">
                            <div className="flex items-center justify-between border-b border-cyan-400/15 pb-2">
                                <span className="font-mono text-xs uppercase text-cyan-300">Bloc 0{idx + 1}</span>
                                <div className="flex items-center gap-2">
                                    <div className="flex h-8 w-8 items-center justify-center border border-cyan-400/25 bg-[#071521]">
                                        {previewSrc ? (
                                            <img
                                                src={previewSrc}
                                                alt={pillar.title}
                                                className={`h-5 w-5 ${pillar.iconType === "library" ? "invert" : "object-cover"}`}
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
                                        loading={uploadingIndex === idx}
                                        leftIcon={<UploadCloud size={13} />}
                                        onClick={() => fileRefs.current[idx]?.click()}
                                    >
                                        Upload (≤ 10 Mo)
                                    </HudButton>
                                    <input
                                        ref={(el) => { fileRefs.current[idx] = el; }}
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
                                            setUploadingIndex(idx);
                                            onError(null);
                                            try {
                                                const uploaded = await uploadSection3Icon(file);
                                                updatePillar(idx, { iconType: "upload", iconValue: uploaded.url });
                                            } catch (err) {
                                                if (err instanceof BackendOfflineError) return onBackendOffline();
                                                const msg = err instanceof Error ? err.message : "Erreur upload icône.";
                                                onError(msg);
                                                if (msg.includes("Session expirée")) onSessionExpired();
                                            } finally {
                                                setUploadingIndex(null);
                                            }
                                        }}
                                    />
                                </div>
                            </div>

                            <HudInput
                                required
                                label="Titre du bloc"
                                value={pillar.title}
                                onChange={(e) => updatePillar(idx, { title: e.target.value })}
                            />
                            <HudInput
                                multiline
                                rows={2}
                                required
                                label="Description du bloc"
                                value={pillar.description}
                                onChange={(e) => updatePillar(idx, { description: e.target.value })}
                            />
                        </article>
                    );
                })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-cyan-400/15">
                <span className="text-xs font-mono text-emerald-300">{feedback ?? "Synchronisé avec section3.json"}</span>
                <HudButton
                    variant={isDirty && isValid ? "success" : "normal"}
                    size="lg"
                    disabled={!isDirty || !isValid || uploadingIndex !== null}
                    loading={saving}
                    onClick={async () => {
                        setSaving(true);
                        onError(null);
                        try {
                            const cleaned: Section3ContentData = {
                                ...draftData,
                                eyebrow: draftData.eyebrow.trim(),
                                headline: draftData.headline.trim(),
                                description: draftData.description.trim(),
                                ctaLabel: (draftData.ctaLabel ?? "").trim(),
                                ctaHref: (draftData.ctaHref ?? "").trim(),
                            };
                            const doc = await publishSection("section3", cleaned);
                            setSavedData(cleaned);
                            setDraftData(cleaned);
                            onMetaChange({ updatedAt: doc.updatedAt ?? null, updatedBy: doc.updatedBy ?? null });
                            setFeedback("Section3 mise à jour.");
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
                value={pickerIndex !== null ? draftData.pillars[pickerIndex]?.iconValue ?? "" : ""}
                onSelect={(iconName) => {
                    if (pickerIndex !== null) {
                        updatePillar(pickerIndex, { iconType: "library", iconValue: iconName });
                    }
                }}
                onClose={() => setPickerIndex(null)}
            />
        </section>
    );
};