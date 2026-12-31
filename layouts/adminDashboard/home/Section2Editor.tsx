"use client";

import React, { useEffect, useRef, useState } from "react";
import { Image as ImageIcon, Layers, UploadCloud } from "lucide-react";
import { HudButton } from "../../../components/hudButton";
import { HudInput } from "../../../components/hudInput";
import {
    BackendOfflineError,
    formatStudioExperience,
    publishSection,
    uploadSectionImageWithProgress,
    type Section2ContentData,
    type UploadProgressState,
} from "../../../lib/studioApi";
import type { SectionEditorProps } from "../types";

const EMPTY_SECTION2: Section2ContentData = {
    eyebrow: "",
    headlineLines: [],
    description: "",
    backgroundSrc: "",
    backgroundAlt: "",
    studioStartDate: "",
    publishedGamesCount: 0,
    teamMembersCount: 0,
    ctaLabel: "",
    ctaHref: "",
};

function normalizeSection2(raw: unknown): Section2ContentData {
    if (!raw || typeof raw !== "object") return { ...EMPTY_SECTION2 };
    const obj = raw as Partial<Section2ContentData>;
    return {
        eyebrow: typeof obj.eyebrow === "string" ? obj.eyebrow : "",
        headlineLines: Array.isArray(obj.headlineLines) ? obj.headlineLines.map(String) : [],
        description: typeof obj.description === "string" ? obj.description : "",
        backgroundSrc: typeof obj.backgroundSrc === "string" ? obj.backgroundSrc : "",
        backgroundAlt: typeof obj.backgroundAlt === "string" ? obj.backgroundAlt : "",
        studioStartDate: typeof obj.studioStartDate === "string" ? obj.studioStartDate : "",
        publishedGamesCount:
            typeof obj.publishedGamesCount === "number"
                ? Math.max(0, Math.floor(obj.publishedGamesCount))
                : 0,
        teamMembersCount:
            typeof obj.teamMembersCount === "number"
                ? Math.max(0, Math.floor(obj.teamMembersCount))
                : 0,
        ctaLabel: typeof obj.ctaLabel === "string" ? obj.ctaLabel : "",
        ctaHref: typeof obj.ctaHref === "string" ? obj.ctaHref : "",
    };
}

export const Section2Editor: React.FC<SectionEditorProps> = ({
                                                                 initialData,
                                                                 meta,
                                                                 onMetaChange,
                                                                 onBackendOffline,
                                                                 onSessionExpired,
                                                                 onError,
                                                             }) => {
    const [savedData, setSavedData] = useState<Section2ContentData>(() => normalizeSection2(initialData));
    const [draftData, setDraftData] = useState<Section2ContentData>(() => normalizeSection2(initialData));
    const [headlineText, setHeadlineText] = useState(() => normalizeSection2(initialData).headlineLines.join("\n"));
    const [uploadingImg, setUploadingImg] = useState(false);
    const [uploadReady, setUploadReady] = useState(false);
    const [uploadProgress, setUploadProgress] = useState<UploadProgressState>({ percent: 0, status: "idle" });
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState<string | null>(null);

    const fileInputRef = useRef<HTMLInputElement | null>(null);

    useEffect(() => {
        const normalized = normalizeSection2(initialData);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSavedData(normalized);
        setDraftData(normalized);
        setHeadlineText(normalized.headlineLines.join("\n"));
        setUploadReady(false);
        setUploadProgress({ percent: 0, status: "idle" });
        setFeedback(null);
    }, [initialData]);

    const parsedLines = headlineText.split("\n").map((l) => l.trim()).filter(Boolean);
    const expPreview = formatStudioExperience(draftData.studioStartDate);
    const isValid =
        parsedLines.length > 0 &&
        draftData.description.trim().length >= 10 &&
        draftData.backgroundSrc.trim().length > 0 &&
        /^\d{4}-\d{2}-\d{2}$/.test(draftData.studioStartDate);
    const isDirty =
        uploadReady ||
        draftData.eyebrow.trim() !== savedData.eyebrow.trim() ||
        parsedLines.join("\n") !== savedData.headlineLines.join("\n") ||
        draftData.description.trim() !== savedData.description.trim() ||
        draftData.backgroundSrc.trim() !== savedData.backgroundSrc.trim() ||
        draftData.studioStartDate !== savedData.studioStartDate ||
        draftData.teamMembersCount !== savedData.teamMembersCount ||
        (draftData.ctaLabel ?? "").trim() !== (savedData.ctaLabel ?? "").trim() ||
        (draftData.ctaHref ?? "").trim() !== (savedData.ctaHref ?? "").trim();

    return (
        <section className="relative border border-cyan-400/25 bg-[#071521]/85 backdrop-blur-md p-4 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-400/15 pb-3 text-xs font-mono text-cyan-300">
                <span className="inline-flex items-center gap-2"><Layers size={14} />About Section • section2.json</span>
                <span className="text-slate-400 text-[11px]">MAJ : {meta.updatedAt ?? "jamais"} • {meta.updatedBy ?? "—"}</span>
            </div>

            <div className="space-y-2">
                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,.gif,image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        setUploadingImg(true);
                        setUploadReady(false);
                        setFeedback(null);
                        try {
                            const uploaded = await uploadSectionImageWithProgress(file, setUploadProgress);
                            setDraftData((prev) => ({ ...prev, backgroundSrc: uploaded.url }));
                            setUploadReady(true);
                        } catch (err) {
                            if (err instanceof BackendOfflineError) return onBackendOffline();
                            const msg = err instanceof Error ? err.message : "Échec de l'upload.";
                            onError(msg);
                            setUploadProgress({ percent: 100, status: "error", message: msg });
                            if (msg.includes("Session expirée")) onSessionExpired();
                        } finally {
                            setUploadingImg(false);
                        }
                    }}
                />
                <div className="border border-cyan-400/20 bg-[#040b12] p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="h-14 w-24 shrink-0 border border-cyan-400/20 bg-zinc-950 overflow-hidden flex items-center justify-center">
                            {draftData.backgroundSrc ? (
                                <img src={draftData.backgroundSrc} alt="Aperçu Section 2" className="h-full w-full object-cover" />
                            ) : (
                                <ImageIcon size={18} className="text-slate-500" />
                            )}
                        </div>
                        <div className="min-w-0 text-xs">
                            <p className="font-mono text-slate-200 truncate">{draftData.backgroundSrc || "Aucune image définie"}</p>
                            <p className="text-[11px] text-slate-400">Images uniquement • PNG, JPG, JPEG, WEBP, GIF (≤ 60 Mo)</p>
                        </div>
                    </div>
                    <HudButton variant="normal" size="sm" loading={uploadingImg} onClick={() => fileInputRef.current?.click()} leftIcon={<UploadCloud size={14} />}>
                        Uploader image
                    </HudButton>
                </div>
                {uploadProgress.status !== "idle" && (
                    <p className="text-[11px] font-mono text-cyan-300">{uploadProgress.message} ({uploadProgress.percent}%)</p>
                )}
            </div>

            <HudInput
                label="Eyebrow"
                value={draftData.eyebrow}
                onChange={(e) => { setDraftData((p) => ({ ...p, eyebrow: e.target.value })); setFeedback(null); }}
            />

            <HudInput
                multiline
                rows={2}
                required
                label="Titre (1 ligne = 1 ligne)"
                value={headlineText}
                onChange={(e) => { setHeadlineText(e.target.value); setFeedback(null); }}
            />

            <HudInput
                multiline
                rows={3}
                required
                label="Description"
                value={draftData.description}
                onChange={(e) => { const v = e.target.value; setDraftData((p) => ({ ...p, description: v })); setFeedback(null); }}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <HudInput
                    label="Texte bouton"
                    value={draftData.ctaLabel ?? ""}
                    onChange={(e) => { setDraftData((p) => ({ ...p, ctaLabel: e.target.value })); setFeedback(null); }}
                />
                <HudInput
                    label="Lien bouton (ex: /about)"
                    value={draftData.ctaHref ?? ""}
                    onChange={(e) => { setDraftData((p) => ({ ...p, ctaHref: e.target.value })); setFeedback(null); }}
                />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <label className="flex flex-col gap-1.5 text-xs font-mono">
                    <span className="uppercase tracking-wider text-slate-300">Date de début (Calendrier)</span>
                    <input
                        type="date"
                        value={draftData.studioStartDate}
                        onChange={(e) => { setDraftData((p) => ({ ...p, studioStartDate: e.target.value })); setFeedback(null); }}
                        className="border border-cyan-400/25 bg-[#040b12] px-3 py-2 text-slate-100"
                    />
                    <span className="text-[11px] text-cyan-300">Rendu : {expPreview.value} {expPreview.label}</span>
                </label>

                <div className="border border-cyan-400/15 bg-[#040b12]/70 p-3 flex flex-col justify-between">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Jeux publiés (Auto)</span>
                    <span className="text-xl font-mono text-foreground">{draftData.publishedGamesCount}</span>
                    <span className="text-[11px] text-slate-500">Incrémenté via catégorie &quot;game&quot;</span>
                </div>

                <HudInput
                    label="Membres d'équipe (Manuel)"
                    type="number"
                    min={0}
                    value={String(draftData.teamMembersCount)}
                    onChange={(e) => {
                        const n = Math.max(0, Math.floor(Number(e.target.value) || 0));
                        setDraftData((p) => ({ ...p, teamMembersCount: n }));
                        setFeedback(null);
                    }}
                />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-cyan-400/15">
                <span className="text-xs font-mono text-emerald-300">{feedback ?? "Synchronisé avec section2.json"}</span>
                <HudButton
                    variant={isDirty && isValid ? "success" : "normal"}
                    size="lg"
                    disabled={!isDirty || !isValid || uploadingImg}
                    loading={saving}
                    onClick={async () => {
                        setSaving(true);
                        onError(null);
                        try {
                            const nextData: Section2ContentData = {
                                ...savedData,
                                eyebrow: draftData.eyebrow.trim(),
                                headlineLines: parsedLines,
                                description: draftData.description.trim(),
                                backgroundSrc: draftData.backgroundSrc.trim(),
                                studioStartDate: draftData.studioStartDate,
                                teamMembersCount: draftData.teamMembersCount,
                                ctaLabel: (draftData.ctaLabel ?? "").trim(),
                                ctaHref: (draftData.ctaHref ?? "").trim(),
                            };
                            const doc = await publishSection("section2", nextData);
                            setSavedData(nextData);
                            setDraftData(nextData);
                            setUploadReady(false);
                            onMetaChange({ updatedAt: doc.updatedAt ?? null, updatedBy: doc.updatedBy ?? null });
                            setFeedback("Section2 mise à jour.");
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