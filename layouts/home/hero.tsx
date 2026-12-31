"use client";

import React, { useEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";
import { animate, cubicBezier, type JSAnimation } from "animejs";
import { Button } from "../../components/button.tsx";
import { MediaPlayer } from "../../components/mediaPlayer.tsx";
import type { MediaKind } from "../../lib/studioApi.ts";

export type BezierEase = ReturnType<typeof cubicBezier>;

export interface HeroProps {
    backgroundSrc: string;
    backgroundAlt?: string;
    backgroundType: MediaKind;
    videoPosterSrc?: string;
    headlineLines: string[];
    description: string;
    primaryCtaLabel?: string;
    primaryCtaHref?: string;
    secondaryCtaLabel?: string;
    secondaryCtaHref?: string;
    metaItems?: string[];
    bottomPromptLabel?: string;
    bezierEase?: BezierEase;
    mediaDuration?: number;
    hrDuration?: number;
    headlineCharDelay?: number;
    descriptionDuration?: number;
    actionsDuration?: number;
    metaCharDelay?: number;
    className?: string;
}

const BEZIER_OUT = cubicBezier(0.122, 0.923, 0.474, 1.001);
const MEDIA_EASE = cubicBezier(0.16, 1, 0.3, 1);

export const Hero: React.FC<HeroProps> = ({
                                              backgroundSrc,
                                              backgroundAlt = "Hero section background",
                                              backgroundType,
                                              videoPosterSrc,
                                              headlineLines,
                                              description,
                                              primaryCtaLabel = "explorez nos jeux",
                                              primaryCtaHref = "/games",
                                              secondaryCtaLabel = "à propos de nous",
                                              secondaryCtaHref = "/about",
                                              metaItems = ["bluereforge studios", "présente"],
                                              bottomPromptLabel = "défilez vers le bas",
                                              bezierEase = BEZIER_OUT,
                                              mediaDuration = 1250,
                                              hrDuration = 620,
                                              headlineCharDelay = 20,
                                              descriptionDuration = 580,
                                              actionsDuration = 580,
                                              metaCharDelay = 16,
                                              className = "",
                                          }) => {
    const mediaRef = useRef<HTMLDivElement | null>(null);
    const hrRef = useRef<HTMLHRElement | null>(null);
    const lineRefs = useRef<(HTMLSpanElement | null)[]>([]);
    const descRef = useRef<HTMLParagraphElement | null>(null);
    const actionsRef = useRef<HTMLDivElement | null>(null);
    const metaItemRefs = useRef<(HTMLSpanElement | null)[]>([]);
    const metaDashRefs = useRef<(HTMLSpanElement | null)[]>([]);
    const promptRef = useRef<HTMLSpanElement | null>(null);

    const animsRef = useRef<JSAnimation[]>([]);
    const timersRef = useRef<number[]>([]);
    const rafsRef = useRef<number[]>([]);

    useEffect(() => {
        const hasContent = Boolean(backgroundSrc) || headlineLines.length > 0 || Boolean(description);
        if (!hasContent) return;

        const prefersReduced =
            typeof window !== "undefined" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        const clearAll = () => {
            animsRef.current.forEach((a) => a.cancel());
            animsRef.current = [];
            timersRef.current.forEach((id) => window.clearTimeout(id));
            timersRef.current = [];
            rafsRef.current.forEach((id) => window.cancelAnimationFrame(id));
            rafsRef.current = [];
        };

        const mediaEl = mediaRef.current;
        const hrEl = hrRef.current;
        const descEl = descRef.current;
        const actionsEl = actionsRef.current;
        const promptEl = promptRef.current;

        if (prefersReduced) {
            if (mediaEl) {
                mediaEl.style.opacity = "1";
                mediaEl.style.transform = "scale3d(1, 1, 1)";
                mediaEl.style.filter = "saturate(1.2) contrast(1.05)";
            }
            if (hrEl) hrEl.style.transform = "scale3d(1, 1, 1)";
            headlineLines.forEach((text, i) => {
                const el = lineRefs.current[i];
                if (el) el.textContent = text;
            });
            if (descEl) {
                descEl.style.opacity = "1";
                descEl.style.transform = "translate3d(0, 0, 0)";
            }
            if (actionsEl) {
                actionsEl.style.opacity = "1";
                actionsEl.style.transform = "translate3d(0, 0, 0)";
            }
            metaItems.forEach((text, i) => {
                const el = metaItemRefs.current[i];
                const dash = metaDashRefs.current[i];
                if (el) el.textContent = text;
                if (dash) dash.style.opacity = "1";
            });
            if (promptEl) promptEl.textContent = bottomPromptLabel;
            return;
        }

        clearAll();
        const run = { cancelled: false };

        if (mediaEl) {
            mediaEl.style.opacity = backgroundSrc ? "0" : "1";
            mediaEl.style.transform = "scale3d(1.08, 1.08, 1)";
            mediaEl.style.filter = "saturate(0.35) contrast(1.12) brightness(0.72)";
        }
        if (hrEl) {
            hrEl.style.transformOrigin = "left center";
            hrEl.style.transform = "scale3d(0, 1, 1)";
        }
        headlineLines.forEach((text, i) => {
            const el = lineRefs.current[i];
            if (el) el.textContent = headlineCharDelay === 0 ? text : "";
        });
        if (descEl) {
            descEl.style.opacity = "0";
            descEl.style.transform = "translate3d(0, 22px, 0)";
        }
        if (actionsEl) {
            actionsEl.style.opacity = "0";
            actionsEl.style.transform = "translate3d(0, 24px, 0)";
        }
        metaItems.forEach((_, i) => {
            const el = metaItemRefs.current[i];
            const dash = metaDashRefs.current[i];
            if (el) el.textContent = "";
            if (dash) dash.style.opacity = "0";
        });
        if (promptEl) promptEl.textContent = "";

        if (mediaEl && backgroundSrc) {
            const mediaProxy = { opacity: 0, scale: 1.08, sat: 0.35, bright: 0.72 };
            animsRef.current.push(
                animate(mediaProxy, {
                    opacity: [0, 1],
                    scale: [1.08, 1],
                    sat: [0.35, 1.24],
                    bright: [0.72, 1.04],
                    duration: mediaDuration,
                    ease: MEDIA_EASE,
                    onUpdate: () => {
                        if (run.cancelled || !mediaRef.current) return;
                        mediaRef.current.style.opacity = mediaProxy.opacity.toFixed(3);
                        mediaRef.current.style.transform = `scale3d(${mediaProxy.scale.toFixed(4)}, ${mediaProxy.scale.toFixed(4)}, 1)`;
                        mediaRef.current.style.filter = `saturate(${mediaProxy.sat.toFixed(2)}) contrast(1.06) brightness(${mediaProxy.bright.toFixed(2)})`;
                    },
                })
            );
        }

        const startActionsStage = (afterDescAt: number) => {
            timersRef.current.push(
                window.setTimeout(() => {
                    if (run.cancelled || !actionsRef.current) return;
                    const btnProxy = { y: 24, opacity: 0 };
                    animsRef.current.push(
                        animate(btnProxy, {
                            y: [24, 0],
                            opacity: [0, 1],
                            duration: actionsDuration,
                            ease: bezierEase,
                            onUpdate: () => {
                                if (run.cancelled || !actionsRef.current) return;
                                actionsRef.current.style.transform = `translate3d(0, ${btnProxy.y.toFixed(2)}px, 0)`;
                                actionsRef.current.style.opacity = btnProxy.opacity.toFixed(3);
                            },
                            onComplete: () => {
                                if (run.cancelled) return;
                                const totalMetaChars = metaItems.reduce((sum, m) => sum + m.length, 0);
                                const startedAt = performance.now();
                                const charDelay = Math.max(1, metaCharDelay);
                                const totalMs = Math.max(totalMetaChars, bottomPromptLabel.length) * charDelay;

                                const step = (now: number) => {
                                    if (run.cancelled) return;
                                    const elapsed = now - startedAt;
                                    let remaining = Math.min(totalMetaChars, Math.floor(elapsed / charDelay));

                                    for (let i = 0; i < metaItems.length; i++) {
                                        const el = metaItemRefs.current[i];
                                        const dash = metaDashRefs.current[i];
                                        const full = metaItems[i];
                                        if (dash && i > 0) dash.style.opacity = remaining > 0 ? "1" : "0";
                                        if (!el) continue;
                                        const take = Math.max(0, Math.min(full.length, remaining));
                                        const slice = full.slice(0, take);
                                        if (el.textContent !== slice) el.textContent = slice;
                                        remaining -= full.length;
                                    }

                                    if (promptRef.current) {
                                        const pTake = Math.max(
                                            0,
                                            Math.min(bottomPromptLabel.length, Math.floor(elapsed / charDelay))
                                        );
                                        const pSlice = bottomPromptLabel.slice(0, pTake);
                                        if (promptRef.current.textContent !== pSlice)
                                            promptRef.current.textContent = pSlice;
                                    }

                                    if (elapsed < totalMs)
                                        rafsRef.current.push(window.requestAnimationFrame(step));
                                };
                                rafsRef.current.push(window.requestAnimationFrame(step));
                            },
                        })
                    );
                }, afterDescAt)
            );
        };

        const startDescriptionStage = () => {
            if (run.cancelled || !descRef.current) return;
            const descProxy = { y: 22, opacity: 0 };
            animsRef.current.push(
                animate(descProxy, {
                    y: [22, 0],
                    opacity: [0, 1],
                    duration: descriptionDuration,
                    ease: bezierEase,
                    onUpdate: () => {
                        if (run.cancelled || !descRef.current) return;
                        descRef.current.style.transform = `translate3d(0, ${descProxy.y.toFixed(2)}px, 0)`;
                        descRef.current.style.opacity = descProxy.opacity.toFixed(3);
                    },
                    onComplete: () => {
                        if (run.cancelled) return;
                        startActionsStage(90);
                    },
                })
            );
        };

        const startHeadlineTypewriter = () => {
            if (run.cancelled) return;
            const totalHeadlineChars = headlineLines.reduce((sum, l) => sum + l.length, 0);
            if (totalHeadlineChars === 0) {
                startDescriptionStage();
                return;
            }
            const startedAt = performance.now();
            const charDelay = Math.max(1, headlineCharDelay);
            const totalMs = totalHeadlineChars * charDelay;

            const step = (now: number) => {
                if (run.cancelled) return;
                const elapsed = now - startedAt;
                let remaining = Math.min(totalHeadlineChars, Math.floor(elapsed / charDelay));
                for (let i = 0; i < headlineLines.length; i++) {
                    const el = lineRefs.current[i];
                    const full = headlineLines[i];
                    if (!el) continue;
                    const take = Math.max(0, Math.min(full.length, remaining));
                    const slice = full.slice(0, take);
                    if (el.textContent !== slice) el.textContent = slice;
                    remaining -= full.length;
                }
                if (elapsed < totalMs) {
                    rafsRef.current.push(window.requestAnimationFrame(step));
                } else {
                    timersRef.current.push(window.setTimeout(startDescriptionStage, 110));
                }
            };
            rafsRef.current.push(window.requestAnimationFrame(step));
        };

        timersRef.current.push(
            window.setTimeout(() => {
                if (run.cancelled || !hrRef.current) return;
                const hrProxy = { sx: 0 };
                animsRef.current.push(
                    animate(hrProxy, {
                        sx: [0, 1],
                        duration: hrDuration,
                        ease: bezierEase,
                        onUpdate: () => {
                            if (run.cancelled || !hrRef.current) return;
                            hrRef.current.style.transform = `scale3d(${hrProxy.sx.toFixed(4)}, 1, 1)`;
                        },
                        onComplete: startHeadlineTypewriter,
                    })
                );
            }, 200)
        );

        return () => {
            run.cancelled = true;
            clearAll();
        };
    }, [
        bezierEase,
        mediaDuration,
        hrDuration,
        headlineCharDelay,
        descriptionDuration,
        actionsDuration,
        metaCharDelay,
        backgroundSrc,
        headlineLines,
        description,
        metaItems,
        bottomPromptLabel,
    ]);

    return (
        <section aria-label="Hero" className={`relative flex min-h-svh h-svh lg:h-[clamp(32rem,100svh,57.5rem)] w-full flex-col justify-between overflow-hidden border-b border-foreground/10 bg-zinc-950 text-foreground ${className}`}>
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 w-full max-w-full overflow-hidden">
                <div ref={mediaRef} className="relative h-full w-full max-w-full overflow-hidden will-change-[transform,opacity,filter] backface-hidden">
                    <MediaPlayer src={backgroundSrc} mediaType={backgroundType} alt={backgroundAlt} posterSrc={videoPosterSrc} eager className="h-full w-full max-w-full" />
                </div>
                <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-zinc-950/90 via-zinc-950/35 to-zinc-950/70" />
                <div className="pointer-events-none absolute inset-0 bg-linear-to-r from-zinc-950/90 via-zinc-950/55 to-transparent lg:via-zinc-950/35" />
            </div>
            <div className="h-16 sm:h-20 shrink-0" />
            <div className="relative z-10 mx-auto flex w-full max-w-400 flex-1 items-center px-4 sm:px-6 lg:px-10 py-4">
                <div className="w-full max-w-lg md:max-w-xl flex flex-col items-start gap-y-3.5 sm:gap-y-4">
                    <hr ref={hrRef} className="w-20" />
                    <h1 data-hero="headline" aria-label={headlineLines.join(" ")} className="text-xl sm:text-3xl lg:text-4xl font-semibold uppercase tracking-[0.08em] leading-[1.08] text-foreground">
                        {headlineLines.map((line, i) => (
                            <span
                                key={i}
                                ref={(el) => {
                                    lineRefs.current[i] = el;
                                }}
                                data-hero="line"
                                className="block"
                            >
                                {line}
                            </span>
                        ))}
                    </h1>
                    <p
                        ref={descRef}
                        data-hero="copy"
                        className="max-w-sm sm:max-w-md text-xs sm:text-sm leading-relaxed text-zinc-300"
                    >
                        {description}
                    </p>
                    <div
                        ref={actionsRef}
                        data-hero="actions"
                        className="flex w-full flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 pt-2"
                    >
                        <Button
                            asLink
                            href={primaryCtaHref}
                            variant="outline"
                            size="lg"
                            hasAnimation
                            wipeClassName="bg-foreground"
                            activeTextClassName="text-zinc-950 group"
                            blendMode="difference"
                            className="group justify-center sm:justify-start px-5 py-3 text-xs md:text-[15px] uppercase"
                            rightIcon={
                                <ArrowRight
                                    size={15}
                                    className="transition-transform duration-300 group-hover:translate-x-1.5"
                                />
                            }
                        >
                            {primaryCtaLabel}
                        </Button>
                        <Button
                            asLink
                            href={secondaryCtaHref}
                            variant="ghost"
                            size="lg"
                            hasAnimation
                            wipeClassName="bg-foreground"
                            activeTextClassName="text-zinc-950 group"
                            blendMode="difference"
                            className="group justify-center sm:justify-start px-5 py-3 text-xs md:text-[15px] uppercase"
                        >
                            {secondaryCtaLabel}
                        </Button>
                    </div>
                </div>
            </div>
            <div className="relative z-10 w-full border-t border-foreground/10 bg-zinc-950/60">
                <div
                    data-hero="meta"
                    className="mx-auto flex w-full max-w-400 flex-wrap items-center justify-between gap-x-6 gap-y-1.5 px-4 sm:px-6 lg:px-10 py-2.5 text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-zinc-300/80"
                >
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        {metaItems.map((item, idx) => (
                            <React.Fragment key={item}>
                                {idx > 0 && (
                                    <span
                                        ref={(el) => {
                                            metaDashRefs.current[idx] = el;
                                        }}
                                        aria-hidden="true"
                                        className="text-zinc-100"
                                    >
                                        —
                                    </span>
                                )}
                                <span
                                    ref={(el) => {
                                        metaItemRefs.current[idx] = el;
                                    }}
                                >
                                    {item}
                                </span>
                            </React.Fragment>
                        ))}
                    </div>
                    <span ref={promptRef} className="hidden md:inline text-zinc-400 uppercase">
                        {bottomPromptLabel}
                    </span>
                </div>
            </div>
        </section>
    );
};