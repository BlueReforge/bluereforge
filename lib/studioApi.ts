export type HomeSectionKey = | "hero" | "section1" | "section2" | "section3" | "section4" | "section5" | "section6";
export type PageSectionKey = "about" | "careers" | "games" | "minecraft" | "news" | "support";
export type SectionKey = HomeSectionKey | PageSectionKey;
export type MediaKind = "image" | "video" | "youtube";
export type PlatformKey = "pc" | "playstation" | "xbox" | "switch" | "android" | "ios";
export type StoreKey = | "steam" | "epic" | "microsoft" | "xbox_store" | "playstation_store" | "nintendo_eshop" | "play_store" | "app_store" | "native";
export type Section3IconType = "library" | "upload";

export type GameMediaKind = "image" | "video" | "gif";

export interface StaffUser {
    id: number;
    username: string;
    role: string;
}

export interface HeroContentData {
    backgroundSrc: string;
    backgroundType: MediaKind;
    videoPosterSrc?: string;
    headlineLines: string[];
    description: string;
}

export interface UploadResult {
    url: string;
    media_type: "image" | "video";
    filename: string;
    bytes: number;
}

export interface UploadProgressState {
    percent: number;
    status: "idle" | "uploading" | "success" | "error";
    message?: string;
}

export interface StudioGameOption {
    slug: string;
    title: string;
    subtitle?: string;
    year?: string;
}

export interface Section1Slide {
    id: string;
    eyebrow: string;
    title: string;
    genre: string;
    platforms: PlatformKey[];
    release: string;
    backgroundSrc: string;
    backgroundAlt: string;
    gameSlug?: string; // Routes CTA to /games/${gameSlug}
}

export interface Section1ContentData {
    sectionLabel: string;
    slides: Section1Slide[];
}

export interface Section2ContentData {
    eyebrow: string;
    headlineLines: string[];
    description: string;
    backgroundSrc: string;
    backgroundAlt: string;
    studioStartDate: string; // ISO calendar date (YYYY-MM-DD)
    publishedGamesCount: number; // Incremented when creating content with category "game"
    teamMembersCount: number; // Manually updated by CEO/staff
    ctaLabel?: string;
    ctaHref?: string;
}

export interface Section3Pillar {
    title: string; // this string is used for the real function inside the
    description: string;
    iconType: Section3IconType;
    iconValue: string; // Iconify name (e.g. "lucide:compass") or uploaded URL (<= 10 Mo)
}

export interface Section3ContentData {
    eyebrow: string;
    headline: string;
    description: string;
    ctaLabel?: string;
    ctaHref?: string;
    pillars: Section3Pillar[];
}

export interface Section4Card {
    title: string;
    subtitle: string;
    meta?: string;
    gameSlug: string;           // Selected game -> routes to /games/${gameSlug}
    imageSrc: string;           // Card background image
    iconType: "library" | "upload";
    iconValue: string;          // Iconify name or uploaded URL (<= 10 Mo)
}

export interface Section4ContentData {
    eyebrow: string;
    headline: string;
    description: string;
    backgroundSrc: string;
    backgroundAlt: string;
    ctaLabel: string;
    ctaHref: string;            // e.g. "/games" or "/technology"
    cards: Section4Card[];
}

export interface Section5TechItem {
    title: string;
    subtitle: string;
    iconType: Section3IconType; // "library" | "upload"
    iconValue: string;          // Iconify name (e.g. "lucide:eye") or uploaded URL (<= 10 Mo)
}

export interface Section5ContentData {
    eyebrow: string;
    headlineLines: string[];
    description: string;
    backgroundSrc: string;
    backgroundAlt: string;
    ctaLabel: string;
    ctaHref: string;
    items: Section5TechItem[];
}

export interface NewsArticleItem {
    id?: string;
    slug?: string;
    date: string;
    publishedAt?: string;
    title: string;
    href: string;
    imageSrc: string;
    imageAlt?: string;
}

export interface Section6ContentData {
    eyebrow: string;
    headline: string;
    ctaLabel: string;
    ctaHref: string;
    quoteText: string;
    quoteAuthor: string;
    /** Optional cached/synced articles; live Section6 always caps to the latest 3. */
    articles?: NewsArticleItem[];
}

// Output of formatStudioExperience for the Section 2 stat card
export interface StudioExperienceDisplay {
    value: number;
    label: string;
    totalMonths: number;
}

export interface ContentCardItem {
    id?: string;
    slug?: string;
    date?: string;
    publishedAt?: string;
    title: string;
    href?: string;
    imageSrc?: string;
    imageAlt?: string;
}

interface AuthResponse {
    authenticated: boolean;
    user: StaffUser | null;
    session_token?: string | null;
    expires_at?: string | null;
}

interface StoredSession {
    token: string;
    expiresAt: number;
    rememberMe: boolean;
}

export interface SectionDocument<T = unknown> {
    section: SectionKey;
    updatedAt: string | null;
    updatedBy: string | null;
    data?: T;
    items?: T;
}

type IndexedNewsArticle = {
    item: NewsArticleItem;
    ts: number;
    index: number;
};

// Games Tab
export interface GameStoreLink {
    store: StoreKey;
    url: string;
    /** Used when store === "native" (official site with separate backend & account mgmt). */
    separateBackendAccount?: boolean;
    accountNote?: string;
}

export interface GameMediaItem {
    id: string;
    kind: GameMediaKind;
    src: string;
    posterSrc?: string;
    caption?: string;
}

export interface SystemRequirementsSpec {
    os: string;
    cpu: string;
    memory: string;
    gpu: string;
    storage: string;
    notes?: string;
}

export interface GameCopyrightNotice {
    holder: string;
    year: string;
    notice: string;
    allowOpenSource: false; // Explicitly non-open-source
}

export interface StudioGameRecord {
    id: string;
    slug: string;
    title: string;
    subtitle: string;
    description: string;
    genre: string;
    release: string;
    createdAt: string; // ISO timestamp used to pick the 4 latest games for Section 1
    eyebrow?: string;
    backgroundKind: GameMediaKind;
    backgroundSrc: string;
    backgroundAlt: string;
    wallpaperSrc: string;
    platforms: PlatformKey[];
    stores: GameStoreLink[];
    gallery: GameMediaItem[];
    systemRequirements: {
        minimum: SystemRequirementsSpec;
        recommended: SystemRequirementsSpec;
    };
    copyright: GameCopyrightNotice;
}

export const STORE_LABELS: Record<StoreKey, string> = {
    steam: "Steam",
    epic: "Epic Games Store",
    microsoft: "Microsoft Store",
    xbox_store: "Xbox Store",
    playstation_store: "PlayStation Store",
    nintendo_eshop: "Nintendo eShop",
    play_store: "Google Play",
    app_store: "App Store",
    native: "Boutique native (compte & backend dédiés)",
};

export const PLATFORM_LABELS: Record<PlatformKey, string> = {
    pc: "PC",
    playstation: "PlayStation",
    xbox: "Xbox",
    switch: "Nintendo Switch",
    android: "Android",
    ios: "iOS / Apple",
};

export class BackendOfflineError extends Error {
    constructor(message = "Backend Rust hors ligne ou inaccessible.") {
        super(message);
        this.name = "BackendOfflineError";
    }
}

export const IMAGE_LIMIT_BYTES = 60 * 1024 * 1024; // 60 Mo
export const VIDEO_LIMIT_BYTES = 200 * 1024 * 1024; // 200 Mo
export const SECTION3_ICON_MAX_BYTES = 10 * 1024 * 1024; // 10 Mo

const ALLOWED_IMAGE_EXTS = new Set(["png", "jpg", "jpeg", "webp", "gif"]);
const ALLOWED_VIDEO_EXTS = new Set(["mp4", "webm", "mkv", "mov"]);

const API_BASE = (() => {
    const envUrl = (import.meta.env.VITE_API_URL as string | undefined)?.trim();
    if (envUrl) return envUrl.replace(/\/$/, "");
    if (typeof window !== "undefined") {
        return `${window.location.protocol}//${window.location.hostname}:8787`;
    }
    return "http://127.0.0.1:8787";
})();

const STORAGE_KEY = "br_staff_session_v1";

export function getWsUrl(): string {
    return API_BASE.replace(/^http(s?):\/\//, (_, s) => (s ? "wss://" : "ws://")) + "/api/ws";
}

export function extractYouTubeId(input: string): string | null {
    const trimmed = input.trim();
    if (!trimmed) return null;
    const patterns = [
        /(?:youtube\.com\/watch\?v=|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtube\.com\/live\/)([A-Za-z0-9_-]{11})/,
        /youtu\.be\/([A-Za-z0-9_-]{11})/,
    ];
    for (const re of patterns) {
        const match = trimmed.match(re);
        if (match?.[1]) return match[1];
    }
    return null;
}

function saveSession(token: string, rememberMe: boolean, expiresAtIso?: string | null): void {
    const ttlMs = (rememberMe ? 24 : 2) * 60 * 60 * 1000;
    const expiresAt = expiresAtIso ? Date.parse(expiresAtIso) : Date.now() + ttlMs;
    const record: StoredSession = { token, expiresAt, rememberMe };

    clearStoredSession();
    const targetStorage = rememberMe ? window.localStorage : window.sessionStorage;
    targetStorage.setItem(STORAGE_KEY, JSON.stringify(record));
}

function readStoredSession(): StoredSession | null {
    for (const store of [window.sessionStorage, window.localStorage]) {
        const raw = store.getItem(STORAGE_KEY);
        if (!raw) continue;
        try {
            const parsed = JSON.parse(raw) as StoredSession;
            if (!parsed.token || Date.now() >= parsed.expiresAt) {
                store.removeItem(STORAGE_KEY);
                continue;
            }
            return parsed;
        } catch {
            store.removeItem(STORAGE_KEY);
        }
    }
    return null;
}

export function clearStoredSession(): void {
    window.sessionStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(STORAGE_KEY);
}

export function getSessionMeta(): { expiresAt: number; rememberMe: boolean } | null {
    const s = readStoredSession();
    return s ? { expiresAt: s.expiresAt, rememberMe: s.rememberMe } : null;
}

export function getAuthToken(): string | null {
    return readStoredSession()?.token ?? null;
}

export function getApiBaseUrl(): string {
    return API_BASE;
}

function authHeaders(extra?: Record<string, string>): Record<string, string> {
    const session = readStoredSession();
    return {
        ...(extra ?? {}),
        ...(session ? { Authorization: `Bearer ${session.token}` } : {}),
    };
}

export async function authLogin(
    username: string,
    token: string,
    rememberMe: boolean
): Promise<StaffUser> {
    let res: Response;
    try {
        res = await fetch(`${API_BASE}/api/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, token, remember_me: rememberMe }),
        });
    } catch {
        throw new BackendOfflineError();
    }

    if (!res.ok) {
        throw new Error("Identifiants staff invalides ou compte inactif.");
    }

    const body = (await res.json()) as AuthResponse;
    if (!body.authenticated || !body.user || !body.session_token) {
        throw new Error("Authentification refusée.");
    }

    saveSession(body.session_token, rememberMe, body.expires_at);
    return body.user;
}

export async function authMe(): Promise<StaffUser | null> {
    const session = readStoredSession();
    if (!session) return null;

    let res: Response;
    try {
        res = await fetch(`${API_BASE}/api/auth/me`, {
            headers: authHeaders(),
            cache: "no-store",
        });
    } catch {
        throw new BackendOfflineError();
    }

    if (!res.ok) {
        clearStoredSession();
        return null;
    }

    const body = (await res.json()) as AuthResponse;
    if (!body.authenticated || !body.user) {
        clearStoredSession();
        return null;
    }
    return body.user;
}

export async function authLogout(): Promise<void> {
    const session = readStoredSession();
    if (session) {
        await fetch(`${API_BASE}/api/auth/logout`, {
            method: "POST",
            headers: authHeaders(),
        }).catch(() => {});
    }
    clearStoredSession();
}

export async function fetchSectionLive<T = unknown>(
    section: SectionKey,
    timeoutMs = 2500
): Promise<SectionDocument<T>> {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(`${API_BASE}/api/sections/${section}`, {
            headers: authHeaders(),
            cache: "no-store",
            signal: controller.signal,
        });
        if (!res.ok) {
            throw new Error(`Impossible de charger la section ${section} (HTTP ${res.status}).`);
        }
        return (await res.json()) as SectionDocument<T>;
    } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
            throw new BackendOfflineError("Délai dépassé : backend Rust hors ligne.");
        }
        if (err instanceof TypeError) {
            throw new BackendOfflineError();
        }
        throw err;
    } finally {
        window.clearTimeout(timer);
    }
}

export async function fetchSection<T = unknown>(section: SectionKey): Promise<SectionDocument<T>> {
    try {
        return await fetchSectionLive<T>(section, 1500);
    } catch {
        // Backend is offline — fall through to static JSON bundle
    }

    const staticRes = await fetch(`/data/sections/${section}.json`, {
        cache: "no-cache",
    });
    if (!staticRes.ok) {
        throw new Error(`Section ${section} introuvable (API hors ligne & fallback absent).`);
    }
    return (await staticRes.json()) as SectionDocument<T>;
}

export async function checkBackendHealth(timeoutMs = 1800): Promise<boolean> {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(`${API_BASE}/api/sections/hero`, {
            method: "GET",
            cache: "no-store",
            signal: controller.signal,
        });
        return res.ok;
    } catch {
        return false;
    } finally {
        window.clearTimeout(timer);
    }
}

export async function publishSection<T = unknown>(
    section: SectionKey,
    data: T
): Promise<SectionDocument<T>> {
    let res: Response;
    try {
        res = await fetch(`${API_BASE}/api/sections/${section}`, {
            method: "PUT",
            headers: authHeaders({ "Content-Type": "application/json" }),
            body: JSON.stringify({ data }),
        });
    } catch {
        throw new BackendOfflineError();
    }

    if (res.status === 401) {
        clearStoredSession();
        throw new Error("Session expirée. Reconnecte-toi sur /s.");
    }
    if (!res.ok) {
        throw new Error(`Échec de publication pour ${section} (HTTP ${res.status}).`);
    }

    return (await res.json()) as SectionDocument<T>;
}

async function optimizeImageToWebp(file: File): Promise<File> {
    if (file.type === "image/gif") return file;
    const bitmap = await createImageBitmap(file);
    const maxWidth = 1920;
    const scale = bitmap.width > maxWidth ? maxWidth / bitmap.width : 1;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/webp", 0.86)
    );
    if (!blob) return file;
    const stem = file.name.replace(/\.[^.]+$/, "");
    return new File([blob], `${stem}.webp`, { type: "image/webp" });
}

export async function uploadHeroMediaWithProgress(
    file: File,
    onProgress: (state: UploadProgressState) => void
): Promise<UploadResult> {
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    const isImage = file.type.startsWith("image/") || ALLOWED_IMAGE_EXTS.has(ext);
    const isVideo = file.type.startsWith("video/") || ALLOWED_VIDEO_EXTS.has(ext);

    if (isImage && !ALLOWED_IMAGE_EXTS.has(ext)) {
        const err = "Images autorisées : PNG, JPG, JPEG, WEBP, GIF.";
        onProgress({ percent: 0, status: "error", message: err });
        throw new Error(err);
    }
    if (isVideo && !ALLOWED_VIDEO_EXTS.has(ext)) {
        const err = "Vidéos autorisées : MP4, WEBM, MKV, MOV.";
        onProgress({ percent: 0, status: "error", message: err });
        throw new Error(err);
    }
    if (!isImage && !isVideo) {
        const err = "Format non supporté.";
        onProgress({ percent: 0, status: "error", message: err });
        throw new Error(err);
    }
    if (isImage && file.size > IMAGE_LIMIT_BYTES) {
        const err = "L'image dépasse la limite de 60 Mo.";
        onProgress({ percent: 0, status: "error", message: err });
        throw new Error(err);
    }
    if (isVideo && file.size > VIDEO_LIMIT_BYTES) {
        const err = "La vidéo dépasse la limite locale de 200 Mo.";
        onProgress({ percent: 0, status: "error", message: err });
        throw new Error(err);
    }

    onProgress({ percent: 6, status: "uploading", message: "Préparation du média..." });
    const preparedFile = isImage ? await optimizeImageToWebp(file) : file;

    const session = readStoredSession();
    const formData = new FormData();
    formData.append("file", preparedFile);

    return new Promise<UploadResult>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", `${API_BASE}/api/upload`);
        if (session?.token) {
            xhr.setRequestHeader("Authorization", `Bearer ${session.token}`);
        }

        xhr.upload.onprogress = (event) => {
            if (!event.lengthComputable) return;
            const percent = Math.min(99, Math.round((event.loaded / event.total) * 100));
            onProgress({
                percent,
                status: "uploading",
                message: `Transfert en cours... ${percent}%`,
            });
        };

        xhr.onerror = () => {
            const msg = "Erreur réseau pendant l'upload.";
            onProgress({ percent: 100, status: "error", message: msg });
            reject(new BackendOfflineError(msg));
        };

        xhr.onload = () => {
            if (xhr.status === 401) {
                clearStoredSession();
                const msg = "Session expirée. Reconnecte-toi sur /s.";
                onProgress({ percent: 100, status: "error", message: msg });
                reject(new Error(msg));
                return;
            }
            if (xhr.status < 200 || xhr.status >= 300) {
                let serverErr = `Échec de l'upload (HTTP ${xhr.status}).`;
                try {
                    const parsedErr = JSON.parse(xhr.responseText);
                    if (parsedErr?.error) serverErr = parsedErr.error;
                } catch {
                    // ignore
                }
                onProgress({ percent: 100, status: "error", message: serverErr });
                reject(new Error(serverErr));
                return;
            }
            const parsed = JSON.parse(xhr.responseText) as UploadResult;
            onProgress({
                percent: 100,
                status: "success",
                message: `Upload réussi : ${parsed.filename} (${(parsed.bytes / (1024 * 1024)).toFixed(2)} Mo)`,
            });
            resolve(parsed);
        };

        xhr.send(formData);
    });
}

export async function uploadSectionImageWithProgress(
    file: File,
    onProgress: (state: UploadProgressState) => void
): Promise<UploadResult> {
    // Extract normalized lowercase file extension
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    // Verify MIME type or file extension matches the allowed image whitelist
    const isAllowedImage =
        (file.type.startsWith("image/") && ALLOWED_IMAGE_EXTS.has(ext)) ||
        ALLOWED_IMAGE_EXTS.has(ext);

    // Reject videos, documents, or unsupported image extensions immediately
    if (!isAllowedImage) {
        const err = "Images uniquement : PNG, JPG, JPEG, WEBP, GIF.";
        onProgress({ percent: 0, status: "error", message: err });
        throw new Error(err);
    }

    // Enforce the strict 60 Mo ceiling before compressing or uploading
    if (file.size > IMAGE_LIMIT_BYTES) {
        const err = "L'image dépasse la limite maximale de 60 Mo.";
        onProgress({ percent: 0, status: "error", message: err });
        throw new Error(err);
    }

    // Convert static images to optimized WebP (1920px max width) while keeping GIFs animated
    onProgress({ percent: 8, status: "uploading", message: "Optimisation de l'image..." });
    const preparedFile = await optimizeImageToWebp(file);

    // Attach staff Bearer token and multipart FormData payload
    const session = readStoredSession();
    const formData = new FormData();
    formData.append("file", preparedFile);

    // Use XMLHttpRequest so the browser exposes granular upload progress events
    return new Promise<UploadResult>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", `${API_BASE}/api/upload`);
        if (session?.token) {
            xhr.setRequestHeader("Authorization", `Bearer ${session.token}`);
        }

        // Stream real-time upload percentage to the active card's progress bar
        xhr.upload.onprogress = (event) => {
            if (!event.lengthComputable) return;
            const percent = Math.min(99, Math.round((event.loaded / event.total) * 100));
            onProgress({
                percent,
                status: "uploading",
                message: `Transfert en cours... ${percent}%`,
            });
        };

        // Surface network drops as BackendOfflineError so /s can transition cleanly to 503
        xhr.onerror = () => {
            const msg = "Erreur réseau pendant l'upload.";
            onProgress({ percent: 100, status: "error", message: msg });
            reject(new BackendOfflineError(msg));
        };

        // Handle HTTP status responses from the Rust /api/upload endpoint
        xhr.onload = () => {
            if (xhr.status === 401) {
                clearStoredSession();
                const msg = "Session expirée. Reconnecte-toi sur /s.";
                onProgress({ percent: 100, status: "error", message: msg });
                reject(new Error(msg));
                return;
            }
            if (xhr.status < 200 || xhr.status >= 300) {
                let serverErr = `Échec de l'upload (HTTP ${xhr.status}).`;
                try {
                    const parsedErr = JSON.parse(xhr.responseText);
                    if (parsedErr?.error) serverErr = parsedErr.error;
                } catch {
                    // Ignore non-JSON error bodies
                }
                onProgress({ percent: 100, status: "error", message: serverErr });
                reject(new Error(serverErr));
                return;
            }
            const parsed = JSON.parse(xhr.responseText) as UploadResult;
            onProgress({
                percent: 100,
                status: "success",
                message: `Image prête : ${parsed.filename} (${(parsed.bytes / (1024 * 1024)).toFixed(2)} Mo)`,
            });
            resolve(parsed);
        };

        xhr.send(formData);
    });
}

export function formatStudioExperience(
    startDateIso: string,
    now: Date = new Date()
): StudioExperienceDisplay {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startDateIso.trim());
    if (!match) {
        return { value: 0, label: "Mois d'expérience", totalMonths: 0 };
    }

    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    const start = new Date(year, month, day);
    if (Number.isNaN(start.getTime())) {
        return { value: 0, label: "Mois d'expérience", totalMonths: 0 };
    }

    // Calendar month delta adjusted by day-of-month so partial months don't overcount
    let totalMonths =
        (now.getFullYear() - start.getFullYear()) * 12 +
        (now.getMonth() - start.getMonth());
    if (now.getDate() < start.getDate()) {
        totalMonths -= 1;
    }
    totalMonths = Math.max(0, totalMonths);

    // At 12+ months, convert to whole years and pluralize "ans" starting at 2
    if (totalMonths >= 12) {
        const years = Math.floor(totalMonths / 12);
        return {
            value: years,
            label: years === 1 ? "An d'expérience" : "Ans d'expérience",
            totalMonths,
        };
    }

    return {
        value: totalMonths,
        label: "Mois d'expérience",
        totalMonths,
    };
}

export function getIconifySvgUrl(iconName: string): string {
    const trimmed = iconName.trim();
    const parts = trimmed.split(":");
    if (parts.length !== 2 || !parts[0] || !parts[1]) return "";
    return `https://api.iconify.design/${encodeURIComponent(parts[0])}/${encodeURIComponent(parts[1])}.svg`;
}

// Uploads a Section 3 icon image (<= 10 Mo) to the Rust backend
export async function uploadSection3Icon(file: File): Promise<{ url: string }> {
    const allowed = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/svg+xml"];
    if (!allowed.includes(file.type)) {
        throw new Error("Format d'icône non supporté (PNG, JPG, WEBP, GIF, SVG).");
    }
    if (file.size > SECTION3_ICON_MAX_BYTES) {
        throw new Error("L'icône ne doit pas dépasser 10 Mo.");
    }

    const form = new FormData();
    form.append("file", file);

    const res = await fetch("/api/uploads/section3-icon", {
        method: "POST",
        body: form,
        credentials: "include",
    });
    if (res.status === 401) throw new Error("Session expirée.");
    if (!res.ok) throw new Error("Échec de l'upload de l'icône.");
    return (await res.json()) as { url: string };
}

export function slugifyGameName(input: string): string {
    return input
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

// Fetches existing games list for the Section 4 card select menu
export async function fetchGamesCatalog(): Promise<StudioGameOption[]> {
    const res = await fetch("/api/games", { credentials: "include" });
    if (!res.ok) return [];
    const payload = (await res.json()) as { games?: StudioGameOption[] } | StudioGameOption[];
    if (Array.isArray(payload)) return payload;
    return Array.isArray(payload.games) ? payload.games : [];
}

export function extractLatestNewsArticles(raw: unknown, limit = 3): NewsArticleItem[] {
    const list: unknown[] = Array.isArray(raw)
        ? raw
        : raw && typeof raw === "object" && Array.isArray((raw as { items?: unknown[] }).items)
            ? (raw as { items: unknown[] }).items
            : raw && typeof raw === "object" && Array.isArray((raw as { articles?: unknown[] }).articles)
                ? (raw as { articles: unknown[] }).articles
                : [];

    const normalized: IndexedNewsArticle[] = list.flatMap((entry, index): IndexedNewsArticle[] => {
        if (!entry || typeof entry !== "object") return [];
        const cur = entry as Record<string, unknown>;
        const title = typeof cur.title === "string" ? cur.title.trim() : "";
        if (!title) return [];

        const slug = typeof cur.slug === "string" ? cur.slug.trim() : "";
        const rawHref = typeof cur.href === "string" ? cur.href.trim() : "";
        const href = rawHref || (slug ? `/news/${slug}` : "/news");
        const dateStr =
            typeof cur.date === "string"
                ? cur.date.trim()
                : typeof cur.publishedAt === "string"
                    ? cur.publishedAt.trim()
                    : "";
        const parsedTs = Date.parse(dateStr || String(cur.publishedAt ?? cur.createdAt ?? ""));
        const ts = Number.isFinite(parsedTs) ? parsedTs : Number.NEGATIVE_INFINITY;

        const item: NewsArticleItem = {
            date: dateStr,
            title,
            href,
            imageSrc: typeof cur.imageSrc === "string" ? cur.imageSrc.trim() : "",
        };
        if (typeof cur.id === "string") item.id = cur.id;
        if (slug) item.slug = slug;
        if (typeof cur.publishedAt === "string") item.publishedAt = cur.publishedAt;
        if (typeof cur.imageAlt === "string" && cur.imageAlt.trim()) {
            item.imageAlt = cur.imageAlt.trim();
        } else {
            item.imageAlt = title;
        }

        return [{ index, ts, item }];
    });

    const hasDates = normalized.some((x) => Number.isFinite(x.ts));
    const ordered = hasDates
        ? [...normalized].sort((a, b) => (b.ts !== a.ts ? b.ts - a.ts : b.index - a.index))
        : [...normalized].reverse();

    return ordered.slice(0, Math.max(0, limit)).map((x) => x.item);
}

// Games Tab
export function gamesToSection1Slides(games: StudioGameRecord[], limit = 4): Section1Slide[] {
    const slotIds: ("01" | "02" | "03" | "04")[] = ["01", "02", "03", "04"];
    const latest = [...games]
        .sort((a, b) => Date.parse(b.createdAt || "0") - Date.parse(a.createdAt || "0"))
        .slice(0, limit);

    return slotIds.map((slotId, idx) => {
        const g = latest[idx];
        if (!g) {
            return {
                id: slotId,
                eyebrow: "",
                title: "",
                genre: "",
                platforms: [],
                release: "",
                backgroundSrc: "",
                backgroundAlt: "",
                gameSlug: "",
            };
        }
        return {
            id: slotId,
            eyebrow: g.eyebrow?.trim() || `Jeu ${slotId}`,
            title: g.title,
            genre: g.genre,
            platforms: [...g.platforms],
            release: g.release,
            backgroundSrc: g.backgroundSrc || g.wallpaperSrc,
            backgroundAlt: g.backgroundAlt || g.title,
            gameSlug: g.slug,
        };
    });
}

export async function fetchGamesList(): Promise<StudioGameRecord[]> {
    try {
        const res = await fetch(`${API_BASE}/api/games`, {
            headers: authHeaders(),
            cache: "no-store",
        });
        if (!res.ok) return [];
        const payload = (await res.json()) as { games?: StudioGameRecord[] } | StudioGameRecord[];
        return Array.isArray(payload) ? payload : Array.isArray(payload.games) ? payload.games : [];
    } catch {
        return [];
    }
}

export async function upsertGameAndSyncSection1(
    game: StudioGameRecord,
    currentSection1Label = ""
): Promise<StudioGameRecord> {
    let res: Response;
    try {
        res = await fetch(`${API_BASE}/api/games`, {
            method: "POST",
            headers: { "Content-Type": "application/json", ...authHeaders() },
            body: JSON.stringify(game),
        });
    } catch {
        throw new BackendOfflineError();
    }
    if (res.status === 401) {
        clearStoredSession();
        throw new Error("Session expirée. Reconnecte-toi sur /s.");
    }
    if (!res.ok) throw new Error("Échec de l'enregistrement du jeu.");

    const saved = (await res.json().catch(() => game)) as StudioGameRecord;
    const allGames = await fetchGamesList();
    const merged = allGames.some((g) => g.slug === saved.slug)
        ? allGames.map((g) => (g.slug === saved.slug ? saved : g))
        : [saved, ...allGames];

    const section1Payload: Section1ContentData = {
        sectionLabel: currentSection1Label,
        slides: gamesToSection1Slides(merged, 4),
    };
    await publishSection("section1", section1Payload);
    return saved;
}

export async function fetchGamesListWithStaticFallback(): Promise<StudioGameRecord[]> {
    const live = await fetchGamesList();
    if (live.length > 0) return live;

    try {
        const res = await fetch("/data/sections/games.json", { cache: "no-store" });
        if (!res.ok) return [];
        const raw = (await res.json()) as
            | StudioGameRecord[]
            | { games?: StudioGameRecord[]; data?: { games?: StudioGameRecord[] } };
        if (Array.isArray(raw)) return raw;
        if (Array.isArray(raw.games)) return raw.games;
        if (raw.data && Array.isArray(raw.data.games)) return raw.data.games;
        return [];
    } catch {
        return [];
    }
}