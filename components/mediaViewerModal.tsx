"use client";

import React, { useEffect } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { GameMediaItem } from "../lib/studioApi";

interface MediaViewerModalProps {
    items: GameMediaItem[];
    activeIndex: number | null;
    onClose: () => void;
    onChangeIndex: (nextIndex: number) => void;
}

export const MediaViewerModal: React.FC<MediaViewerModalProps> = ({
                                                                      items,
                                                                      activeIndex,
                                                                      onClose,
                                                                      onChangeIndex,
                                                                  }) => {
    const isOpen = activeIndex !== null && items.length > 0;
    const current = isOpen ? items[activeIndex] : null;

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
            if (e.key === "ArrowRight") onChangeIndex((activeIndex + 1) % items.length);
            if (e.key === "ArrowLeft") onChangeIndex((activeIndex - 1 + items.length) % items.length);
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [isOpen, activeIndex, items.length, onClose, onChangeIndex]);

    if (!isOpen || !current) return null;

    const mediaKey = `${current.id}-${current.kind}-${current.src}-${activeIndex}`;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={current.caption || "Visionneuse média"}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 sm:p-8"
            onClick={onClose}
        >
            <div
                className="relative flex w-full max-w-6xl flex-col gap-3 border border-white/15 bg-zinc-950 p-3 sm:p-5"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-2.5">
                    <span className="font-mono text-xs uppercase tracking-widest text-zinc-300">
                        {activeIndex + 1} / {items.length} — {current.caption || current.kind.toUpperCase()}
                    </span>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Fermer"
                        className="inline-flex h-8 w-8 items-center justify-center border border-white/20 text-zinc-200 hover:bg-white hover:text-zinc-950 transition-colors"
                    >
                        <X size={16} />
                    </button>
                </div>

                <div className="relative flex max-h-[75vh] min-h-64 items-center justify-center overflow-hidden bg-black">
                    {current.kind === "video" ? (
                        <video
                            key={mediaKey}
                            src={current.src}
                            poster={current.posterSrc}
                            controls
                            autoPlay
                            playsInline
                            controlsList="nodownload"
                            onContextMenu={(e) => e.preventDefault()}
                            className="max-h-[75vh] w-full object-contain"
                        />
                    ) : (
                        <img
                            key={mediaKey}
                            src={current.src}
                            alt={current.caption || "Aperçu du jeu"}
                            draggable={false}
                            onContextMenu={(e) => e.preventDefault()}
                            className="max-h-[75vh] w-full object-contain select-none"
                        />
                    )}

                    {items.length > 1 && (
                        <>
                            <button
                                type="button"
                                onClick={() => onChangeIndex((activeIndex - 1 + items.length) % items.length)}
                                aria-label="Média précédent"
                                className="absolute left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center border border-white/25 bg-zinc-950/80 text-white hover:bg-white hover:text-zinc-950"
                            >
                                <ChevronLeft size={18} />
                            </button>
                            <button
                                type="button"
                                onClick={() => onChangeIndex((activeIndex + 1) % items.length)}
                                aria-label="Média suivant"
                                className="absolute right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center border border-white/25 bg-zinc-950/80 text-white hover:bg-white hover:text-zinc-950"
                            >
                                <ChevronRight size={18} />
                            </button>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};