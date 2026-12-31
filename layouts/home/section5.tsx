"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { ArrowRight } from "lucide-react";
import { animate, cubicBezier, type JSAnimation } from "animejs";
import { Button } from "../../components/button";
import { useSectionObject } from "../../hooks/useSectionObject";
import {
    getIconifySvgUrl,
    type Section5ContentData,
    type Section5TechItem,
} from "../../lib/studioApi";

export interface Section5Props {
    backgroundSrc?: string;
    backgroundAlt?: string;
    className?: string;
}

const BEZIER_OUT = cubicBezier(0.122, 0.923, 0.474, 1.001);
const MEDIA_EASE = cubicBezier(0.16, 1, 0.3, 1);

const EMPTY_DATA: Section5ContentData = {
    eyebrow: "",
    headlineLines: [],
    description: "",
    backgroundSrc: "",
    backgroundAlt: "",
    ctaLabel: "",
    ctaHref: "",
    items: [],
};

function normalizeSection5Data(
    raw: Section5ContentData | null | undefined,
    backgroundSrc?: string,
    backgroundAlt?: string
): Section5ContentData {
    if (!raw || typeof raw !== "object") {
        return {
            ...EMPTY_DATA,
            backgroundSrc: backgroundSrc ?? "",
            backgroundAlt: backgroundAlt ?? "",
        };
    }

    const rawItems = Array.isArray(raw.items) ? raw.items : [];
    const items: Section5TechItem[] = rawItems.map((cur) => ({
        title: typeof cur?.title === "string" ? cur.title : "",
        subtitle: typeof cur?.subtitle === "string" ? cur.subtitle : "",
        iconType: cur?.iconType === "upload" ? "upload" : "library",
        iconValue: typeof cur?.iconValue === "string" ? cur.iconValue : "",
    }));

    return {
        eyebrow: typeof raw.eyebrow === "string" ? raw.eyebrow : "",
        headlineLines: Array.isArray(raw.headlineLines) ? raw.headlineLines.map(String) : [],
        description: typeof raw.description === "string" ? raw.description : "",
        backgroundSrc: backgroundSrc ?? (typeof raw.backgroundSrc === "string" ? raw.backgroundSrc : ""),
        backgroundAlt: backgroundAlt ?? (typeof raw.backgroundAlt === "string" ? raw.backgroundAlt : ""),
        ctaLabel: typeof raw.ctaLabel === "string" ? raw.ctaLabel : "",
        ctaHref: typeof raw.ctaHref === "string" ? raw.ctaHref : "",
        items,
    };
}

export const Section5: React.FC<Section5Props> = ({
                                                      backgroundSrc,
                                                      backgroundAlt,
                                                      className = "",
                                                  }) => {
    const { data: liveData } = useSectionObject<Section5ContentData>("section5");
    const content = useMemo(
        () => normalizeSection5Data(liveData, backgroundSrc, backgroundAlt),
        [liveData, backgroundSrc, backgroundAlt]
    );

    const sectionRef = useRef<HTMLElement | null>(null);
    const mediaWrapRef = useRef<HTMLDivElement | null>(null);
    const hrRef = useRef<HTMLHRElement | null>(null);
    const eyebrowRef = useRef<HTMLSpanElement | null>(null);
    const lineRefs = useRef<(HTMLSpanElement | null)[]>([]);
    const descRef = useRef<HTMLParagraphElement | null>(null);
    const ctaWrapRef = useRef<HTMLDivElement | null>(null);
    const techItemRefs = useRef<(HTMLDivElement | null)[]>([]);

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
            if (mediaWrapRef.current) {
                mediaWrapRef.current.style.opacity = "1";
                mediaWrapRef.current.style.transform = "scale3d(1, 1, 1)";
            }
            if (hrRef.current) hrRef.current.style.transform = "scale3d(1, 1, 1)";
            if (eyebrowRef.current) eyebrowRef.current.textContent = content.eyebrow;
            content.headlineLines.forEach((line, idx) => {
                const el = lineRefs.current[idx];
                if (el) el.textContent = line;
            });
            if (descRef.current) {
                descRef.current.style.opacity = "1";
                descRef.current.style.transform = "translate3d(0, 0, 0)";
            }
            if (ctaWrapRef.current) {
                ctaWrapRef.current.style.opacity = "1";
                ctaWrapRef.current.style.transform = "translate3d(0, 0, 0)";
            }
            techItemRefs.current.forEach((el) => {
                if (!el) return;
                el.style.opacity = "1";
                el.style.transform = "translate3d(0, 0, 0)";
            });
        };

        if (prefersReduced || hasPlayedRef.current) {
            revealInstant();
            return;
        }

        if (mediaWrapRef.current) {
            mediaWrapRef.current.style.opacity = "0";
            mediaWrapRef.current.style.transform = "scale3d(1.06, 1.06, 1)";
        }
        if (hrRef.current) {
            hrRef.current.style.transformOrigin = "left center";
            hrRef.current.style.transform = "scale3d(0, 1, 1)";
        }
        if (eyebrowRef.current) eyebrowRef.current.textContent = "";
        content.headlineLines.forEach((_, idx) => {
            const el = lineRefs.current[idx];
            if (el) el.textContent = "";
        });
        if (descRef.current) {
            descRef.current.style.opacity = "0";
            descRef.current.style.transform = "translate3d(0, 20px, 0)";
        }
        if (ctaWrapRef.current) {
            ctaWrapRef.current.style.opacity = "0";
            ctaWrapRef.current.style.transform = "translate3d(0, 18px, 0)";
        }
        techItemRefs.current.forEach((el) => {
            if (!el) return;
            el.style.opacity = "0";
            el.style.transform = "translate3d(20px, 0, 0)";
        });

        const run = { cancelled: false };

        const startEntrance = () => {
            if (hasPlayedRef.current || run.cancelled) return;
            hasPlayedRef.current = true;

            if (mediaWrapRef.current) {
                const mediaProxy = { opacity: 0, scale: 1.06 };
                animsRef.current.push(
                    animate(mediaProxy, {
                        opacity: [0, 1],
                        scale: [1.06, 1],
                        duration: 1050,
                        ease: MEDIA_EASE,
                        onUpdate: () => {
                            if (run.cancelled || !mediaWrapRef.current) return;
                            mediaWrapRef.current.style.opacity = mediaProxy.opacity.toFixed(3);
                            mediaWrapRef.current.style.transform = `scale3d(${mediaProxy.scale.toFixed(4)}, ${mediaProxy.scale.toFixed(4)}, 1)`;
                        },
                    })
                );
            }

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
                    if (run.cancelled) return;
                    const lines = content.headlineLines;
                    const totalChars = lines.reduce((sum, l) => sum + l.length, 0);
                    const charDelay = 20;
                    const totalMs = totalChars * charDelay;
                    const startedAt = performance.now();

                    const stepHeadline = (now: number) => {
                        if (run.cancelled) return;
                        const elapsed = now - startedAt;
                        let remaining = Math.min(totalChars, Math.floor(elapsed / charDelay));
                        for (let i = 0; i < lines.length; i++) {
                            const el = lineRefs.current[i];
                            const full = lines[i];
                            if (!el) continue;
                            const take = Math.max(0, Math.min(full.length, remaining));
                            const slice = full.slice(0, take);
                            if (el.textContent !== slice) el.textContent = slice;
                            remaining -= full.length;
                        }

                        if (elapsed < totalMs) {
                            rafsRef.current.push(window.requestAnimationFrame(stepHeadline));
                        } else {
                            if (descRef.current) {
                                const dProxy = { y: 20, opacity: 0 };
                                animsRef.current.push(
                                    animate(dProxy, {
                                        y: [20, 0],
                                        opacity: [0, 1],
                                        duration: 520,
                                        ease: BEZIER_OUT,
                                        onUpdate: () => {
                                            if (run.cancelled || !descRef.current) return;
                                            descRef.current.style.transform = `translate3d(0, ${dProxy.y.toFixed(2)}px, 0)`;
                                            descRef.current.style.opacity = dProxy.opacity.toFixed(3);
                                        },
                                    })
                                );
                            }

                            timersRef.current.push(
                                window.setTimeout(() => {
                                    if (run.cancelled || !ctaWrapRef.current) return;
                                    const cProxy = { y: 18, opacity: 0 };
                                    animsRef.current.push(
                                        animate(cProxy, {
                                            y: [18, 0],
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
                                }, 140)
                            );

                            techItemRefs.current.forEach((itemEl, idx) => {
                                if (!itemEl) return;
                                timersRef.current.push(
                                    window.setTimeout(() => {
                                        if (run.cancelled) return;
                                        const tProxy = { x: 20, opacity: 0 };
                                        animsRef.current.push(
                                            animate(tProxy, {
                                                x: [20, 0],
                                                opacity: [0, 1],
                                                duration: 500,
                                                ease: BEZIER_OUT,
                                                onUpdate: () => {
                                                    if (run.cancelled) return;
                                                    itemEl.style.transform = `translate3d(${tProxy.x.toFixed(2)}px, 0, 0)`;
                                                    itemEl.style.opacity = tProxy.opacity.toFixed(3);
                                                },
                                            })
                                        );
                                    }, 120 + idx * 95)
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
    }, [content.eyebrow, content.headlineLines, content.items]);

    return (
        <section
            ref={sectionRef}
            aria-label={content.eyebrow}
            className={`relative w-full overflow-hidden border-t border-foreground/10 bg-zinc-950 py-20 sm:py-28 px-4 sm:px-6 lg:px-10 text-foreground ${className}`}
        >
            {content.backgroundSrc && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 contain-[layout_style_paint]">
                    <div
                        ref={mediaWrapRef}
                        className="h-full w-full will-change-[transform,opacity] backface-hidden"
                    >
                        <img
                            src={content.backgroundSrc}
                            alt={content.backgroundAlt}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover object-center"
                        />
                    </div>
                    <div className="absolute inset-0 bg-linear-to-r from-zinc-950 via-zinc-950/55 to-zinc-950/90" />
                    <div className="absolute inset-0 bg-linear-to-t from-zinc-950 via-transparent to-zinc-950/85" />
                </div>
            )}

            <div className="relative z-10 mx-auto grid w-full max-w-400 grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-8">
                <div className="lg:col-span-5 flex flex-col items-start gap-y-5 sm:gap-y-6">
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
                        aria-label={content.headlineLines.join(" ")}
                        className="text-2xl sm:text-4xl lg:text-[2.6rem] font-normal uppercase tracking-[0.12em] leading-[1.15] text-foreground"
                    >
                        {content.headlineLines.map((line, idx) => (
                            <span
                                key={idx}
                                ref={(el) => { lineRefs.current[idx] = el; }}
                                className="block min-h-[1.15em]"
                            >
                                {line}
                            </span>
                        ))}
                    </h2>

                    <p
                        ref={descRef}
                        className="max-w-md text-xs sm:text-sm leading-relaxed text-zinc-300/90 will-change-[transform,opacity] backface-hidden"
                    >
                        {content.description}
                    </p>

                    {content.ctaLabel && content.ctaHref && (
                        <div ref={ctaWrapRef} className="pt-2 will-change-[transform,opacity] backface-hidden">
                            <Button
                                asLink
                                href={content.ctaHref}
                                variant="outline"
                                size="lg"
                                hasAnimation
                                wipeClassName="bg-foreground"
                                activeTextClassName="text-zinc-950 group"
                                blendMode="difference"
                                className="group bg-zinc-950/60 px-6 py-3 text-xs tracking-[0.18em] uppercase"
                                rightIcon={
                                    <ArrowRight
                                        size={15}
                                        className="transition-transform duration-300 group-hover:translate-x-1.5"
                                    />
                                }
                            >
                                {content.ctaLabel}
                            </Button>
                        </div>
                    )}
                </div>

                <div aria-hidden="true" className="hidden lg:block lg:col-span-3" />

                <div className="lg:col-span-4 flex flex-col gap-y-7 sm:gap-y-8 lg:pl-4">
                    {content.items.map((item, idx) => {
                        const iconSrc =
                            item.iconType === "library"
                                ? getIconifySvgUrl(item.iconValue)
                                : item.iconValue;

                        return (
                            <div
                                key={`${item.title}-${idx}`}
                                ref={(el) => { techItemRefs.current[idx] = el; }}
                                className="group flex items-start gap-x-4 will-change-[transform,opacity] backface-hidden"
                            >
                                {iconSrc && (
                                    <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-foreground/20 bg-zinc-950/75 text-foreground/85 transition-colors duration-300 group-hover:border-foreground/50 group-hover:text-foreground">
                                        <img
                                            src={iconSrc}
                                            alt={item.title}
                                            loading="lazy"
                                            decoding="async"
                                            className={`h-4.5 w-4.5 ${
                                                item.iconType === "library"
                                                    ? "invert opacity-90"
                                                    : "object-contain"
                                            }`}
                                        />
                                    </div>
                                )}

                                <div className="flex flex-col gap-y-1">
                                    <h3 className="text-xs sm:text-[13px] font-medium uppercase tracking-[0.18em] text-foreground">
                                        {item.title}
                                    </h3>
                                    <p className="text-[11px] sm:text-xs leading-relaxed text-zinc-400">
                                        {item.subtitle}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};