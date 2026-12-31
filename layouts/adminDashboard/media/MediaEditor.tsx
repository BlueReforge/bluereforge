"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, FolderOpen, Pencil, RefreshCw, Trash2, Wand2, X } from "lucide-react";
import { HudButton } from "../../../components/hudButton";
import { HudInput } from "../../../components/hudInput";
import {
    BackendOfflineError,
    getApiBaseUrl,
    getAuthToken,
} from "../../../lib/studioApi";

export interface MediaFileItem {
    name: string;
    url: string;
    sizeBytes: number;
    isUsed: boolean;
    usedIn: string[];
}

interface MediaEditorProps {
    onBackendOffline: () => void;
    onSessionExpired?: () => void;
    onError: (msg: string | null) => void;
}

function apiUrl(path: string): string {
    const base = getApiBaseUrl().replace(/\/+$/, "");
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    return `${base}${cleanPath}`;
}

function mediaFetchInit(init?: RequestInit): RequestInit {
    const headers = new Headers(init?.headers);
    const token = getAuthToken();
    if (token && !headers.has("Authorization")) {
        headers.set("Authorization", `Bearer ${token}`);
    }
    return {
        credentials: "include",
        cache: "no-store",
        ...init,
        headers,
    };
}

function resolveMediaSrc(url: string, name: string): string {
    const raw = (url || `/uploads/${name}`).trim();
    if (/^https?:\/\//i.test(raw)) return raw;
    return apiUrl(raw);
}

function normalizeMediaFiles(raw: unknown): MediaFileItem[] {
    const list = Array.isArray((raw as { files?: unknown })?.files)
        ? (raw as { files: unknown[] }).files
        : [];
    return list
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
        .map((item) => {
            const name = typeof item.name === "string" ? item.name : "";
            const usedIn = Array.isArray(item.usedIn)
                ? item.usedIn.filter((u): u is string => typeof u === "string")
                : [];
            return {
                name,
                url: typeof item.url === "string" ? item.url : `/uploads/${name}`,
                sizeBytes:
                    typeof item.sizeBytes === "number" && Number.isFinite(item.sizeBytes)
                        ? item.sizeBytes
                        : 0,
                isUsed: typeof item.isUsed === "boolean" ? item.isUsed : usedIn.length > 0,
                usedIn,
            };
        })
        .filter((item) => item.name.length > 0);
}

export const MediaEditor: React.FC<MediaEditorProps> = ({
                                                            onBackendOffline,
                                                            onSessionExpired,
                                                            onError,
                                                        }) => {
    const [files, setFiles] = useState<MediaFileItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [editingName, setEditingName] = useState<string | null>(null);
    const [draftName, setDraftName] = useState("");
    const [busyAction, setBusyAction] = useState<string | null>(null);
    const [purging, setPurging] = useState(false);
    const [statusMsg, setStatusMsg] = useState<string | null>(null);

    const didFetchRef = useRef(false);
    const inFlightRef = useRef(false);
    const callbacksRef = useRef({ onBackendOffline, onSessionExpired, onError });
    // eslint-disable-next-line react-hooks/refs
    callbacksRef.current = { onBackendOffline, onSessionExpired, onError };

    const lastErrorRef = useRef<string | null>(null);
    const hasTrippedOfflineRef = useRef(false);
    const abortRef = useRef<AbortController | null>(null);

    const reportError = useCallback((msg: string | null) => {
        if (lastErrorRef.current === msg) return;
        lastErrorRef.current = msg;
        callbacksRef.current.onError(msg);
    }, []);

    const handleHttpStatus = useCallback(
        (status: number, fallbackLabel: string) => {
            if (status === 401) {
                reportError(
                    "401 sur /api/media : session expirée ou jeton Bearer absent. Reconnecte-toi sur /s."
                );
                return;
            }
            if (status === 502 || status === 503 || status === 504) {
                if (!hasTrippedOfflineRef.current) {
                    hasTrippedOfflineRef.current = true;
                    callbacksRef.current.onBackendOffline();
                }
                return;
            }
            reportError(`${fallbackLabel} (HTTP ${status}).`);
        },
        [reportError]
    );

    const loadFiles = useCallback(
        async (force = false) => {
            if (inFlightRef.current && !force) return;
            if (!force && didFetchRef.current) return;

            didFetchRef.current = true;
            inFlightRef.current = true;
            const controller = new AbortController();
            abortRef.current = controller;

            setLoading(true);
            try {
                const res = await fetch(
                    apiUrl("/api/media"),
                    mediaFetchInit({ signal: controller.signal })
                );
                if (!res.ok) {
                    handleHttpStatus(res.status, "Impossible de charger les médias");
                    return;
                }
                hasTrippedOfflineRef.current = false;
                reportError(null);
                const data: unknown = await res.json();
                setFiles(normalizeMediaFiles(data));
            } catch (err) {
                if (err instanceof DOMException && err.name === "AbortError") {
                    didFetchRef.current = false;
                    return;
                }
                if (err instanceof BackendOfflineError || err instanceof TypeError) {
                    reportError("Backend hors ligne ou inaccessible sur /api/media.");
                    return;
                }
                reportError(err instanceof Error ? err.message : "Erreur de chargement.");
            } finally {
                if (abortRef.current === controller) {
                    abortRef.current = null;
                }
                inFlightRef.current = false;
                setLoading(false);
            }
        },
        [handleHttpStatus, reportError]
    );

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        void loadFiles(false);
    }, [loadFiles]);

    const handleRename = async (fromName: string) => {
        const toName = draftName.trim();
        if (!toName || toName === fromName) {
            setEditingName(null);
            return;
        }
        setBusyAction(`rename:${fromName}`);
        reportError(null);
        try {
            const res = await fetch(
                apiUrl("/api/media/rename"),
                mediaFetchInit({
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ from_name: fromName, to_name: toName }),
                })
            );
            if (!res.ok) {
                handleHttpStatus(res.status, "Renommage impossible");
                return;
            }
            setEditingName(null);
            setStatusMsg(`Renommé en ${toName} et références JSON mises à jour.`);
            await loadFiles(true);
        } catch (err) {
            if (err instanceof BackendOfflineError || err instanceof TypeError) {
                reportError("Backend hors ligne.");
                return;
            }
            reportError(err instanceof Error ? err.message : "Erreur de renommage.");
        } finally {
            setBusyAction(null);
        }
    };

    const handleDelete = async (name: string) => {
        setBusyAction(`delete:${name}`);
        reportError(null);
        try {
            const res = await fetch(
                apiUrl(`/api/media/${encodeURIComponent(name)}`),
                mediaFetchInit({ method: "DELETE" })
            );
            if (!res.ok && res.status !== 204) {
                handleHttpStatus(res.status, "Suppression impossible");
                return;
            }
            if (editingName === name) setEditingName(null);
            setStatusMsg(`Supprimé : ${name}`);
            await loadFiles(true);
        } catch (err) {
            if (err instanceof BackendOfflineError || err instanceof TypeError) {
                reportError("Backend hors ligne.");
                return;
            }
            reportError("Impossible de supprimer le média.");
        } finally {
            setBusyAction(null);
        }
    };

    const handlePurgeUnused = async () => {
        setPurging(true);
        reportError(null);
        try {
            const res = await fetch(
                apiUrl("/api/media/purge-unused"),
                mediaFetchInit({ method: "POST" })
            );
            if (!res.ok) {
                handleHttpStatus(res.status, "Purge impossible");
                return;
            }
            const payload = (await res.json()) as { deleted?: unknown };
            const deletedCount = Array.isArray(payload.deleted) ? payload.deleted.length : 0;
            setEditingName(null);
            setStatusMsg(`Purge terminée : ${deletedCount} fichier(s) supprimé(s).`);
            await loadFiles(true);
        } catch (err) {
            if (err instanceof BackendOfflineError || err instanceof TypeError) {
                reportError("Backend hors ligne.");
                return;
            }
            reportError("Échec de la purge des fichiers inutilisés.");
        } finally {
            setPurging(false);
        }
    };

    const unusedCount = useMemo(() => files.filter((f) => !f.isUsed).length, [files]);

    return (
        <section className="space-y-5">
            <div className="border border-cyan-400/25 bg-[#071521]/85 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                <div className="font-mono text-xs text-cyan-300 space-y-1">
                    <p className="inline-flex items-center gap-2 uppercase tracking-wider">
                        <FolderOpen size={14} /> Gestionnaire Uploads ({files.length} fichiers • {unusedCount} inutilisés)
                    </p>
                    {statusMsg && <p className="text-emerald-300">{statusMsg}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <HudButton
                        variant="normal"
                        size="sm"
                        loading={loading}
                        leftIcon={<RefreshCw size={13} />}
                        onClick={() => void loadFiles(true)}
                    >
                        Rafraîchir
                    </HudButton>
                    <HudButton
                        variant="danger"
                        size="sm"
                        loading={purging}
                        disabled={unusedCount === 0 || busyAction !== null}
                        leftIcon={<Wand2 size={13} />}
                        onClick={() => void handlePurgeUnused()}
                    >
                        Purger inutilisés ({unusedCount})
                    </HudButton>
                </div>
            </div>

            {loading && files.length === 0 ? (
                <p className="font-mono text-xs text-slate-400">Chargement des médias...</p>
            ) : files.length === 0 ? (
                <div className="border border-cyan-400/15 bg-[#040b12]/80 p-6 font-mono text-xs text-slate-400">
                    Aucun fichier trouvé dans le dossier d&apos;uploads.
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {files.map((file) => {
                        const isVideo = /\.(mp4|webm|mov)$/i.test(file.name);
                        const isEditing = editingName === file.name;
                        const isBusy = busyAction !== null || purging;
                        const mediaSrc = resolveMediaSrc(file.url, file.name);

                        return (
                            <article key={file.name} className="border border-cyan-400/20 bg-[#040b12]/90 p-3 space-y-3">
                                <div className="h-36 overflow-hidden border border-white/10 bg-zinc-950 flex items-center justify-center">
                                    {isVideo ? (
                                        <video
                                            src={mediaSrc}
                                            muted
                                            playsInline
                                            preload="metadata"
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <img
                                            src={mediaSrc}
                                            alt={file.name}
                                            loading="lazy"
                                            className="h-full w-full object-cover"
                                        />
                                    )}
                                </div>

                                {isEditing ? (
                                    <div className="flex items-end gap-1.5">
                                        <div className="flex-1 min-w-0">
                                            <HudInput
                                                label="Nouveau nom"
                                                value={draftName}
                                                onChange={(e) => setDraftName(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === "Enter") {
                                                        e.preventDefault();
                                                        void handleRename(file.name);
                                                    } else if (e.key === "Escape") {
                                                        setEditingName(null);
                                                    }
                                                }}
                                            />
                                        </div>
                                        <HudButton
                                            variant="success"
                                            size="sm"
                                            disabled={isBusy}
                                            aria-label="Valider le renommage"
                                            onClick={() => void handleRename(file.name)}
                                        >
                                            <Check size={14} />
                                        </HudButton>
                                        <HudButton
                                            variant="normal"
                                            size="sm"
                                            disabled={isBusy}
                                            aria-label="Annuler le renommage"
                                            onClick={() => setEditingName(null)}
                                        >
                                            <X size={14} />
                                        </HudButton>
                                    </div>
                                ) : (
                                    <p className="font-mono text-xs text-slate-100 truncate" title={file.name}>
                                        {file.name}
                                    </p>
                                )}

                                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                                    <span className={file.isUsed ? "text-emerald-300" : "text-amber-300"}>
                                        {file.isUsed ? `Utilisé (${file.usedIn.join(", ")})` : "Inutilisé"}
                                    </span>
                                    <span className="text-slate-400 shrink-0">
                                        {(file.sizeBytes / 1024).toFixed(1)} Ko
                                    </span>
                                </div>

                                <div className="flex items-center justify-end gap-2 border-t border-cyan-400/15 pt-2">
                                    <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => {
                                            setEditingName(file.name);
                                            setDraftName(file.name);
                                        }}
                                        className="inline-flex items-center gap-1 border border-cyan-400/30 px-2.5 py-1 font-mono text-[11px] text-cyan-200 hover:bg-cyan-400/15 disabled:opacity-50 cursor-pointer"
                                    >
                                        <Pencil size={12} /> Renommer
                                    </button>
                                    <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => void handleDelete(file.name)}
                                        className="inline-flex items-center gap-1 border border-rose-500/40 px-2.5 py-1 font-mono text-[11px] text-rose-300 hover:bg-rose-500/15 disabled:opacity-50 cursor-pointer"
                                    >
                                        <Trash2 size={12} /> Supprimer
                                    </button>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}
        </section>
    );
};