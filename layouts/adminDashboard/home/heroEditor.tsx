"use client";

import React, { useEffect, useRef, useState } from "react";
import { Film, Image as ImageIcon, Layers, UploadCloud } from "lucide-react";
import { HudButton } from "../../../components/hudButton";
import { HudInput, type HudFieldState } from "../../../components/hudInput";
import {
    BackendOfflineError,
    extractYouTubeId,
    publishSection,
    uploadHeroMediaWithProgress,
    type HeroContentData,
    type UploadProgressState,
} from "../../../lib/studioApi";
import type { SectionEditorProps } from "../types";

// Structural fallback before hero.json hydrates
const EMPTY_HERO: HeroContentData = {
    backgroundSrc: "",
    backgroundType: "image",
    videoPosterSrc: "",
    headlineLines: [],
    description: "",
};

// Normalizes raw hero.json payload into a safe HeroContentData object
function normalizeHero(raw: unknown): HeroContentData {
    if (!raw || typeof raw !== "object") return { ...EMPTY_HERO };
    const obj = raw as Partial<HeroContentData>;
    const type =
        obj.backgroundType === "video" || obj.backgroundType === "youtube"
            ? obj.backgroundType
            : "image";
    return {
        backgroundSrc: typeof obj.backgroundSrc === "string" ? obj.backgroundSrc : "",
        backgroundType: type,
        videoPosterSrc: typeof obj.videoPosterSrc === "string" ? obj.videoPosterSrc : "",
        headlineLines: Array.isArray(obj.headlineLines) ? obj.headlineLines.map(String) : [],
        description: typeof obj.description === "string" ? obj.description : "",
    };
}

export const HeroEditor: React.FC<SectionEditorProps> = ({
                                                             initialData,
                                                             meta,
                                                             onMetaChange,
                                                             onBackendOffline,
                                                             onSessionExpired,
                                                             onError,
                                                         }) => {
    const [savedHero, setSavedHero] = useState<HeroContentData>(() => normalizeHero(initialData));
    const [draftHero, setDraftHero] = useState<HeroContentData>(() => normalizeHero(initialData));
    const [headlineText, setHeadlineText] = useState(() => normalizeHero(initialData).headlineLines.join("\n"));
    const [youtubeUrl, setYoutubeUrl] = useState(() => {
        const h = normalizeHero(initialData);
        return h.backgroundType === "youtube" ? h.backgroundSrc : "";
    });

    const [uploadingMedia, setUploadingMedia] = useState(false);
    const [mediaUploadReady, setMediaUploadReady] = useState(false);
    const [uploadProgress, setUploadProgress] = useState<UploadProgressState>({ percent: 0, status: "idle" });
    const [savingField, setSavingField] = useState<"media" | "headline" | "description" | null>(null);
    const [fieldFeedback, setFieldFeedback] = useState<{ media?: string; headline?: string; description?: string }>({});

    const fileInputRef = useRef<HTMLInputElement | null>(null);

    // Re-syncs local editor state when admin.tsx loads or receives a WebSocket update
    useEffect(() => {
        const hero = normalizeHero(initialData);
        setSavedHero(hero);
        setDraftHero(hero);
        setHeadlineText(hero.headlineLines.join("\n"));
        setYoutubeUrl(hero.backgroundType === "youtube" ? hero.backgroundSrc : "");
        setMediaUploadReady(false);
        setUploadProgress({ percent: 0, status: "idle" });
        setFieldFeedback({});
    }, [initialData]);

    const handleMediaFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;

        setUploadingMedia(true);
        setMediaUploadReady(false);
        setFieldFeedback((prev) => ({ ...prev, media: undefined }));

        try {
            const uploaded = await uploadHeroMediaWithProgress(file, setUploadProgress);
            setDraftHero((prev) => ({ ...prev, backgroundSrc: uploaded.url, backgroundType: uploaded.media_type }));
            setYoutubeUrl("");
            setMediaUploadReady(true);
        } catch (err) {
            if (err instanceof BackendOfflineError) return onBackendOffline();
            const msg = err instanceof Error ? err.message : "Échec de l'upload.";
            if (msg.includes("Session expirée")) onSessionExpired();
        } finally {
            setUploadingMedia(false);
        }
    };

    const handleApplyYouTubeUrl = () => {
        const ytId = extractYouTubeId(youtubeUrl);
        if (!ytId) {
            setMediaUploadReady(false);
            setUploadProgress({ percent: 100, status: "error", message: "Lien YouTube invalide." });
            return;
        }
        setDraftHero((prev) => ({
            ...prev,
            backgroundSrc: `https://www.youtube.com/watch?v=${ytId}`,
            backgroundType: "youtube",
        }));
        setMediaUploadReady(true);
        setUploadProgress({ percent: 100, status: "success", message: `Vidéo YouTube prête (${ytId}).` });
    };

    const saveHeroPatch = async (
        fieldKey: "media" | "headline" | "description",
        patch: Partial<HeroContentData>,
        successText: string
    ) => {
        setSavingField(fieldKey);
        onError(null);
        try {
            const nextHero: HeroContentData = { ...savedHero, ...patch };
            const doc = await publishSection("hero", nextHero);
            setSavedHero(nextHero);
            setDraftHero((prev) => ({ ...prev, ...patch }));
            onMetaChange({ updatedAt: doc.updatedAt ?? null, updatedBy: doc.updatedBy ?? null });
            setFieldFeedback((prev) => ({ ...prev, [fieldKey]: successText }));
            if (fieldKey === "media") setMediaUploadReady(false);
        } catch (err) {
            if (err instanceof BackendOfflineError) return onBackendOffline();
            const msg = err instanceof Error ? err.message : "Erreur lors de la mise à jour.";
            onError(msg);
            if (msg.includes("Session expirée")) onSessionExpired();
        } finally {
            setSavingField(null);
        }
    };

    const parsedHeadlineLines = headlineText.split("\n").map((l) => l.trim()).filter(Boolean);
    const headlineValid = parsedHeadlineLines.length > 0;
    const headlineDirty = headlineValid && parsedHeadlineLines.join("\n") !== savedHero.headlineLines.join("\n");

    const trimmedDescription = draftHero.description.trim();
    const descriptionValid = trimmedDescription.length >= 10;
    const descriptionDirty = descriptionValid && trimmedDescription !== savedHero.description.trim();

    const ytIdInput = extractYouTubeId(youtubeUrl);
    const ytState: HudFieldState = youtubeUrl.trim().length === 0 ? "normal" : ytIdInput ? "success" : "danger";

    return (
        <section className="relative border border-cyan-400/25 bg-[#071521]/85 backdrop-blur-md p-4 sm:p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-400/15 pb-3 text-xs font-mono text-cyan-300">
                <span className="inline-flex items-center gap-2"><Layers size={14} />Hero Section • hero.json</span>
                <span className="text-slate-400 text-[11px]">MAJ : {meta.updatedAt ?? "jamais"} • {meta.updatedBy ?? "—"}</span>
            </div>

            <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-slate-300">Arrière-plan Hero (Image ≤ 60 Mo • Vidéo ≤ 200 Mo • YouTube)</label>
                    <span className="text-[11px] font-mono uppercase text-cyan-300">Mode : {draftHero.backgroundType}</span>
                </div>

                <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
                    <input ref={fileInputRef} type="file" accept=".png,.jpg,.jpeg,.webp,.gif,.mp4,.webm,.mkv,.mov,image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/x-matroska,video/quicktime" onChange={handleMediaFileSelected} className="hidden" />
                    <div className="flex-1 min-w-0 border border-cyan-400/20 bg-[#040b12] p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="h-14 w-24 shrink-0 border border-cyan-400/20 bg-zinc-950 overflow-hidden flex items-center justify-center">
                                {draftHero.backgroundSrc ? (
                                    draftHero.backgroundType === "youtube" ? (
                                        <i className="bi bi-youtube text-3xl bg-linear-to-tr from-rose-600 to-red-400 bg-clip-text text-transparent" aria-hidden="true" />
                                    ) : draftHero.backgroundType === "video" ? (
                                        <video src={draftHero.backgroundSrc} muted playsInline controls={false} className="h-full w-full object-cover" />
                                    ) : (
                                        <img src={draftHero.backgroundSrc} alt="Aperçu Hero" className="h-full w-full object-cover" />
                                    )
                                ) : draftHero.backgroundType === "video" ? (
                                    <Film size={18} className="text-slate-500" />
                                ) : (
                                    <ImageIcon size={18} className="text-slate-500" />
                                )}
                            </div>
                            <div className="min-w-0 text-xs">
                                <p className="font-mono text-slate-200 truncate">{draftHero.backgroundSrc || "Aucun média défini"}</p>
                                <p className="text-[11px] text-slate-400">PNG, JPG, JPEG, WEBP, GIF (≤ 60 Mo) • MP4, WEBM, MKV, MOV (≤ 200 Mo)</p>
                            </div>
                        </div>
                        <HudButton variant="normal" size="sm" loading={uploadingMedia} onClick={() => fileInputRef.current?.click()} leftIcon={<UploadCloud size={14} />} className="shrink-0">Uploader un fichier</HudButton>
                    </div>
                    <HudButton variant={mediaUploadReady ? "success" : "normal"} size="lg" disabled={!mediaUploadReady || uploadingMedia} loading={savingField === "media"} onClick={() => void saveHeroPatch("media", { backgroundSrc: draftHero.backgroundSrc, backgroundType: draftHero.backgroundType }, "Arrière-plan Hero mis à jour.")} className="md:w-36 shrink-0">Mettre à jour</HudButton>
                </div>

                <div className="flex flex-col md:flex-row items-stretch md:items-start gap-3">
                    <div className="flex-1 min-w-0">
                        <HudInput label="Ou importer une vidéo YouTube via URL" type="url" value={youtubeUrl} placeholder="https://www.youtube.com/watch?v=..." state={ytState} message={ytState === "danger" ? "URL YouTube non reconnue." : undefined} onChange={(e) => setYoutubeUrl(e.target.value)} />
                    </div>
                    <div className="md:w-36 shrink-0 md:pt-5.5">
                        <HudButton variant="normal" size="lg" disabled={!ytIdInput || uploadingMedia} onClick={handleApplyYouTubeUrl} leftIcon={<i className="bi bi-youtube text-sm" aria-hidden="true" />} className="w-full">Appliquer</HudButton>
                    </div>
                </div>

                {uploadProgress.status !== "idle" && (
                    <div className="space-y-1.5 pt-1">
                        <div className="h-2 w-full overflow-hidden border border-cyan-400/25 bg-[#040b12]">
                            <div className={`h-full transition-all duration-200 ${uploadProgress.status === "error" ? "bg-rose-500" : uploadProgress.status === "success" ? "bg-emerald-400" : "bg-cyan-400"}`} style={{ width: `${uploadProgress.percent}%` }} />
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                            <span className={uploadProgress.status === "error" ? "text-rose-300" : uploadProgress.status === "success" ? "text-emerald-300" : "text-cyan-300"}>{uploadProgress.message}</span>
                            <span className="text-slate-400 shrink-0">{uploadProgress.percent}%</span>
                        </div>
                    </div>
                )}
            </div>

            <HudInput multiline rows={3} required label="Titre principal (1 ligne = 1 ligne animée dans le Hero)" value={headlineText} dirty={headlineDirty} state={!headlineValid ? "danger" : fieldFeedback.headline ? "success" : headlineDirty ? "warning" : "normal"} message={!headlineValid ? "Le titre principal ne peut pas être vide." : fieldFeedback.headline} onChange={(e) => { setHeadlineText(e.target.value); setFieldFeedback((prev) => ({ ...prev, headline: undefined })); }} action={<HudButton variant={headlineDirty ? "success" : "normal"} size="lg" disabled={!headlineDirty} loading={savingField === "headline"} onClick={() => void saveHeroPatch("headline", { headlineLines: parsedHeadlineLines }, "Titre du Hero mis à jour.")} className="w-full md:w-36">Mettre à jour</HudButton>} />

            <HudInput multiline rows={3} required label="Description Hero" value={draftHero.description} dirty={descriptionDirty} state={!descriptionValid ? "danger" : fieldFeedback.description ? "success" : descriptionDirty ? "warning" : "normal"} message={!descriptionValid ? "La description doit contenir au moins 10 caractères." : fieldFeedback.description} onChange={(e) => { const val = e.target.value; setDraftHero((prev) => ({ ...prev, description: val })); setFieldFeedback((prev) => ({ ...prev, description: undefined })); }} action={<HudButton variant={descriptionDirty ? "success" : "normal"} size="lg" disabled={!descriptionDirty} loading={savingField === "description"} onClick={() => void saveHeroPatch("description", { description: trimmedDescription }, "Description du Hero mise à jour.")} className="w-full md:w-36">Mettre à jour</HudButton>} />
        </section>
    );
};