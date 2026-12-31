"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { extractYouTubeId, type MediaKind } from "../lib/studioApi";

export interface MediaPlayerProps {
    src: string;
    mediaType?: MediaKind;
    alt?: string;
    posterSrc?: string;
    className?: string;
    eager?: boolean;
    onMediaMissing?: (src: string) => void;
}

declare global {
    interface Window {
        YT?: {
            Player: new (
                elementId: string | HTMLElement,
                options: {
                    videoId: string;
                    playerVars?: Record<string, string | number>;
                    events?: {
                        onReady?: (event: { target: YTPlayerInstance }) => void;
                        onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
                    };
                }
            ) => YTPlayerInstance;
            PlayerState?: {
                ENDED: number;
                PLAYING: number;
            };
        };
        onYouTubeIframeAPIReady?: () => void;
    }
}

interface YTPlayerInstance {
    mute: () => void;
    playVideo: () => void;
    seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
    unloadModule?: (moduleName: string) => void;
    setOption?: (module: string, option: string, value: unknown) => void;
    destroy: () => void;
}

let ytApiPromise: Promise<void> | null = null;

function loadYouTubeIframeApi(): Promise<void> {
    if (typeof window === "undefined") return Promise.resolve();
    if (window.YT?.Player) return Promise.resolve();
    if (ytApiPromise) return ytApiPromise;

    ytApiPromise = new Promise<void>((resolve) => {
        const prevReady = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
            prevReady?.();
            resolve();
        };

        if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
            const tag = document.createElement("script");
            tag.src = "https://www.youtube.com/iframe_api";
            tag.async = true;
            document.head.appendChild(tag);
        }
    });

    return ytApiPromise;
}

function stripYouTubeCaptions(player: YTPlayerInstance) {
    try {
        player.unloadModule?.("captions");
        player.unloadModule?.("cc");
        player.setOption?.("captions", "track", {});
        player.setOption?.("cc", "track", {});
    } catch {
        // ignore if player module is not yet mounted
    }
}

const YouTubeBackgroundCover: React.FC<{ videoId: string; title: string; className?: string }> = ({
                                                                                                      videoId,
                                                                                                      title,
                                                                                                      className = "",
                                                                                                  }) => {
    const reactId = useId().replace(/:/g, "");
    const hostRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        let destroyed = false;
        let player: YTPlayerInstance | null = null;

        const clearMediaSession = () => {
            if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
            try {
                navigator.mediaSession.metadata = null;
                navigator.mediaSession.playbackState = "none";
                const actions: MediaSessionAction[] = [
                    "play",
                    "pause",
                    "previoustrack",
                    "nexttrack",
                    "seekbackward",
                    "seekforward",
                ];
                for (const action of actions) {
                    navigator.mediaSession.setActionHandler(action, null);
                }
            } catch {
                // ignore unsupported browsers
            }
        };

        clearMediaSession();

        loadYouTubeIframeApi().then(() => {
            if (destroyed || !hostRef.current || !window.YT?.Player) return;

            hostRef.current.innerHTML = "";
            const mountNode = document.createElement("div");
            mountNode.id = `yt-bg-${reactId}-${videoId}`;
            mountNode.setAttribute("aria-label", title);
            hostRef.current.appendChild(mountNode);

            player = new window.YT.Player(mountNode, {
                videoId,
                playerVars: {
                    autoplay: 1,
                    mute: 1,
                    loop: 1,
                    playlist: videoId,
                    controls: 0,
                    disablekb: 1,
                    enablejsapi: 1,
                    fs: 0,
                    iv_load_policy: 3,
                    modestbranding: 1,
                    playsinline: 1,
                    rel: 0,
                    cc_load_policy: 0,
                    origin: window.location.origin,
                },
                events: {
                    onReady: (e) => {
                        if (destroyed) return;
                        e.target.mute();
                        stripYouTubeCaptions(e.target);
                        e.target.playVideo();
                        clearMediaSession();
                    },
                    onStateChange: (e) => {
                        if (destroyed) return;
                        stripYouTubeCaptions(e.target);
                        clearMediaSession();
                        if (e.data === 0) {
                            e.target.seekTo(0, true);
                            e.target.playVideo();
                        }
                    },
                },
            });
        });

        return () => {
            destroyed = true;
            clearMediaSession();
            try {
                player?.destroy();
            } catch {
                // ignore
            }
        };
    }, [videoId, reactId, title]);

    return (
        <div
            className={`pointer-events-none relative h-full w-full overflow-hidden select-none bg-zinc-950 ${className}`}
        >
            <div
                ref={hostRef}
                className="pointer-events-none absolute top-1/2 left-1/2 h-[124%] w-[124%] min-h-[70vw] min-w-[205svh] -translate-x-1/2 -translate-y-1/2 [&_iframe]:h-full [&_iframe]:w-full [&_iframe]:border-0"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-zinc-950/15"
            />
        </div>
    );
};

function inferMediaType(src: string, explicit?: MediaKind): MediaKind {
    if (explicit) return explicit;
    if (extractYouTubeId(src)) return "youtube";
    const ext = src.split("?")[0].split(".").pop()?.toLowerCase() ?? "";
    if (["mp4", "webm", "mkv", "mov"].includes(ext)) return "video";
    return "image";
}

export const MediaPlayer: React.FC<MediaPlayerProps> = ({src, mediaType, alt = "", posterSrc, className = "", eager = true, onMediaMissing}) => {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);

    useEffect(() => {
        setFailedSrc(null);
    }, [src]);

    const resolvedType = useMemo(() => inferMediaType(src, mediaType), [src, mediaType]);
    const ytId = useMemo(
        () => (resolvedType === "youtube" ? extractYouTubeId(src) : null),
        [resolvedType, src]
    );

    if (!src || failedSrc === src) return null;

    const handleMissing = () => {
        setFailedSrc(src);
        onMediaMissing?.(src);
    };

    if (resolvedType === "youtube" && ytId) {
        return (
            <YouTubeBackgroundCover
                videoId={ytId}
                title={alt || "Hero background video"}
                className={className}
            />
        );
    }

    if (resolvedType === "video") {
        return (
            <video
                key={src}
                src={src}
                poster={posterSrc || undefined}
                autoPlay
                muted
                loop
                playsInline
                controls={false}
                disablePictureInPicture
                controlsList="nodownload noplaybackrate noremoteplayback"
                preload={eager ? "auto" : "metadata"}
                onError={handleMissing}
                className={`pointer-events-none h-full w-full object-cover object-[65%_center] sm:object-center ${className}`}
            />
        );
    }

    return (
        <img
            src={src}
            alt={alt}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            onError={handleMissing}
            className={`h-full w-full object-cover object-[65%_center] sm:object-center ${className}`}
        />
    );
};