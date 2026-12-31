"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { animate, cubicBezier, type JSAnimation } from "animejs";
import { Button } from "../../components/button";
import { useSectionObject } from "../../hooks/useSectionObject";
import {
    slugifyGameName,
    type PlatformKey,
    type Section1ContentData,
    type Section1Slide,
} from "../../lib/studioApi";

export type BezierEase = ReturnType<typeof cubicBezier>;

const PLATFORM_META: Record<PlatformKey, { label: string; icon: React.ReactNode }> = {
    pc: { label: "PC", icon: <i className="bi bi-microsoft text-base leading-none" aria-hidden="true" /> },
    playstation: { label: "PlayStation", icon: <i className="bi bi-playstation text-base leading-none" aria-hidden="true" /> },
    xbox: { label: "Xbox", icon: <i className="bi bi-xbox text-base leading-none" aria-hidden="true" /> },
    switch: { label: "Nintendo Switch", icon: <i className="bi bi-nintendo-switch text-base leading-none" aria-hidden="true" /> },
    android: { label: "Android", icon: <i className="bi bi-android2 text-base leading-none" aria-hidden="true" /> },
    ios: { label: "Apple iOS", icon: <i className="bi bi-apple text-base leading-none" aria-hidden="true" /> },
};

export interface Section1Props {
    sectionLabel?: string;
    slides?: Section1Slide[];
    autoPlayInterval?: number;
    slideDuration?: number;
    bezierEase?: BezierEase;
    className?: string;
}

const BEZIER_OUT = cubicBezier(0.122, 0.923, 0.474, 1.001);

export const Section1: React.FC<Section1Props> = ({
                                                      sectionLabel,
                                                      slides,
                                                      autoPlayInterval = 5000,
                                                      slideDuration = 780,
                                                      bezierEase = BEZIER_OUT,
                                                      className = "",
                                                  }) => {
    const { data: liveData } = useSectionObject<Section1ContentData>("section1");

    const resolvedLabel = sectionLabel ?? liveData?.sectionLabel ?? "";
    const resolvedSlides = slides ?? liveData?.slides ?? [];

    const [activeIndex, setActiveIndex] = useState(0);
    const [displayedIndex, setDisplayedIndex] = useState(0);

    const trackRef = useRef<HTMLDivElement | null>(null);
    const titleRef = useRef<HTMLHeadingElement | null>(null);
    const specsRef = useRef<HTMLDivElement | null>(null);
    const ctaWrapRef = useRef<HTMLDivElement | null>(null);
    const progressBarRefs = useRef<(HTMLSpanElement | null)[]>([]);

    const currentPctRef = useRef(0);
    const activeIndexRef = useRef(0);
    const isTransitioningRef = useRef(false);
    const runTokenRef = useRef(0);

    const trackAnimRef = useRef<JSAnimation | null>(null);
    const contentAnimRef = useRef<JSAnimation | null>(null);
    const titleRafRef = useRef<number | null>(null);
    const autoPlayRafRef = useRef<number | null>(null);

    const slideCount = resolvedSlides.length;
    const safeDisplayedIdx = slideCount > 0 ? Math.min(displayedIndex, slideCount - 1) : 0;
    const activeSlide = resolvedSlides[safeDisplayedIdx];

    const prefersReducedMotion = () =>
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const clearMotion = useCallback(() => {
        trackAnimRef.current?.cancel();
        contentAnimRef.current?.cancel();
        trackAnimRef.current = null;
        contentAnimRef.current = null;
        if (titleRafRef.current !== null) {
            window.cancelAnimationFrame(titleRafRef.current);
            titleRafRef.current = null;
        }
    }, []);

    const animateFixedContentIn = useCallback(
        (nextIdx: number, token: number) => {
            const slide = resolvedSlides[nextIdx];
            if (!slide) return;

            setDisplayedIndex(nextIdx);

            const titleEl = titleRef.current;
            const specsEl = specsRef.current;
            const ctaEl = ctaWrapRef.current;

            if (prefersReducedMotion()) {
                if (titleEl) titleEl.textContent = slide.title;
                if (specsEl) { specsEl.style.opacity = "1"; specsEl.style.transform = "translate3d(0, 0, 0)"; }
                if (ctaEl) { ctaEl.style.opacity = "1"; ctaEl.style.transform = "translate3d(0, 0, 0)"; }
                return;
            }

            if (titleEl) {
                titleEl.textContent = "";
                const fullTitle = slide.title;
                const charDelay = 22;
                const totalMs = fullTitle.length * charDelay;
                const startedAt = performance.now();

                const stepTitle = (now: number) => {
                    if (runTokenRef.current !== token || !titleRef.current) return;
                    const chars = Math.min(fullTitle.length, Math.floor((now - startedAt) / charDelay));
                    const nextSlice = fullTitle.slice(0, chars);
                    if (titleRef.current.textContent !== nextSlice) titleRef.current.textContent = nextSlice;
                    if (now - startedAt < totalMs) {
                        titleRafRef.current = window.requestAnimationFrame(stepTitle);
                    } else {
                        titleRafRef.current = null;
                    }
                };
                titleRafRef.current = window.requestAnimationFrame(stepTitle);
            }

            const proxy = { y: 10, opacity: 0 };
            if (specsEl) { specsEl.style.opacity = "0"; specsEl.style.transform = "translate3d(0, 10px, 0)"; }
            if (ctaEl) { ctaEl.style.opacity = "0"; ctaEl.style.transform = "translate3d(0, 10px, 0)"; }

            contentAnimRef.current = animate(proxy, {
                y: [10, 0],
                opacity: [0, 1],
                duration: 420,
                ease: bezierEase,
                onUpdate: () => {
                    if (runTokenRef.current !== token) return;
                    const ty = `translate3d(0, ${proxy.y.toFixed(2)}px, 0)`;
                    const op = proxy.opacity.toFixed(3);
                    if (specsRef.current) { specsRef.current.style.transform = ty; specsRef.current.style.opacity = op; }
                    if (ctaWrapRef.current) { ctaWrapRef.current.style.transform = ty; ctaWrapRef.current.style.opacity = op; }
                },
            });
        },
        [resolvedSlides, bezierEase]
    );

    const goToSlide = useCallback(
        (rawIndex: number) => {
            if (slideCount === 0) return;
            const targetIndex = ((rawIndex % slideCount) + slideCount) % slideCount;
            if (targetIndex === activeIndexRef.current && !isTransitioningRef.current) return;

            clearMotion();
            const token = ++runTokenRef.current;
            isTransitioningRef.current = true;
            activeIndexRef.current = targetIndex;
            setActiveIndex(targetIndex);

            const targetPct = -(targetIndex * (100 / slideCount));
            const trackEl = trackRef.current;

            if (prefersReducedMotion() || !trackEl) {
                currentPctRef.current = targetPct;
                if (trackEl) trackEl.style.transform = `translate3d(${targetPct}%, 0, 0)`;
                animateFixedContentIn(targetIndex, token);
                isTransitioningRef.current = false;
                return;
            }

            const outProxy = { opacity: 1 };
            let contentSwapped = false;

            contentAnimRef.current = animate(outProxy, {
                opacity: [1, 0],
                duration: 180,
                ease: bezierEase,
                onUpdate: () => {
                    if (runTokenRef.current !== token) return;
                    const op = outProxy.opacity.toFixed(3);
                    if (specsRef.current) specsRef.current.style.opacity = op;
                    if (ctaWrapRef.current) ctaWrapRef.current.style.opacity = op;
                },
            });

            const proxy = { pct: currentPctRef.current };
            const startPct = currentPctRef.current;
            const span = Math.abs(targetPct - startPct) || 1;

            trackAnimRef.current = animate(proxy, {
                pct: [startPct, targetPct],
                duration: slideDuration,
                ease: bezierEase,
                onUpdate: () => {
                    if (runTokenRef.current !== token || !trackRef.current) return;
                    currentPctRef.current = proxy.pct;
                    trackRef.current.style.transform = `translate3d(${proxy.pct.toFixed(4)}%, 0, 0)`;

                    const progress = Math.min(1, Math.max(0, Math.abs(proxy.pct - startPct) / span));
                    if (!contentSwapped && progress >= 0.42) {
                        contentSwapped = true;
                        animateFixedContentIn(targetIndex, token);
                    }
                },
                onComplete: () => {
                    if (runTokenRef.current !== token) return;
                    currentPctRef.current = targetPct;
                    if (trackRef.current) trackRef.current.style.transform = `translate3d(${targetPct}%, 0, 0)`;
                    if (!contentSwapped) {
                        contentSwapped = true;
                        animateFixedContentIn(targetIndex, token);
                    }
                    isTransitioningRef.current = false;
                },
            });
        },
        [slideCount, clearMotion, bezierEase, slideDuration, animateFixedContentIn]
    );

    useEffect(() => {
        if (activeSlide && titleRef.current && !isTransitioningRef.current) {
            titleRef.current.textContent = activeSlide.title;
        }
    }, [activeSlide]);

    useEffect(() => {
        if (slideCount <= 1) return;

        progressBarRefs.current.forEach((bar) => {
            if (bar) bar.style.transform = "scale3d(0, 1, 1)";
        });

        let startTime = performance.now();
        let pausedAt: number | null = null;

        const onVisibility = () => {
            if (document.hidden) {
                pausedAt = performance.now();
            } else if (pausedAt !== null) {
                startTime += performance.now() - pausedAt;
                pausedAt = null;
            }
        };

        document.addEventListener("visibilitychange", onVisibility);

        const tick = (now: number) => {
            if (pausedAt === null) {
                const elapsed = now - startTime;
                const progress = Math.min(1, elapsed / autoPlayInterval);
                const activeBar = progressBarRefs.current[activeIndex];
                if (activeBar) activeBar.style.transform = `scale3d(${progress.toFixed(4)}, 1, 1)`;

                if (elapsed >= autoPlayInterval) {
                    goToSlide(activeIndex + 1);
                    return;
                }
            }
            autoPlayRafRef.current = window.requestAnimationFrame(tick);
        };

        autoPlayRafRef.current = window.requestAnimationFrame(tick);

        return () => {
            document.removeEventListener("visibilitychange", onVisibility);
            if (autoPlayRafRef.current !== null) {
                window.cancelAnimationFrame(autoPlayRafRef.current);
                autoPlayRafRef.current = null;
            }
        };
    }, [activeIndex, slideCount, autoPlayInterval, goToSlide]);

    useEffect(
        () => () => {
            runTokenRef.current += 1;
            clearMotion();
        },
        [clearMotion]
    );

    const touchStartXRef = useRef<number | null>(null);
    const handleTouchStart = (e: React.TouchEvent) => { touchStartXRef.current = e.touches[0]?.clientX ?? null; };
    const handleTouchEnd = (e: React.TouchEvent) => {
        if (touchStartXRef.current === null) return;
        const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
        const delta = endX - touchStartXRef.current;
        touchStartXRef.current = null;
        if (Math.abs(delta) > 45) goToSlide(delta < 0 ? activeIndex + 1 : activeIndex - 1);
    };

    if (!activeSlide) return null;

    const gameSlug = activeSlide.gameSlug?.trim() ? slugifyGameName(activeSlide.gameSlug) : "";
    const ctaHref = gameSlug ? `/games/${gameSlug}` : "/games";

    return (
        <section
            aria-label={resolvedLabel}
            onKeyDown={(e) => {
                if (e.key === "ArrowRight") goToSlide(activeIndex + 1);
                if (e.key === "ArrowLeft") goToSlide(activeIndex - 1);
            }}
            tabIndex={0}
            className={`w-full py-14 sm:py-15 px-4 sm:px-6 lg:px-10 text-foreground focus-visible:outline-none ${className}`}
        >
            <div className="mx-auto w-full max-w-400">
                <div className="flex items-end justify-between">
                    <div className="flex items-center gap-3 pb-4">
                        <hr className="w-8 border-foreground/40" />
                        <span className="text-[11px] sm:text-xs font-medium uppercase tracking-[0.22em] text-zinc-400">
                            {resolvedLabel}
                        </span>
                    </div>

                    <div role="tablist" aria-label="Select world slide" className="flex items-center bg-zinc-950 border-t border-x border-foreground/10">
                        {resolvedSlides.map((slide, idx) => {
                            const isActive = idx === activeIndex;
                            const numLabel = slide.id ?? String(idx + 1).padStart(2, "0");
                            return (
                                <button
                                    key={numLabel}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    aria-label={`Slide ${numLabel}: ${slide.title}`}
                                    onClick={() => goToSlide(idx)}
                                    className={`relative px-4 sm:px-5 py-3 text-xs font-semibold tracking-[0.18em] transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground/50 ${
                                        isActive ? "bg-zinc-900/90 text-foreground" : "text-zinc-500 hover:text-zinc-300"
                                    }`}
                                >
                                    <span>{numLabel}</span>
                                    <span
                                        ref={(el) => { progressBarRefs.current[idx] = el; }}
                                        aria-hidden="true"
                                        style={{ transform: "scale3d(0, 1, 1)", transformOrigin: "left center" }}
                                        className={`pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] bg-foreground will-change-transform ${
                                            isActive ? "opacity-100" : "opacity-0"
                                        }`}
                                    />
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd} className="relative h-[clamp(32rem,80svh,45rem)] w-full overflow-hidden border border-foreground/10 bg-zinc-950">
                    <div ref={trackRef} style={{ width: `${slideCount * 100}%`, transform: "translate3d(0%, 0, 0)" }} className="flex h-full will-change-transform backface-hidden">
                        {resolvedSlides.map((slide, idx) => (
                            <div key={slide.id ?? idx} aria-hidden={idx !== activeIndex} style={{ width: `${100 / slideCount}%` }} className="relative h-full shrink-0 overflow-hidden">
                                <img
                                    src={slide.backgroundSrc}
                                    alt={slide.backgroundAlt ?? slide.title}
                                    loading={idx === 0 ? "eager" : "lazy"}
                                    decoding="async"
                                    className="h-full w-full object-center object-cover"
                                />
                            </div>
                        ))}
                    </div>

                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 bg-linear-to-r from-zinc-950/90 via-zinc-950/60 to-transparent lg:via-zinc-950/40" />
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 bg-linear-to-t from-zinc-950/75 via-transparent to-zinc-950/30" />

                    <div className="pointer-events-none absolute inset-0 z-20 flex items-center px-6 sm:px-10 lg:px-14">
                        <div className="pointer-events-auto flex w-full max-w-xl md:max-w-2xl flex-col items-start gap-y-6 sm:gap-y-7">
                            <h2 ref={titleRef} aria-live="polite" className="min-h-[1.15em] text-xl sm:text-3xl lg:text-4xl font-normal uppercase text-foreground">
                                {activeSlide.title}
                            </h2>

                            <div ref={specsRef} className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 sm:gap-x-5 will-change-[transform,opacity] backface-hidden">
                                <div className="flex flex-col gap-y-1">
                                    <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-400">genre</span>
                                    <span className="text-xs sm:text-sm font-medium text-foreground">{activeSlide.genre}</span>
                                </div>

                                <div className="flex flex-col gap-y-1 sm:border-l sm:border-foreground/15 sm:pl-6">
                                    <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-400">plateforme</span>
                                    <div className="flex items-center gap-2 text-foreground" aria-label={activeSlide.platforms.map((p) => PLATFORM_META[p]?.label ?? p).join(", ")}>
                                        {activeSlide.platforms.map((platform) => {
                                            const meta = PLATFORM_META[platform];
                                            if (!meta) return null;
                                            return (
                                                <span key={platform} title={meta.label} className="inline-flex size-6 items-center justify-center text-foreground">
                                                    {meta.icon}
                                                </span>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="col-span-2 sm:col-span-1 flex flex-col gap-y-1 sm:border-l sm:border-foreground/15 sm:pl-6">
                                    <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-400">date de sortie</span>
                                    <span className="text-xs sm:text-sm font-medium text-foreground">{activeSlide.release}</span>
                                </div>
                            </div>

                            <div ref={ctaWrapRef} className="pt-1 will-change-[transform,opacity] backface-hidden">
                                <Button
                                    asLink
                                    href={ctaHref}
                                    variant="outline"
                                    size="lg"
                                    hasAnimation
                                    wipeClassName="bg-foreground"
                                    activeTextClassName="text-zinc-950 group"
                                    blendMode="difference"
                                    className="group justify-center sm:justify-start px-5 py-3 text-xs md:text-[15px] uppercase"
                                    rightIcon={<ArrowRight size={15} className="transition-transform duration-300 group-hover:translate-x-1.5" />}
                                >
                                    Voir le jeu
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};