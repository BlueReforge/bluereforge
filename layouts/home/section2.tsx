"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { animate, cubicBezier, type JSAnimation } from "animejs";
import { Button } from "../../components/button.tsx";
import { useSectionObject } from "../../hooks/useSectionObject";
import { formatStudioExperience, type Section2ContentData } from "../../lib/studioApi";

export interface Section2Props {
    backgroundSrc?: string;
    backgroundAlt?: string;
    className?: string;
}

interface StudioStat {
    key: string;
    value: number;
    suffix?: string;
    label: string;
}

const BEZIER_OUT = cubicBezier(0.122, 0.923, 0.474, 1.001);
const MEDIA_EASE = cubicBezier(0.16, 1, 0.3, 1);

const PILLARS = ["CRÉATIVITÉ", "TECHNOLOGIE", "HUMAIN", "MONDES"];

const EMPTY_DATA: Section2ContentData = {
    eyebrow: "",
    headlineLines: [],
    description: "",
    backgroundSrc: "",
    backgroundAlt: "",
    studioStartDate: "",
    publishedGamesCount: 0,
    teamMembersCount: 0,
    ctaLabel: "",
    ctaHref: "",
};

export const Section2: React.FC<Section2Props> = ({ backgroundSrc, backgroundAlt, className = "" }) => {
    const { data: liveData } = useSectionObject<Section2ContentData>("section2");

    const [nowTick, setNowTick] = useState(() => new Date());
    useEffect(() => {
        const timer = window.setInterval(() => setNowTick(new Date()), 60_000);
        return () => window.clearInterval(timer);
    }, []);

    const content = useMemo<Section2ContentData>(() => {
        const base = liveData ?? EMPTY_DATA;
        return {
            ...EMPTY_DATA,
            ...base,
            backgroundSrc: backgroundSrc ?? base.backgroundSrc,
            backgroundAlt: backgroundAlt ?? base.backgroundAlt ?? "",
        };
    }, [liveData, backgroundSrc, backgroundAlt]);

    const experience = useMemo(
        () => formatStudioExperience(content.studioStartDate, nowTick),
        [content.studioStartDate, nowTick]
    );

    const stats = useMemo<StudioStat[]>(
        () => [
            { key: "exp", value: experience.value, label: experience.label },
            { key: "games", value: Math.max(0, content.publishedGamesCount), label: "Jeux publiés" },
            { key: "team", value: Math.max(0, content.teamMembersCount), label: "Membres d'équipe" },
        ],
        [experience.value, experience.label, content.publishedGamesCount, content.teamMembersCount]
    );

    const sectionRef = useRef<HTMLElement | null>(null);
    const mediaWrapRef = useRef<HTMLDivElement | null>(null);
    const pillarRefs = useRef<(HTMLSpanElement | null)[]>([]);
    const hrRef = useRef<HTMLHRElement | null>(null);
    const eyebrowRef = useRef<HTMLSpanElement | null>(null);
    const lineRefs = useRef<(HTMLSpanElement | null)[]>([]);
    const descRef = useRef<HTMLParagraphElement | null>(null);
    const statsWrapRef = useRef<HTMLDivElement | null>(null);
    const statValRefs = useRef<(HTMLSpanElement | null)[]>([]);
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
            if (mediaWrapRef.current) {
                mediaWrapRef.current.style.opacity = "1";
                mediaWrapRef.current.style.transform = "scale3d(1, 1, 1)";
            }
            pillarRefs.current.forEach((el) => {
                if (!el) return;
                el.style.opacity = "1";
                el.style.transform = "translate3d(0, 0, 0)";
            });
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
            if (statsWrapRef.current) {
                statsWrapRef.current.style.opacity = "1";
                statsWrapRef.current.style.transform = "translate3d(0, 0, 0)";
            }
            stats.forEach((s, idx) => {
                const el = statValRefs.current[idx];
                if (el) el.textContent = `${s.value}${s.suffix ?? ""}`;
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

        if (mediaWrapRef.current) {
            mediaWrapRef.current.style.opacity = "0";
            mediaWrapRef.current.style.transform = "scale3d(1.06, 1.06, 1)";
        }
        pillarRefs.current.forEach((el) => {
            if (!el) return;
            el.style.opacity = "0";
            el.style.transform = "translate3d(-14px, 0, 0)";
        });
        if (hrRef.current) {
            hrRef.current.style.transformOrigin = "left center";
            hrRef.current.style.transform = "scale3d(0, 1, 1)";
        }
        if (descRef.current) {
            descRef.current.style.opacity = "0";
            descRef.current.style.transform = "translate3d(0, 20px, 0)";
        }
        if (statsWrapRef.current) {
            statsWrapRef.current.style.opacity = "0";
            statsWrapRef.current.style.transform = "translate3d(0, 18px, 0)";
        }
        if (ctaWrapRef.current) {
            ctaWrapRef.current.style.opacity = "0";
            ctaWrapRef.current.style.transform = "translate3d(0, 18px, 0)";
        }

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
                        duration: 950,
                        ease: MEDIA_EASE,
                        onUpdate: () => {
                            if (run.cancelled || !mediaWrapRef.current) return;
                            mediaWrapRef.current.style.opacity = mediaProxy.opacity.toFixed(3);
                            mediaWrapRef.current.style.transform = `scale3d(${mediaProxy.scale.toFixed(4)}, ${mediaProxy.scale.toFixed(4)}, 1)`;
                        },
                    })
                );
            }

            pillarRefs.current.forEach((el, idx) => {
                if (!el) return;
                timersRef.current.push(
                    window.setTimeout(() => {
                        if (run.cancelled) return;
                        const pProxy = { x: -14, opacity: 0 };
                        animsRef.current.push(
                            animate(pProxy, {
                                x: [-14, 0],
                                opacity: [0, 1],
                                duration: 480,
                                ease: BEZIER_OUT,
                                onUpdate: () => {
                                    if (run.cancelled) return;
                                    el.style.transform = `translate3d(${pProxy.x.toFixed(2)}px, 0, 0)`;
                                    el.style.opacity = pProxy.opacity.toFixed(3);
                                },
                            })
                        );
                    }, 220 + idx * 80)
                );
            });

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
                const charDelay = 18;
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
                                    if (run.cancelled) return;
                                    if (statsWrapRef.current) {
                                        const sProxy = { y: 18, opacity: 0 };
                                        animsRef.current.push(
                                            animate(sProxy, {
                                                y: [18, 0],
                                                opacity: [0, 1],
                                                duration: 500,
                                                ease: BEZIER_OUT,
                                                onUpdate: () => {
                                                    if (run.cancelled || !statsWrapRef.current) return;
                                                    statsWrapRef.current.style.transform = `translate3d(0, ${sProxy.y.toFixed(2)}px, 0)`;
                                                    statsWrapRef.current.style.opacity = sProxy.opacity.toFixed(3);
                                                },
                                            })
                                        );
                                    }

                                    stats.forEach((stat, idx) => {
                                        const el = statValRefs.current[idx];
                                        if (!el) return;
                                        const countProxy = { val: 0 };
                                        animsRef.current.push(
                                            animate(countProxy, {
                                                val: [0, stat.value],
                                                duration: 850 + idx * 120,
                                                ease: BEZIER_OUT,
                                                onUpdate: () => {
                                                    if (run.cancelled) return;
                                                    const nextText = `${Math.round(countProxy.val)}${stat.suffix ?? ""}`;
                                                    if (el.textContent !== nextText) el.textContent = nextText;
                                                },
                                            })
                                        );
                                    });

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
                                        }, 180)
                                    );
                                }, 160)
                            );
                        }
                    };
                    rafsRef.current.push(window.requestAnimationFrame(stepHeadline));
                }, 220)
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
    }, [content.eyebrow, content.headlineLines, stats]);

    return (
        <section ref={sectionRef} aria-label={content.eyebrow} className={`w-full py-16 sm:py-24 px-4 sm:px-6 lg:px-10 text-foreground ${className}`}>
            <div className="mx-auto grid w-full max-w-400 grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
                <div className="relative lg:col-span-6 overflow-hidden bg-zinc-900/40 contain-[layout_style_paint]">
                    <div ref={mediaWrapRef} className="relative aspect-16/10 sm:aspect-video lg:aspect-16/10 w-full will-change-[transform,opacity] backface-hidden">
                        {content.backgroundSrc && (
                            <img src={content.backgroundSrc} alt={content.backgroundAlt} loading="lazy" decoding="async" className="h-full w-full object-cover object-center" />
                        )}
                    </div>
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-r from-zinc-950/85 via-zinc-950/65 to-transparent" />
                    <div className="pointer-events-none absolute inset-y-0 left-5 sm:left-8 flex flex-col justify-center gap-y-3 sm:gap-y-4">
                        {PILLARS.map((pillar, idx) => (
                            <span key={pillar} ref={(el) => { pillarRefs.current[idx] = el; }} className="text-[10px] sm:text-xs font-medium uppercase tracking-[0.24em] text-zinc-300/80 will-change-[transform,opacity] backface-hidden">
                                {pillar}
                            </span>
                        ))}
                    </div>
                </div>

                <div className="lg:col-span-6 flex flex-col items-start gap-y-5 sm:gap-y-6 lg:pl-4">
                    <div className="flex items-center gap-3">
                        <hr ref={hrRef} className="w-7 border-foreground/50 will-change-transform backface-hidden" />
                        <span ref={eyebrowRef} className="min-h-[1em] text-[10px] sm:text-xs font-medium uppercase tracking-[0.22em] text-zinc-400">
                            {content.eyebrow}
                        </span>
                    </div>

                    <h2 aria-label={content.headlineLines.join(" ")} className="text-2xl sm:text-4xl lg:text-[2.65rem] font-normal uppercase leading-[1.15] text-foreground">
                        {content.headlineLines.map((line, idx) => (
                            <span key={idx} ref={(el) => { lineRefs.current[idx] = el; }} className="block min-h-[1.15em]">{line}</span>
                        ))}
                    </h2>

                    <p ref={descRef} className="max-w-lg text-xs sm:text-sm leading-relaxed text-zinc-300/90 will-change-[transform,opacity] backface-hidden">
                        {content.description}
                    </p>

                    <div ref={statsWrapRef} className="grid w-full max-w-lg grid-cols-3 gap-4 sm:gap-6 pt-2 will-change-[transform,opacity] backface-hidden">
                        {stats.map((stat, idx) => (
                            <div key={stat.key} className={`flex flex-col gap-y-1 ${idx > 0 ? "border-l border-foreground/15 pl-4 sm:pl-6" : ""}`}>
                                <span ref={(el) => { statValRefs.current[idx] = el; }} className="text-xl sm:text-2xl lg:text-[1.75rem] font-medium tracking-wide text-foreground">
                                    {`${stat.value}${stat.suffix ?? ""}`}
                                </span>
                                <span className="text-[11px] sm:text-xs text-zinc-400">
                                    {stat.label}
                                </span>
                            </div>
                        ))}
                    </div>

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
                                className="group justify-center sm:justify-start px-5 py-3 text-xs md:text-[15px] uppercase"
                                rightIcon={<ArrowRight size={15} className="transition-transform duration-300 group-hover:translate-x-1.5" />}
                            >
                                {content.ctaLabel}
                            </Button>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
};