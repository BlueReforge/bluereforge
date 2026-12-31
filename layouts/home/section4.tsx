"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { ArrowRight } from "lucide-react";
import { animate, cubicBezier, type JSAnimation } from "animejs";
import { Button } from "../../components/button";
import { Link } from "../../lib/navigation.tsx";
import { useSectionObject } from "../../hooks/useSectionObject";
import {getIconifySvgUrl, slugifyGameName, type Section4Card, type Section4ContentData} from "../../lib/studioApi";

export interface Section4Props {
    className?: string;
}

const BEZIER_OUT = cubicBezier(0.122, 0.923, 0.474, 1.001);

const EMPTY_DATA: Section4ContentData = {
    eyebrow: "",
    headline: "",
    description: "",
    backgroundSrc: "",
    backgroundAlt: "",
    ctaLabel: "",
    ctaHref: "",
    cards: [],
};

function normalizeSection4Data(raw: Section4ContentData | null | undefined): Section4ContentData {
    if (!raw || typeof raw !== "object") return EMPTY_DATA;

    const rawCards = Array.isArray(raw.cards) ? raw.cards : [];
    const cards: Section4Card[] = rawCards.map((cur) => ({
        title: typeof cur?.title === "string" ? cur.title : "",
        subtitle: typeof cur?.subtitle === "string" ? cur.subtitle : "",
        meta: typeof cur?.meta === "string" ? cur.meta : "",
        gameSlug: typeof cur?.gameSlug === "string" ? cur.gameSlug : "",
        imageSrc: typeof cur?.imageSrc === "string" ? cur.imageSrc : "",
        iconType: cur?.iconType === "upload" ? "upload" : "library",
        iconValue: typeof cur?.iconValue === "string" ? cur.iconValue : "",
    }));

    return {
        eyebrow: typeof raw.eyebrow === "string" ? raw.eyebrow : "",
        headline: typeof raw.headline === "string" ? raw.headline : "",
        description: typeof raw.description === "string" ? raw.description : "",
        backgroundSrc: typeof raw.backgroundSrc === "string" ? raw.backgroundSrc : "",
        backgroundAlt: typeof raw.backgroundAlt === "string" ? raw.backgroundAlt : "",
        ctaLabel: typeof raw.ctaLabel === "string" ? raw.ctaLabel : "",
        ctaHref: typeof raw.ctaHref === "string" ? raw.ctaHref : "",
        cards,
    };
}

export const Section4: React.FC<Section4Props> = ({ className = "" }) => {
    const { data: liveData } = useSectionObject<Section4ContentData>("section4");
    const content = useMemo(() => normalizeSection4Data(liveData), [liveData]);

    const sectionRef = useRef<HTMLElement | null>(null);
    const hrRef = useRef<HTMLHRElement | null>(null);
    const eyebrowRef = useRef<HTMLSpanElement | null>(null);
    const headlineRef = useRef<HTMLHeadingElement | null>(null);
    const descRef = useRef<HTMLParagraphElement | null>(null);
    const cardRefs = useRef<(HTMLAnchorElement | null)[]>([]);
    const ctaWrapRef = useRef<HTMLDivElement | null>(null);

    const hasPlayedRef = useRef(false);
    const animsRef = useRef<JSAnimation[]>([]);
    const timersRef = useRef<number[]>([]);
    const rafsRef = useRef<number[]>([]);

    useEffect(() => {
        const sectionEl = sectionRef.current;
        if (!sectionEl) return;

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

        const revealInstant = () => {
            if (hrRef.current) hrRef.current.style.transform = "scale3d(1, 1, 1)";
            if (eyebrowRef.current) eyebrowRef.current.textContent = content.eyebrow;
            if (headlineRef.current) headlineRef.current.textContent = content.headline;
            if (descRef.current) {
                descRef.current.style.opacity = "1";
                descRef.current.style.transform = "translate3d(0, 0, 0)";
            }
            cardRefs.current.forEach((el) => {
                if (!el) return;
                el.style.opacity = "1";
                el.style.transform = "translate3d(0, 0, 0)";
            });
            if (ctaWrapRef.current) {
                ctaWrapRef.current.style.opacity = "1";
                ctaWrapRef.current.style.transform = "translate3d(0, 0, 0)";
            }
        };

        if (prefersReduced || hasPlayedRef.current) {
            revealInstant();
            return;
        }

        if (hrRef.current) {
            hrRef.current.style.transformOrigin = "left center";
            hrRef.current.style.transform = "scale3d(0, 1, 1)";
        }
        if (eyebrowRef.current) eyebrowRef.current.textContent = "";
        if (headlineRef.current) headlineRef.current.textContent = "";
        if (descRef.current) {
            descRef.current.style.opacity = "0";
            descRef.current.style.transform = "translate3d(0, 18px, 0)";
        }
        cardRefs.current.forEach((el) => {
            if (!el) return;
            el.style.opacity = "0";
            el.style.transform = "translate3d(0, 26px, 0)";
        });
        if (ctaWrapRef.current) {
            ctaWrapRef.current.style.opacity = "0";
            ctaWrapRef.current.style.transform = "translate3d(0, 14px, 0)";
        }

        const run = { cancelled: false };

        const startEntrance = () => {
            if (hasPlayedRef.current || run.cancelled) return;
            hasPlayedRef.current = true;

            if (hrRef.current) {
                const hrProxy = { sx: 0 };
                animsRef.current.push(
                    animate(hrProxy, {
                        sx: [0, 1],
                        duration: 500,
                        ease: BEZIER_OUT,
                        onUpdate: () => {
                            if (run.cancelled || !hrRef.current) return;
                            hrRef.current.style.transform = `scale3d(${hrProxy.sx.toFixed(4)}, 1, 1)`;
                        },
                    })
                );
            }

            if (eyebrowRef.current) {
                const text = content.eyebrow;
                const startedAt = performance.now();
                const charDelay = 16;
                const totalMs = text.length * charDelay;
                const stepEyebrow = (now: number) => {
                    if (run.cancelled || !eyebrowRef.current) return;
                    const take = Math.min(text.length, Math.floor((now - startedAt) / charDelay));
                    const slice = text.slice(0, take);
                    if (eyebrowRef.current.textContent !== slice) eyebrowRef.current.textContent = slice;
                    if (now - startedAt < totalMs) rafsRef.current.push(window.requestAnimationFrame(stepEyebrow));
                };
                rafsRef.current.push(window.requestAnimationFrame(stepEyebrow));
            }

            timersRef.current.push(
                window.setTimeout(() => {
                    if (run.cancelled || !headlineRef.current) return;
                    const text = content.headline;
                    const startedAt = performance.now();
                    const charDelay = 20;
                    const totalMs = text.length * charDelay;

                    const stepHeadline = (now: number) => {
                        if (run.cancelled || !headlineRef.current) return;
                        const elapsed = now - startedAt;
                        const take = Math.min(text.length, Math.floor(elapsed / charDelay));
                        const slice = text.slice(0, take);
                        if (headlineRef.current.textContent !== slice) headlineRef.current.textContent = slice;

                        if (elapsed < totalMs) {
                            rafsRef.current.push(window.requestAnimationFrame(stepHeadline));
                        } else {
                            if (descRef.current) {
                                const dProxy = { y: 18, opacity: 0 };
                                animsRef.current.push(
                                    animate(dProxy, {
                                        y: [18, 0],
                                        opacity: [0, 1],
                                        duration: 500,
                                        ease: BEZIER_OUT,
                                        onUpdate: () => {
                                            if (run.cancelled || !descRef.current) return;
                                            descRef.current.style.transform = `translate3d(0, ${dProxy.y.toFixed(2)}px, 0)`;
                                            descRef.current.style.opacity = dProxy.opacity.toFixed(3);
                                        },
                                    })
                                );
                            }

                            cardRefs.current.forEach((cardEl, idx) => {
                                if (!cardEl) return;
                                timersRef.current.push(
                                    window.setTimeout(() => {
                                        if (run.cancelled) return;
                                        const cProxy = { y: 26, opacity: 0 };
                                        animsRef.current.push(
                                            animate(cProxy, {
                                                y: [26, 0],
                                                opacity: [0, 1],
                                                duration: 560,
                                                ease: BEZIER_OUT,
                                                onUpdate: () => {
                                                    if (run.cancelled) return;
                                                    cardEl.style.transform = `translate3d(0, ${cProxy.y.toFixed(2)}px, 0)`;
                                                    cardEl.style.opacity = cProxy.opacity.toFixed(3);
                                                },
                                            })
                                        );
                                    }, 140 + idx * 95)
                                );
                            });

                            timersRef.current.push(
                                window.setTimeout(() => {
                                    if (run.cancelled || !ctaWrapRef.current) return;
                                    const ctaProxy = { y: 14, opacity: 0 };
                                    animsRef.current.push(
                                        animate(ctaProxy, {
                                            y: [14, 0],
                                            opacity: [0, 1],
                                            duration: 480,
                                            ease: BEZIER_OUT,
                                            onUpdate: () => {
                                                if (run.cancelled || !ctaWrapRef.current) return;
                                                ctaWrapRef.current.style.transform = `translate3d(0, ${ctaProxy.y.toFixed(2)}px, 0)`;
                                                ctaWrapRef.current.style.opacity = ctaProxy.opacity.toFixed(3);
                                            },
                                        })
                                    );
                                }, 520)
                            );
                        }
                    };
                    rafsRef.current.push(window.requestAnimationFrame(stepHeadline));
                }, 180)
            );
        };

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((e) => e.isIntersecting)) {
                    observer.disconnect();
                    startEntrance();
                }
            },
            { threshold: 0.2 }
        );

        observer.observe(sectionEl);

        return () => {
            run.cancelled = true;
            observer.disconnect();
            clearAll();
        };
    }, [content.eyebrow, content.headline, content.cards]);

    return (
        <section
            ref={sectionRef}
            aria-label={content.eyebrow}
            className={`relative w-full overflow-hidden border-t border-foreground/10 bg-zinc-950 py-16 sm:py-24 px-4 sm:px-6 lg:px-10 text-foreground ${className}`}
        >
            {content.backgroundSrc && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 contain-[layout_style_paint]">
                    <img
                        src={content.backgroundSrc}
                        alt={content.backgroundAlt}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover object-right opacity-25"
                    />
                    <div className="absolute inset-0 bg-linear-to-r from-zinc-950 via-zinc-950/90 to-zinc-950/65" />
                    <div className="absolute inset-0 bg-linear-to-t from-zinc-950 via-transparent to-zinc-950/85" />
                </div>
            )}

            <div className="relative z-10 mx-auto flex w-full max-w-400 flex-col gap-y-10 sm:gap-y-12">
                <div className="flex max-w-xl flex-col items-start gap-y-4">
                    <div className="flex items-center gap-3">
                        <hr ref={hrRef} className="w-7 border-foreground/50 will-change-transform backface-hidden" />
                        <span
                            ref={eyebrowRef}
                            className="min-h-[1em] text-[10px] sm:text-xs font-medium uppercase tracking-[0.22em] text-zinc-400"
                        >
                            {content.eyebrow}
                        </span>
                    </div>

                    <h2
                        ref={headlineRef}
                        aria-label={content.headline}
                        className="min-h-[1.15em] text-2xl sm:text-4xl lg:text-[2.65rem] font-normal uppercase leading-[1.15] text-foreground"
                    >
                        {content.headline}
                    </h2>

                    <p
                        ref={descRef}
                        className="max-w-md text-xs sm:text-sm leading-relaxed text-zinc-300/90 will-change-[transform,opacity] backface-hidden"
                    >
                        {content.description}
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
                    {content.cards.map((card, idx) => {
                        const slug = slugifyGameName(card.gameSlug);
                        const href = slug ? `/games/${slug}` : "/games";
                        const iconSrc =
                            card.iconType === "library"
                                ? getIconifySvgUrl(card.iconValue)
                                : card.iconValue;

                        return (
                            <Link
                                key={`${card.title}-${idx}`}
                                ref={(el) => {
                                    cardRefs.current[idx] = el;
                                }}
                                href={href}
                                className="group relative flex min-h-60 sm:min-h-64 flex-col justify-between overflow-hidden border border-foreground/12 bg-zinc-900/40 p-6 transition-colors duration-300 hover:border-foreground/40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground/50 will-change-[transform,opacity] backface-hidden"
                            >
                                {card.imageSrc && (
                                    <img
                                        src={card.imageSrc}
                                        alt={card.title}
                                        loading="lazy"
                                        decoding="async"
                                        className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-center opacity-55 transition-transform duration-700 ease-out group-hover:scale-105 group-hover:opacity-75"
                                    />
                                )}
                                <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 bg-linear-to-t from-zinc-950/95 via-zinc-950/60 to-zinc-950/35" />

                                <div className="relative z-10 text-foreground/85 transition-transform duration-300 group-hover:-translate-y-0.5">
                                    {iconSrc && (
                                        <img
                                            src={iconSrc}
                                            alt={card.title}
                                            loading="lazy"
                                            decoding="async"
                                            className={`h-6 w-6 ${card.iconType === "library" ? "invert opacity-90" : "object-contain"}`}
                                        />
                                    )}
                                </div>

                                <div className="relative z-10 flex flex-col gap-y-2 pt-8">
                                    <h3 className="text-xs sm:text-sm font-medium uppercase tracking-[0.18em] text-foreground">
                                        {card.title}
                                    </h3>
                                    <div className="flex items-end justify-between gap-3">
                                        <div className="flex flex-col gap-y-1 text-[11px] sm:text-xs leading-relaxed text-zinc-400">
                                            <span>{card.subtitle}</span>
                                            {card.meta && (
                                                <span className="font-medium tracking-[0.14em] text-zinc-300">
                                                    {card.meta}
                                                </span>
                                            )}
                                        </div>
                                        <ArrowRight
                                            size={15}
                                            className="shrink-0 text-foreground/70 transition-all duration-300 group-hover:translate-x-1.5 group-hover:text-foreground"
                                        />
                                    </div>
                                </div>
                            </Link>
                        );
                    })}
                </div>

                {content.ctaLabel && content.ctaHref && (
                    <div
                        ref={ctaWrapRef}
                        className="flex justify-end pt-1 will-change-[transform,opacity] backface-hidden"
                    >
                        <Button
                            asLink
                            href={content.ctaHref}
                            variant="ghost"
                            size="md"
                            hasAnimation
                            wipeClassName="bg-foreground"
                            activeTextClassName="text-zinc-950 group"
                            blendMode="difference"
                            className="group border-b border-foreground/30 px-2 py-2 text-[11px] sm:text-xs tracking-[0.18em] uppercase"
                            rightIcon={
                                <ArrowRight
                                    size={14}
                                    className="transition-transform duration-300 group-hover:translate-x-1.5"
                                />
                            }
                        >
                            {content.ctaLabel}
                        </Button>
                    </div>
                )}
            </div>
        </section>
    );
};