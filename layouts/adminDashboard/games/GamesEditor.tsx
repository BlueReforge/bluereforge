"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    Gamepad2,
    Image as ImageIcon,
    Plus,
    ShieldAlert,
    Store,
    Trash2,
    UploadCloud,
} from "lucide-react";
import { HudButton } from "../../../components/hudButton";
import { HudInput } from "../../../components/hudInput";
import {
    BackendOfflineError,
    fetchGamesList,
    fetchSection,
    PLATFORM_LABELS,
    slugifyGameName,
    STORE_LABELS,
    uploadSectionImageWithProgress,
    upsertGameAndSyncSection1,
    type GameMediaKind,
    type GameStoreLink,
    type PlatformKey,
    type Section1ContentData,
    type StoreKey,
    type StudioGameRecord,
    type UploadProgressState,
} from "../../../lib/studioApi";
import type { SectionEditorProps } from "../types";

const ALL_PLATFORMS: PlatformKey[] = [
    "pc",
    "playstation",
    "xbox",
    "switch",
    "android",
    "ios",
];

const ALL_STORES: StoreKey[] = [
    "steam",
    "epic",
    "microsoft",
    "xbox_store",
    "playstation_store",
    "nintendo_eshop",
    "play_store",
    "app_store",
    "native",
];

function createEmptyGame(): StudioGameRecord {
    const nowIso = new Date().toISOString();
    return {
        id: `game-${Date.now()}`,
        slug: "",
        title: "",
        subtitle: "",
        description: "",
        genre: "",
        release: "",
        createdAt: nowIso,
        eyebrow: "",
        backgroundKind: "image",
        backgroundSrc: "",
        backgroundAlt: "",
        wallpaperSrc: "",
        platforms: ["pc"],
        stores: [],
        gallery: [],
        systemRequirements: {
            minimum: { os: "", cpu: "", memory: "", gpu: "", storage: "", notes: "" },
            recommended: { os: "", cpu: "", memory: "", gpu: "", storage: "", notes: "" },
        },
        copyright: {
            holder: "BlueReforge Studios",
            year: String(new Date().getFullYear()),
            notice:
                "Ce jeu, ses illustrations, vidéos, identifiants et métadonnées sont la propriété exclusive du studio. Toute revendication non autorisée, extraction, retransmission, revente ou réutilisation open-source / publique est strictement interdite.",
            allowOpenSource: false,
        },
    };
}

function normalizeGame(raw: unknown): StudioGameRecord {
    const base = createEmptyGame();
    if (!raw || typeof raw !== "object") return base;
    const cur = raw as Partial<StudioGameRecord>;

    const platforms = Array.isArray(cur.platforms)
        ? cur.platforms.filter((p): p is PlatformKey => p in PLATFORM_LABELS)
        : base.platforms;

    const stores: GameStoreLink[] = Array.isArray(cur.stores)
        ? cur.stores
            .filter((s): s is GameStoreLink => Boolean(s && typeof s.store === "string" && s.store in STORE_LABELS))
            .map((s) => ({
                store: s.store,
                url: typeof s.url === "string" ? s.url : "",
                separateBackendAccount: Boolean(s.separateBackendAccount ?? s.store === "native"),
                accountNote: typeof s.accountNote === "string" ? s.accountNote : "",
            }))
        : [];

    const gallery = Array.isArray(cur.gallery)
        ? cur.gallery.map((m, idx) => ({
            id: typeof m?.id === "string" && m.id ? m.id : `media-${idx}`,
            kind: (m?.kind === "video" || m?.kind === "gif" ? m.kind : "image") as GameMediaKind,
            src: typeof m?.src === "string" ? m.src : "",
            posterSrc: typeof m?.posterSrc === "string" ? m.posterSrc : "",
            caption: typeof m?.caption === "string" ? m.caption : "",
        }))
        : [];

    return {
        ...base,
        ...cur,
        id: typeof cur.id === "string" && cur.id ? cur.id : base.id,
        slug: typeof cur.slug === "string" ? cur.slug : "",
        title: typeof cur.title === "string" ? cur.title : "",
        subtitle: typeof cur.subtitle === "string" ? cur.subtitle : "",
        description: typeof cur.description === "string" ? cur.description : "",
        genre: typeof cur.genre === "string" ? cur.genre : "",
        release: typeof cur.release === "string" ? cur.release : "",
        createdAt: typeof cur.createdAt === "string" && cur.createdAt ? cur.createdAt : base.createdAt,
        eyebrow: typeof cur.eyebrow === "string" ? cur.eyebrow : "",
        backgroundKind:
            cur.backgroundKind === "video" || cur.backgroundKind === "gif" ? cur.backgroundKind : "image",
        backgroundSrc: typeof cur.backgroundSrc === "string" ? cur.backgroundSrc : "",
        backgroundAlt: typeof cur.backgroundAlt === "string" ? cur.backgroundAlt : "",
        wallpaperSrc: typeof cur.wallpaperSrc === "string" ? cur.wallpaperSrc : "",
        platforms,
        stores,
        gallery,
        systemRequirements: {
            minimum: { ...base.systemRequirements.minimum, ...(cur.systemRequirements?.minimum ?? {}) },
            recommended: { ...base.systemRequirements.recommended, ...(cur.systemRequirements?.recommended ?? {}) },
        },
        copyright: {
            ...base.copyright,
            ...(cur.copyright ?? {}),
            allowOpenSource: false,
        },
    };
}

function extractGamesFromInitialData(initialData: unknown): StudioGameRecord[] {
    if (Array.isArray(initialData)) return initialData.map(normalizeGame);
    if (initialData && typeof initialData === "object") {
        const obj = initialData as {
            games?: unknown[];
            items?: unknown[];
            data?: { games?: unknown[]; items?: unknown[] };
        };
        if (Array.isArray(obj.games)) return obj.games.map(normalizeGame);
        if (Array.isArray(obj.items)) return obj.items.map(normalizeGame);
        if (obj.data && Array.isArray(obj.data.games)) return obj.data.games.map(normalizeGame);
        if (obj.data && Array.isArray(obj.data.items)) return obj.data.items.map(normalizeGame);
    }
    return [];
}

export const GamesEditor: React.FC<SectionEditorProps> = ({
                                                              initialData,
                                                              meta,
                                                              onMetaChange,
                                                              onBackendOffline,
                                                              onSessionExpired,
                                                              onError,
                                                          }) => {
    const [games, setGames] = useState<StudioGameRecord[]>(() => extractGamesFromInitialData(initialData));
    const [selectedSlug, setSelectedSlug] = useState<string>(() => extractGamesFromInitialData(initialData)[0]?.slug ?? "");
    const [draft, setDraft] = useState<StudioGameRecord>(() => extractGamesFromInitialData(initialData)[0] ?? createEmptyGame());
    const [slugTouched, setSlugTouched] = useState<boolean>(() => extractGamesFromInitialData(initialData).length > 0);

    const [bgUploading, setBgUploading] = useState(false);
    const [bgProgress, setBgProgress] = useState<UploadProgressState>({ percent: 0, status: "idle" });
    const [wpUploading, setWpUploading] = useState(false);
    const [galleryUploading, setGalleryUploading] = useState(false);

    const [newStore, setNewStore] = useState<StoreKey>("steam");
    const [newStoreUrl, setNewStoreUrl] = useState("");
    const [newStoreAccountNote, setNewStoreAccountNote] = useState("");

    const [newMediaKind, setNewMediaKind] = useState<GameMediaKind>("image");
    const [newMediaSrc, setNewMediaSrc] = useState("");
    const [newMediaCaption, setNewMediaCaption] = useState("");

    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState<string | null>(null);

    const bgInputRef = useRef<HTMLInputElement | null>(null);
    const wpInputRef = useRef<HTMLInputElement | null>(null);
    const galleryInputRef = useRef<HTMLInputElement | null>(null);
    const selectedSlugRef = useRef(selectedSlug);
    selectedSlugRef.current = selectedSlug;

    const applyCatalog = useCallback((list: StudioGameRecord[]) => {
        const normalized = list.map(normalizeGame);
        setGames(normalized);
        if (normalized.length === 0) return;
        const found = normalized.find((g) => g.slug === selectedSlugRef.current) ?? normalized[0];
        setSelectedSlug(found.slug);
        setDraft(found);
        setSlugTouched(true);
    }, []);

    useEffect(() => {
        const fromInitial = extractGamesFromInitialData(initialData);
        if (fromInitial.length > 0) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            applyCatalog(fromInitial);
        }
    }, [initialData, applyCatalog]);

    useEffect(() => {
        let active = true;
        void fetchGamesList().then((list) => {
            if (!active || list.length === 0) return;
            applyCatalog(list);
        });
        return () => {
            active = false;
        };
    }, [applyCatalog]);

    const computedSlug = useMemo(
        () => (slugTouched ? slugifyGameName(draft.slug) : slugifyGameName(draft.title)),
        [draft.slug, draft.title, slugTouched]
    );

    const togglePlatform = (platform: PlatformKey) => {
        setFeedback(null);
        setDraft((prev) => ({
            ...prev,
            platforms: prev.platforms.includes(platform)
                ? prev.platforms.filter((p) => p !== platform)
                : [...prev.platforms, platform],
        }));
    };

    const addStore = () => {
        const trimmedUrl = newStoreUrl.trim();
        if (!trimmedUrl) return;
        const isNative = newStore === "native";
        const entry: GameStoreLink = {
            store: newStore,
            url: trimmedUrl,
            separateBackendAccount: isNative,
            accountNote: isNative
                ? newStoreAccountNote.trim() || "Backend et gestion de compte indépendants."
                : newStoreAccountNote.trim() || undefined,
        };
        setDraft((prev) => ({
            ...prev,
            stores: [...prev.stores.filter((s) => s.store !== newStore), entry],
        }));
        setNewStoreUrl("");
        setNewStoreAccountNote("");
        setFeedback(null);
    };

    const addGalleryItem = () => {
        const trimmedSrc = newMediaSrc.trim();
        if (!trimmedSrc) return;
        setDraft((prev) => ({
            ...prev,
            gallery: [
                ...prev.gallery,
                {
                    id: `media-${Date.now()}-${prev.gallery.length}`,
                    kind: newMediaKind,
                    src: trimmedSrc,
                    caption: newMediaCaption.trim() || undefined,
                },
            ],
        }));
        setNewMediaSrc("");
        setNewMediaCaption("");
        setFeedback(null);
    };

    const uploadAsset = async (
        file: File,
        target: "background" | "wallpaper" | "gallery"
    ) => {
        onError(null);
        setFeedback(null);
        if (target === "background") {
            setBgUploading(true);
            setBgProgress({ percent: 0, status: "uploading" });
        } else if (target === "wallpaper") {
            setWpUploading(true);
        } else {
            setGalleryUploading(true);
        }

        try {
            const uploaded = await uploadSectionImageWithProgress(file, (state) => {
                if (target === "background") setBgProgress(state);
            });
            const detectedKind: GameMediaKind =
                file.type === "image/gif" || file.name.toLowerCase().endsWith(".gif")
                    ? "gif"
                    : "image";

            if (target === "background") {
                setDraft((prev) => ({
                    ...prev,
                    backgroundKind: prev.backgroundKind === "video" ? "video" : detectedKind,
                    backgroundSrc: uploaded.url,
                    backgroundAlt: prev.backgroundAlt || prev.title || file.name,
                }));
            } else if (target === "wallpaper") {
                setDraft((prev) => ({ ...prev, wallpaperSrc: uploaded.url }));
            } else {
                setDraft((prev) => ({
                    ...prev,
                    gallery: [
                        ...prev.gallery,
                        {
                            id: `media-${Date.now()}`,
                            kind: detectedKind,
                            src: uploaded.url,
                            caption: file.name.replace(/\.[^.]+$/, ""),
                        },
                    ],
                }));
            }
        } catch (err) {
            if (err instanceof BackendOfflineError) return onBackendOffline();
            const msg = err instanceof Error ? err.message : "Échec de l'upload.";
            onError(msg);
            if (msg.includes("Session expirée")) onSessionExpired();
        } finally {
            setBgUploading(false);
            setWpUploading(false);
            setGalleryUploading(false);
        }
    };

    const handleSaveAndSync = async () => {
        const finalSlug = computedSlug || slugifyGameName(draft.title);
        if (!draft.title.trim() || !finalSlug) {
            onError("Le titre du jeu est requis.");
            return;
        }

        setSaving(true);
        onError(null);
        setFeedback(null);

        const payload: StudioGameRecord = {
            ...draft,
            slug: finalSlug,
            title: draft.title.trim(),
            subtitle: draft.subtitle.trim(),
            description: draft.description.trim(),
            genre: draft.genre.trim(),
            release: draft.release.trim(),
            eyebrow: draft.eyebrow?.trim() || "",
            backgroundSrc: draft.backgroundSrc.trim(),
            backgroundAlt: draft.backgroundAlt.trim() || draft.title.trim(),
            wallpaperSrc: draft.wallpaperSrc.trim(),
            createdAt: draft.createdAt || new Date().toISOString(),
            copyright: {
                holder: draft.copyright.holder.trim() || "BlueReforge Studios",
                year: draft.copyright.year.trim() || String(new Date().getFullYear()),
                notice: draft.copyright.notice.trim(),
                allowOpenSource: false,
            },
        };

        try {
            const section1Doc = await fetchSection<Section1ContentData>("section1").catch(() => null);
            const currentSection1Label = section1Doc?.data?.sectionLabel ?? "";

            const saved = await upsertGameAndSyncSection1(payload, currentSection1Label);
            setGames((prev) => {
                const exists = prev.some((g) => g.slug === saved.slug);
                return exists
                    ? prev.map((g) => (g.slug === saved.slug ? saved : g))
                    : [saved, ...prev];
            });
            setSelectedSlug(saved.slug);
            setDraft(saved);
            onMetaChange({
                updatedAt: new Date().toISOString(),
                updatedBy: meta.updatedBy ?? "staff",
            });
            setFeedback(`Jeu "${saved.title}" enregistré (/games/${saved.slug}) et Section 1 synchronisée.`);
        } catch (err) {
            if (err instanceof BackendOfflineError) return onBackendOffline();
            const msg = err instanceof Error ? err.message : "Erreur d'enregistrement.";
            onError(msg);
            if (msg.includes("Session expirée")) onSessionExpired();
        } finally {
            setSaving(false);
        }
    };

    const isValid = draft.title.trim().length > 0 && (computedSlug || draft.title.trim()).length > 0;

    return (
        <section className="space-y-6">
            <div className="relative border border-cyan-400/25 bg-[#071521]/85 backdrop-blur-md p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-400/15 pb-3 text-xs font-mono text-cyan-300">
                    <span className="inline-flex items-center gap-2">
                        <Gamepad2 size={14} />Games CMS • /games/:slug + Auto-sync Section 1 (4 derniers)
                    </span>
                    <span className="text-slate-400 text-[11px]">
                        MAJ : {meta.updatedAt ?? "jamais"} • {meta.updatedBy ?? "—"}
                    </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <HudButton
                        variant="primary"
                        size="sm"
                        leftIcon={<Plus size={14} />}
                        onClick={() => {
                            const fresh = createEmptyGame();
                            setSelectedSlug("");
                            setDraft(fresh);
                            setSlugTouched(false);
                            setFeedback(null);
                        }}
                    >
                        Nouveau jeu
                    </HudButton>
                    {games.map((g) => (
                        <button
                            key={g.slug}
                            type="button"
                            onClick={() => {
                                setSelectedSlug(g.slug);
                                setDraft(normalizeGame(g));
                                setSlugTouched(true);
                                setFeedback(null);
                            }}
                            className={`border px-3 py-1.5 font-mono text-xs cursor-pointer ${
                                selectedSlug === g.slug
                                    ? "border-cyan-400 bg-cyan-400/15 text-cyan-200"
                                    : "border-cyan-400/20 bg-[#040b12] text-slate-300 hover:border-cyan-400/50"
                            }`}
                        >
                            {g.title || g.slug}
                        </button>
                    ))}
                </div>
            </div>

            <div className="border border-cyan-400/25 bg-[#071521]/85 backdrop-blur-md p-4 sm:p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <HudInput
                        label="Titre du jeu"
                        required
                        value={draft.title}
                        onChange={(e) => {
                            const title = e.target.value;
                            setDraft((prev) => ({
                                ...prev,
                                title,
                                slug: slugTouched ? prev.slug : slugifyGameName(title),
                            }));
                        }}
                    />
                    <HudInput
                        label="Slug URL (/games/...)"
                        value={computedSlug}
                        onChange={(e) => {
                            setSlugTouched(true);
                            setDraft((prev) => ({ ...prev, slug: slugifyGameName(e.target.value) }));
                        }}
                    />
                    <HudInput
                        label="Eyebrow (Section 1)"
                        value={draft.eyebrow ?? ""}
                        onChange={(e) => setDraft((prev) => ({ ...prev, eyebrow: e.target.value }))}
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <HudInput
                        label="Sous-titre"
                        value={draft.subtitle}
                        onChange={(e) => setDraft((prev) => ({ ...prev, subtitle: e.target.value }))}
                    />
                    <HudInput
                        label="Genre"
                        value={draft.genre}
                        onChange={(e) => setDraft((prev) => ({ ...prev, genre: e.target.value }))}
                    />
                    <HudInput
                        label="Date / fenêtre de sortie"
                        value={draft.release}
                        onChange={(e) => setDraft((prev) => ({ ...prev, release: e.target.value }))}
                    />
                </div>

                <HudInput
                    multiline
                    rows={3}
                    label="Description"
                    value={draft.description}
                    onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))}
                />
            </div>

            <div className="border border-cyan-400/25 bg-[#071521]/85 backdrop-blur-md p-4 sm:p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                    <label className="flex flex-col gap-1.5 text-xs font-mono">
                        <span className="uppercase tracking-wider text-slate-300">Type d&apos;arrière-plan</span>
                        <select
                            value={draft.backgroundKind}
                            onChange={(e) =>
                                setDraft((prev) => ({
                                    ...prev,
                                    backgroundKind: e.target.value as GameMediaKind,
                                }))
                            }
                            className="border border-cyan-400/25 bg-[#040b12] px-3 py-2 text-slate-100"
                        >
                            <option value="image">Image</option>
                            <option value="gif">GIF</option>
                            <option value="video">Vidéo</option>
                        </select>
                    </label>
                    <HudInput
                        label="URL arrière-plan (image / GIF / vidéo)"
                        value={draft.backgroundSrc}
                        onChange={(e) => setDraft((prev) => ({ ...prev, backgroundSrc: e.target.value }))}
                    />
                    <div className="flex gap-2">
                        <input
                            ref={bgInputRef}
                            type="file"
                            accept=".png,.jpg,.jpeg,.webp,.gif,image/*"
                            className="hidden"
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.target.value = "";
                                if (file) void uploadAsset(file, "background");
                            }}
                        />
                        <HudButton
                            variant="normal"
                            size="md"
                            loading={bgUploading}
                            leftIcon={<UploadCloud size={14} />}
                            onClick={() => bgInputRef.current?.click()}
                        >
                            Upload fond
                        </HudButton>
                    </div>
                </div>
                {bgProgress.status !== "idle" && (
                    <p className="text-[11px] font-mono text-cyan-300">
                        {bgProgress.message} ({bgProgress.percent}%)
                    </p>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                    <div className="md:col-span-2">
                        <HudInput
                            label="URL Fond d'écran officiel (Wallpaper)"
                            value={draft.wallpaperSrc}
                            onChange={(e) => setDraft((prev) => ({ ...prev, wallpaperSrc: e.target.value }))}
                        />
                    </div>
                    <div>
                        <input
                            ref={wpInputRef}
                            type="file"
                            accept=".png,.jpg,.jpeg,.webp,.gif,image/*"
                            className="hidden"
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.target.value = "";
                                if (file) void uploadAsset(file, "wallpaper");
                            }}
                        />
                        <HudButton
                            variant="normal"
                            size="md"
                            loading={wpUploading}
                            leftIcon={<ImageIcon size={14} />}
                            onClick={() => wpInputRef.current?.click()}
                        >
                            Upload wallpaper
                        </HudButton>
                    </div>
                </div>
            </div>

            <div className="border border-cyan-400/25 bg-[#071521]/85 backdrop-blur-md p-4 sm:p-6 space-y-3">
                <span className="font-mono text-xs uppercase tracking-wider text-cyan-300">
                    Plateformes supportées
                </span>
                <div className="flex flex-wrap gap-2">
                    {ALL_PLATFORMS.map((p) => {
                        const active = draft.platforms.includes(p);
                        return (
                            <button
                                key={p}
                                type="button"
                                onClick={() => togglePlatform(p)}
                                className={`border px-3 py-1.5 font-mono text-xs uppercase cursor-pointer ${
                                    active
                                        ? "border-cyan-400 bg-cyan-400/15 text-cyan-200"
                                        : "border-cyan-400/20 bg-[#040b12] text-slate-400"
                                }`}
                            >
                                {PLATFORM_LABELS[p]}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="border border-cyan-400/25 bg-[#071521]/85 backdrop-blur-md p-4 sm:p-6 space-y-4">
                <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-cyan-300">
                    <Store size={14} /> Boutiques &amp; liens officiels
                </span>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                    <label className="flex flex-col gap-1.5 text-xs font-mono">
                        <span className="uppercase tracking-wider text-slate-300">Boutique</span>
                        <select
                            value={newStore}
                            onChange={(e) => setNewStore(e.target.value as StoreKey)}
                            className="border border-cyan-400/25 bg-[#040b12] px-3 py-2 text-slate-100"
                        >
                            {ALL_STORES.map((s) => (
                                <option key={s} value={s}>
                                    {STORE_LABELS[s]}
                                </option>
                            ))}
                        </select>
                    </label>
                    <HudInput
                        label="URL"
                        value={newStoreUrl}
                        onChange={(e) => setNewStoreUrl(e.target.value)}
                    />
                    <HudInput
                        label={newStore === "native" ? "Note backend / compte séparé" : "Note optionnelle"}
                        value={newStoreAccountNote}
                        onChange={(e) => setNewStoreAccountNote(e.target.value)}
                    />
                    <HudButton variant="normal" size="md" leftIcon={<Plus size={14} />} onClick={addStore}>
                        Ajouter
                    </HudButton>
                </div>

                <div className="space-y-2">
                    {draft.stores.map((s) => (
                        <div
                            key={`${s.store}-${s.url}`}
                            className="flex items-center justify-between gap-3 border border-cyan-400/15 bg-[#040b12] px-3 py-2 text-xs font-mono"
                        >
                            <div className="min-w-0">
                                <span className="text-cyan-300">{STORE_LABELS[s.store]}</span>
                                <span className="text-slate-400"> — {s.url}</span>
                                {(s.store === "native" || s.separateBackendAccount) && (
                                    <span className="ml-2 text-amber-300">[Backend/Compte séparé]</span>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() =>
                                    setDraft((prev) => ({
                                        ...prev,
                                        stores: prev.stores.filter((item) => item.store !== s.store),
                                    }))
                                }
                                className="text-rose-300 hover:text-rose-200 cursor-pointer"
                                aria-label="Supprimer la boutique"
                            >
                                <Trash2 size={14} />
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            <div className="border border-cyan-400/25 bg-[#071521]/85 backdrop-blur-md p-4 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs uppercase tracking-wider text-cyan-300">
                        Carrousel médias (visionneuse modale)
                    </span>
                    <div>
                        <input
                            ref={galleryInputRef}
                            type="file"
                            accept=".png,.jpg,.jpeg,.webp,.gif,image/*"
                            className="hidden"
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.target.value = "";
                                if (file) void uploadAsset(file, "gallery");
                            }}
                        />
                        <HudButton
                            variant="normal"
                            size="sm"
                            loading={galleryUploading}
                            leftIcon={<UploadCloud size={13} />}
                            onClick={() => galleryInputRef.current?.click()}
                        >
                            Upload image/GIF
                        </HudButton>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                    <label className="flex flex-col gap-1.5 text-xs font-mono">
                        <span className="uppercase tracking-wider text-slate-300">Format</span>
                        <select
                            value={newMediaKind}
                            onChange={(e) => setNewMediaKind(e.target.value as GameMediaKind)}
                            className="border border-cyan-400/25 bg-[#040b12] px-3 py-2 text-slate-100"
                        >
                            <option value="image">Image</option>
                            <option value="gif">GIF</option>
                            <option value="video">Vidéo (MP4/WebM)</option>
                        </select>
                    </label>
                    <HudInput
                        label="URL média"
                        value={newMediaSrc}
                        onChange={(e) => setNewMediaSrc(e.target.value)}
                    />
                    <HudInput
                        label="Légende"
                        value={newMediaCaption}
                        onChange={(e) => setNewMediaCaption(e.target.value)}
                    />
                    <HudButton variant="normal" size="md" leftIcon={<Plus size={14} />} onClick={addGalleryItem}>
                        Ajouter au carrousel
                    </HudButton>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {draft.gallery.map((m) => (
                        <div
                            key={m.id}
                            className="border border-cyan-400/15 bg-[#040b12] p-2.5 flex items-center justify-between gap-2 text-xs font-mono"
                        >
                            <div className="min-w-0">
                                <p className="text-cyan-300 uppercase text-[10px]">{m.kind}</p>
                                <p className="text-slate-200 truncate">{m.caption || m.src}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() =>
                                    setDraft((prev) => ({
                                        ...prev,
                                        gallery: prev.gallery.filter((x) => x.id !== m.id),
                                    }))
                                }
                                className="text-rose-300 hover:text-rose-200 cursor-pointer"
                            >
                                <Trash2 size={14} />
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(["minimum", "recommended"] as const).map((tier) => {
                    const spec = draft.systemRequirements[tier];
                    const updateSpec = (field: keyof typeof spec, value: string) =>
                        setDraft((prev) => ({
                            ...prev,
                            systemRequirements: {
                                ...prev.systemRequirements,
                                [tier]: { ...prev.systemRequirements[tier], [field]: value },
                            },
                        }));

                    return (
                        <div
                            key={tier}
                            className="border border-cyan-400/25 bg-[#071521]/85 backdrop-blur-md p-4 sm:p-5 space-y-3"
                        >
                            <h3 className="font-mono text-xs uppercase tracking-wider text-cyan-300">
                                Configuration {tier === "minimum" ? "minimale" : "recommandée"}
                            </h3>
                            <HudInput label="OS" value={spec.os} onChange={(e) => updateSpec("os", e.target.value)} />
                            <HudInput label="CPU" value={spec.cpu} onChange={(e) => updateSpec("cpu", e.target.value)} />
                            <HudInput label="Mémoire (RAM)" value={spec.memory} onChange={(e) => updateSpec("memory", e.target.value)} />
                            <HudInput label="GPU" value={spec.gpu} onChange={(e) => updateSpec("gpu", e.target.value)} />
                            <HudInput label="Stockage" value={spec.storage} onChange={(e) => updateSpec("storage", e.target.value)} />
                        </div>
                    );
                })}
            </div>

            <div className="border border-amber-400/30 bg-[#071521]/85 backdrop-blur-md p-4 sm:p-6 space-y-4">
                <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-amber-300">
                    <ShieldAlert size={14} /> Droits d&apos;auteur exclusifs (non open-source)
                </span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <HudInput
                        label="Titulaire"
                        value={draft.copyright.holder}
                        onChange={(e) =>
                            setDraft((prev) => ({
                                ...prev,
                                copyright: { ...prev.copyright, holder: e.target.value },
                            }))
                        }
                    />
                    <HudInput
                        label="Année"
                        value={draft.copyright.year}
                        onChange={(e) =>
                            setDraft((prev) => ({
                                ...prev,
                                copyright: { ...prev.copyright, year: e.target.value },
                            }))
                        }
                    />
                </div>
                <HudInput
                    multiline
                    rows={2}
                    label="Mention anti-revendication / interdiction de réutilisation"
                    value={draft.copyright.notice}
                    onChange={(e) =>
                        setDraft((prev) => ({
                            ...prev,
                            copyright: { ...prev.copyright, notice: e.target.value },
                        }))
                    }
                />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border border-cyan-400/25 bg-[#071521]/85 p-4">
                <span className="text-xs font-mono text-emerald-300">
                    {feedback ?? `Route cible : /games/${computedSlug || "..."}`}
                </span>
                <HudButton
                    variant={isValid ? "success" : "normal"}
                    size="lg"
                    disabled={!isValid || bgUploading || wpUploading || galleryUploading}
                    loading={saving}
                    onClick={() => void handleSaveAndSync()}
                >
                    Enregistrer &amp; synchroniser Section 1
                </HudButton>
            </div>
        </section>
    );
};