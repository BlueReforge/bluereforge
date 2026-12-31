"use client";

import React, { useMemo, useState } from "react";
import { ExternalLink, ShieldAlert, Sparkles } from "lucide-react";
import { MediaViewerModal } from "../../../components/mediaViewerModal";
import { PLATFORM_LABELS, STORE_LABELS, type StudioGameRecord } from "../../../lib/studioApi";

export const ModelDetailPage: React.FC<{ game: StudioGameRecord }> = ({ game }) => {
    const [viewerIndex, setViewerIndex] = useState<number | null>(null);
    const [carouselOffset, setCarouselOffset] = useState(0);

    const viewerItems = useMemo(() => {
        if (!game.wallpaperSrc) return game.gallery;
        const exists = game.gallery.some((m) => m.src === game.wallpaperSrc);
        if (exists) return game.gallery;
        return [
            {
                id: "wallpaper",
                kind: "image" as const,
                src: game.wallpaperSrc,
                caption: `${game.title} wallpaper`,
            },
            ...game.gallery,
        ];
    }, [game.gallery, game.title, game.wallpaperSrc]);

    const visibleGallery = useMemo(() => {
        if (game.gallery.length <= 3) return game.gallery;
        return Array.from({ length: 3 }, (_, i) => game.gallery[(carouselOffset + i) % game.gallery.length]);
    }, [game.gallery, carouselOffset]);

    return (
        <article className="min-h-screen bg-zinc-950 text-foreground">
            {/* Full-width Hero Background + Black Backdrop Gradient */}
            <header className="relative overflow-hidden border-b border-white/10 py-24 sm:py-32 px-4 sm:px-6 lg:px-10">
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
                    {game.backgroundKind === "video" ? (
                        <video
                            src={game.backgroundSrc}
                            poster={game.wallpaperSrc || undefined}
                            autoPlay
                            muted
                            loop
                            playsInline
                            className="h-full w-full object-cover opacity-55"
                        />
                    ) : (
                        <img
                            src={game.backgroundSrc || game.wallpaperSrc}
                            alt={game.backgroundAlt || game.title}
                            className="h-full w-full object-cover opacity-55"
                        />
                    )}
                    <div className="absolute inset-0 bg-linear-to-t from-zinc-950 via-zinc-950/75 to-black/80" />
                </div>

                <div className="relative z-10 mx-auto max-w-400 space-y-6">
                    <p className="font-mono text-xs uppercase tracking-[0.25em] text-cyan-300">
                        {game.eyebrow || game.genre} • {game.release}
                    </p>
                    <h1 className="text-3xl sm:text-5xl lg:text-6xl font-normal uppercase tracking-[0.08em]">
                        {game.title}
                    </h1>
                    {game.subtitle && (
                        <p className="text-lg sm:text-xl text-zinc-200 max-w-3xl">{game.subtitle}</p>
                    )}
                    <p className="block w-full max-w-3xl min-w-0 text-sm sm:text-base leading-relaxed text-zinc-300 break-all">
                        {game.description}
                    </p>

                    {/* Platforms */}
                    <div className="flex flex-wrap gap-2 pt-2">
                        {game.platforms.map((p) => (
                            <span
                                key={p}
                                className="border border-white/20 bg-black/60 px-3 py-1 font-mono text-xs uppercase tracking-wider text-zinc-100"
                            >
                                {PLATFORM_LABELS[p]}
                            </span>
                        ))}
                    </div>

                    {/* Stores */}
                    <div className="flex flex-wrap gap-3 pt-2">
                        {game.stores.map((s) => (
                            <a
                                key={`${s.store}-${s.url}`}
                                href={s.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 border border-cyan-400/40 bg-cyan-950/40 px-4 py-2 text-xs font-mono uppercase tracking-wider text-cyan-200 hover:bg-cyan-400 hover:text-zinc-950 transition-colors"
                            >
                                <span>{STORE_LABELS[s.store]}</span>
                                <ExternalLink size={13} />
                            </a>
                        ))}
                    </div>

                    {game.stores.some((s) => s.store === "native" || s.separateBackendAccount) && (
                        <p className="text-xs font-mono text-amber-300/90">
                            Boutique native : backend et gestion de compte indépendants du portail studio.
                        </p>
                    )}
                </div>
            </header>

            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-10 py-14 space-y-12">
                {/* Wallpaper Showcase */}
                {game.wallpaperSrc && (
                    <section className="space-y-3">
                        <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-zinc-400">
                            Fond d&apos;écran officiel
                        </h2>
                        <button
                            type="button"
                            onClick={() => {
                                const idx = viewerItems.findIndex((m) => m.src === game.wallpaperSrc);
                                setViewerIndex(idx >= 0 ? idx : 0);
                            }}
                            className="group relative block w-full overflow-hidden border border-white/15 bg-zinc-900"
                        >
                            <img
                                src={game.wallpaperSrc}
                                alt={`${game.title} wallpaper`}
                                className="h-72 sm:h-120 w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                            />
                        </button>
                    </section>
                )}

                {/* Media Carousel */}
                {game.gallery.length > 0 && (
                    <section className="space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-zinc-400 inline-flex items-center gap-2">
                                <Sparkles size={14} /> Galerie médias (images, GIFs, vidéos)
                            </h2>
                            {game.gallery.length > 3 && (
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setCarouselOffset((c) => (c - 1 + game.gallery.length) % game.gallery.length)
                                        }
                                        className="border border-white/20 px-3 py-1 font-mono text-xs hover:bg-white hover:text-zinc-950"
                                    >
                                        Préc.
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setCarouselOffset((c) => (c + 1) % game.gallery.length)}
                                        className="border border-white/20 px-3 py-1 font-mono text-xs hover:bg-white hover:text-zinc-950"
                                    >
                                        Suiv.
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {visibleGallery.map((media) => {
                                const realIndex = viewerItems.findIndex((m) => m.id === media.id && m.src === media.src);
                                return (
                                    <button
                                        key={media.id}
                                        type="button"
                                        onClick={() => setViewerIndex(realIndex >= 0 ? realIndex : 0)}
                                        className="group relative h-56 overflow-hidden border border-white/15 bg-zinc-900 text-left"
                                    >
                                        {media.kind === "video" ? (
                                            <video
                                                src={media.src}
                                                poster={media.posterSrc}
                                                muted
                                                playsInline
                                                className="h-full w-full object-cover opacity-85 group-hover:opacity-100"
                                            />
                                        ) : (
                                            <img
                                                src={media.src}
                                                alt={media.caption || game.title}
                                                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                            />
                                        )}
                                        <span className="absolute bottom-2 left-2 border border-white/20 bg-black/75 px-2 py-0.5 font-mono text-[10px] uppercase">
                                            {media.kind}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </section>
                )}

                <hr className="border-white/15" />

                {/* System Requirements */}
                <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {(["minimum", "recommended"] as const).map((tier) => {
                        const spec = game.systemRequirements[tier];
                        return (
                            <div key={tier} className="border border-white/15 bg-zinc-900/40 p-5 space-y-2">
                                <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-300">
                                    Configuration {tier === "minimum" ? "minimale" : "recommandée"}
                                </h3>
                                <dl className="grid grid-cols-3 gap-y-2 text-xs">
                                    <dt className="text-zinc-400">OS</dt>
                                    <dd className="col-span-2 text-zinc-100">{spec.os || "—"}</dd>
                                    <dt className="text-zinc-400">CPU</dt>
                                    <dd className="col-span-2 text-zinc-100">{spec.cpu || "—"}</dd>
                                    <dt className="text-zinc-400">Mémoire</dt>
                                    <dd className="col-span-2 text-zinc-100">{spec.memory || "—"}</dd>
                                    <dt className="text-zinc-400">GPU</dt>
                                    <dd className="col-span-2 text-zinc-100">{spec.gpu || "—"}</dd>
                                    <dt className="text-zinc-400">Stockage</dt>
                                    <dd className="col-span-2 text-zinc-100">{spec.storage || "—"}</dd>
                                </dl>
                                {spec.notes && <p className="text-xs text-zinc-400 pt-1">{spec.notes}</p>}
                            </div>
                        );
                    })}
                </section>

                {/* Proprietary Copyright & Anti-Claim Block */}
                <section className="border border-amber-400/30 bg-amber-950/15 p-5 space-y-2">
                    <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-amber-300">
                        <ShieldAlert size={15} />
                        <span>
                            © {game.copyright.year} {game.copyright.holder} — Tous droits réservés (Propriété exclusive)
                        </span>
                    </div>
                    <p className="text-xs leading-relaxed text-zinc-300">
                        {game.copyright.notice ||
                            "Ce jeu, ses illustrations, vidéos, identifiants et métadonnées sont la propriété exclusive du studio. Toute revendication non autorisée, extraction, retransmission, revente ou réutilisation open-source / publique est strictement interdite."}
                    </p>
                </section>
            </div>

            <MediaViewerModal
                items={viewerItems}
                activeIndex={viewerIndex}
                onClose={() => setViewerIndex(null)}
                onChangeIndex={setViewerIndex}
            />
        </article>
    );
};