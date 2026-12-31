"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { ArrowRight } from "lucide-react";
import { animate, cubicBezier, type JSAnimation } from "animejs";
import { Button } from "../../components/button";
import { useSectionObject } from "../../hooks/useSectionObject";
import {
    getIconifySvgUrl,
    type Section3ContentData,
    type Section3Pillar,
} from "../../lib/studioApi";

export interface Section3Props {
    className?: string;
}

const BEZIER_OUT = cubicBezier(0.122, 0.923, 0.474, 1.001);

const EMPTY_DATA: Section3ContentData = {
    eyebrow: "",
    headline: "",
    description: "",
    ctaLabel: "",
    ctaHref: "",
    pillars: [],
};

function normalizeSection3Data(raw: Section3ContentData | null | undefined): Section3ContentData {
    if (!raw || typeof raw !== "object") return EMPTY_DATA;

    const rawPillars = Array.isArray(raw.pillars) ? raw.pillars : [];
    const pillars: Section3Pillar[] = rawPillars.map((cur) => ({
        title: typeof cur?.title === "string" ? cur.title : "",
        description: typeof cur?.description === "string" ? cur.description : "",
        iconType: cur?.iconType === "upload" ? "upload" : "library",
        iconValue: typeof cur?.iconValue === "string" ? cur.iconValue : "",
    }));

    return {
        eyebrow: typeof raw.eyebrow === "string" ? raw.eyebrow : "",
        headline: typeof raw.headline === "string" ? raw.headline : "",
        description: typeof raw.description === "string" ? raw.description : "",
        ctaLabel: typeof raw.ctaLabel === "string" ? raw.ctaLabel : "",
        ctaHref: typeof raw.ctaHref === "string" ? raw.ctaHref : "",
        pillars,
    };
}

export const Section3: React.FC<Section3Props> = ({ className = "" }) => {
    const { data: liveData } = useSectionObject<Section3ContentData>("section3");
    const content = useMemo(() => normalizeSection3Data(liveData), [liveData]);

    const sectionRef = useRef<HTMLElement | null>(null);
    const hrRef = useRef<HTMLHRElement | null>(null);
    const eyebrowRef = useRef<HTMLSpanElement | null>(null);
    const headlineRef = useRef<HTMLHeadingElement | null>(null);
    const descRef = useRef<HTMLParagraphElement | null>(null);
    const ctaWrapRef = useRef<HTMLDivElement | null>(null);
    const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
    const iconRefs = useRef<(HTMLDivElement | null)[]>([]);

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
            if (ctaWrapRef.current) {
                ctaWrapRef.current.style.opacity = "1";
                ctaWrapRef.current.style.transform = "translate3d(0, 0, 0)";
            }
            cardRefs.current.forEach((el) => {
                if (!el) return;
                el.style.opacity = "1";
                el.style.transform = "translate3d(0, 0, 0)";
            });
            iconRefs.current.forEach((el) => {
                if (!el) return;
                el.style.opacity = "1";
                el.style.transform = "scale3d(1, 1, 1)";
            });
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
        if (ctaWrapRef.current) {
            ctaWrapRef.current.style.opacity = "0";
            ctaWrapRef.current.style.transform = "translate3d(0, 14px, 0)";
        }
        cardRefs.current.forEach((el) => {
            if (!el) return;
            el.style.opacity = "0";
            el.style.transform = "translate3d(0, 24px, 0)";
        });
        iconRefs.current.forEach((el) => {
            if (!el) return;
            el.style.opacity = "0";
            el.style.transform = "scale3d(0.84, 0.84, 1)";
        });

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

                            if (ctaWrapRef.current) {
                                const cProxy = { y: 14, opacity: 0 };
                                animsRef.current.push(
                                    animate(cProxy, {
                                        y: [14, 0],
                                        opacity: [0, 1],
                                        duration: 480,
                                        ease: BEZIER_OUT,
                                        onUpdate: () => {
                                            if (run.cancelled || !ctaWrapRef.current) return;
                                            ctaWrapRef.current.style.transform = `translate3d(0, ${cProxy.y.toFixed(2)}px, 0)`;
                                            ctaWrapRef.current.style.opacity = cProxy.opacity.toFixed(3);
                                        },
                                    })
                                );
                            }

                            cardRefs.current.forEach((cardEl, idx) => {
                                if (!cardEl) return;
                                timersRef.current.push(
                                    window.setTimeout(() => {
                                        if (run.cancelled) return;
                                        const cardProxy = { y: 24, opacity: 0 };
                                        animsRef.current.push(
                                            animate(cardProxy, {
                                                y: [24, 0],
                                                opacity: [0, 1],
                                                duration: 540,
                                                ease: BEZIER_OUT,
                                                onUpdate: () => {
                                                    if (run.cancelled) return;
                                                    cardEl.style.transform = `translate3d(0, ${cardProxy.y.toFixed(2)}px, 0)`;
                                                    cardEl.style.opacity = cardProxy.opacity.toFixed(3);
                                                },
                                            })
                                        );

                                        const iconEl = iconRefs.current[idx];
                                        if (iconEl) {
                                            const iconProxy = { scale: 0.84, opacity: 0 };
                                            animsRef.current.push(
                                                animate(iconProxy, {
                                                    scale: [0.84, 1],
                                                    opacity: [0, 1],
                                                    duration: 460,
                                                    ease: BEZIER_OUT,
                                                    onUpdate: () => {
                                                        if (run.cancelled) return;
                                                        iconEl.style.transform = `scale3d(${iconProxy.scale.toFixed(4)}, ${iconProxy.scale.toFixed(4)}, 1)`;
                                                        iconEl.style.opacity = iconProxy.opacity.toFixed(3);
                                                    },
                                                })
                                            );
                                        }
                                    }, 140 + idx * 95)
                                );
                            });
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
    }, [content.eyebrow, content.headline, content.pillars]);

    return (
        <section
            ref={sectionRef}
            aria-label={content.eyebrow}
            className={`w-full border-t border-foreground/10 bg-zinc-950 py-16 sm:py-24 px-4 sm:px-6 lg:px-10 text-foreground ${className}`}
        >
            <div className="mx-auto flex w-full max-w-400 flex-col gap-y-12 sm:gap-y-16">
                <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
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

                    {content.ctaLabel && content.ctaHref && (
                        <div
                            ref={ctaWrapRef}
                            className="shrink-0 self-start md:self-center will-change-[transform,opacity] backface-hidden"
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

                <div className="grid grid-cols-1 gap-y-10 sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-4 lg:gap-x-0">
                    {content.pillars.map((pillar, idx) => {
                        const iconSrc =
                            pillar.iconType === "library"
                                ? getIconifySvgUrl(pillar.iconValue)
                                : pillar.iconValue;

                        return (
                            <div
                                key={`${pillar.title}-${idx}`}
                                ref={(el) => {
                                    cardRefs.current[idx] = el;
                                }}
                                className={`group flex flex-col items-start gap-y-4 will-change-[transform,opacity] backface-hidden ${
                                    idx > 0 ? "lg:border-l lg:border-foreground/15 lg:pl-8 xl:pl-10" : ""
                                } ${idx < content.pillars.length - 1 ? "lg:pr-8 xl:pr-10" : ""}`}
                            >
                                {iconSrc && (
                                    <div
                                        ref={(el) => {
                                            iconRefs.current[idx] = el;
                                        }}
                                        className="text-foreground/85 transition-transform duration-300 group-hover:-translate-y-0.5 will-change-[transform,opacity] backface-hidden"
                                    >
                                        <img
                                            src={iconSrc}
                                            alt={pillar.title}
                                            loading="lazy"
                                            decoding="async"
                                            className={`h-7 w-7 ${
                                                pillar.iconType === "library"
                                                    ? "invert opacity-90"
                                                    : "object-contain"
                                            }`}
                                        />
                                    </div>
                                )}
                                <h3 className="pt-1 text-xs sm:text-[13px] font-medium uppercase tracking-[0.18em] text-foreground">
                                    {pillar.title}
                                </h3>
                                <p className="max-w-xs text-xs leading-relaxed text-zinc-400">
                                    {pillar.description}
                                </p>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};