"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { animate, cubicBezier, type JSAnimation } from "animejs";
import { Button } from "../../components/button";
import { Link } from "../../lib/navigation.tsx";
import { useSectionObject } from "../../hooks/useSectionObject";
import {
    extractLatestNewsArticles,
    fetchSection,
    getWsUrl,
    type NewsArticleItem,
    type Section6ContentData,
} from "../../lib/studioApi";

export interface Section6Props {
    className?: string;
}

const BEZIER_OUT = cubicBezier(0.122, 0.923, 0.474, 1.001);

const EMPTY_DATA: Section6ContentData = {
    eyebrow: "",
    headline: "",
    ctaLabel: "",
    ctaHref: "",
    quoteText: "",
    quoteAuthor: "",
    articles: [],
};

function normalizeSection6Data(raw: Section6ContentData | null | undefined): Section6ContentData {
    if (!raw || typeof raw !== "object") return EMPTY_DATA;
    return {
        eyebrow: typeof raw.eyebrow === "string" ? raw.eyebrow : "",
        headline: typeof raw.headline === "string" ? raw.headline : "",
        ctaLabel: typeof raw.ctaLabel === "string" ? raw.ctaLabel : "",
        ctaHref: typeof raw.ctaHref === "string" ? raw.ctaHref : "",
        quoteText: typeof raw.quoteText === "string" ? raw.quoteText : "",
        quoteAuthor: typeof raw.quoteAuthor === "string" ? raw.quoteAuthor : "",
        articles: extractLatestNewsArticles(raw.articles, 3),
    };
}

export const Section6: React.FC<Section6Props> = ({ className = "" }) => {
    const { data: liveData } = useSectionObject<Section6ContentData>("section6");
    const content = useMemo(() => normalizeSection6Data(liveData), [liveData]);

    const [newsArticles, setNewsArticles] = useState<NewsArticleItem[]>(() => content.articles ?? []);

    useEffect(() => {
        let active = true;

        const loadLatestNews = async () => {
            try {
                const doc = await fetchSection<unknown>("news");
                if (!active) return;
                const latest = extractLatestNewsArticles(doc.items ?? doc.data, 3);
                setNewsArticles(latest);
            } catch {
                if (!active) return;
                setNewsArticles(content.articles ?? []);
            }
        };

        loadLatestNews();

        let ws: WebSocket | null = null;
        try {
            ws = new WebSocket(getWsUrl());
            ws.onmessage = (ev) => {
                try {
                    const msg = JSON.parse(String(ev.data)) as { section?: string };
                    if (msg?.section === "news") loadLatestNews();
                } catch {
                    // ignore malformed WS frames
                }
            };
        } catch {
            // ignore WS errors
        }

        return () => {
            active = false;
            ws?.close();
        };
    }, [content.articles]);

    const articlesToDisplay = useMemo(
        () => extractLatestNewsArticles(newsArticles.length ? newsArticles : content.articles, 3),
        [newsArticles, content.articles]
    );

    const sectionRef = useRef<HTMLElement | null>(null);
    const hrRef = useRef<HTMLHRElement | null>(null);
    const eyebrowRef = useRef<HTMLSpanElement | null>(null);
    const headlineRef = useRef<HTMLHeadingElement | null>(null);
    const cardRefs = useRef<(HTMLAnchorElement | null)[]>([]);
    const asideRef = useRef<HTMLDivElement | null>(null);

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
            cardRefs.current.forEach((el) => {
                if (!el) return;
                el.style.opacity = "1";
                el.style.transform = "translate3d(0, 0, 0)";
            });
            if (asideRef.current) {
                asideRef.current.style.opacity = "1";
                asideRef.current.style.transform = "translate3d(0, 0, 0)";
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
        cardRefs.current.forEach((el) => {
            if (!el) return;
            el.style.opacity = "0";
            el.style.transform = "translate3d(0, 26px, 0)";
        });
        if (asideRef.current) {
            asideRef.current.style.opacity = "0";
            asideRef.current.style.transform = "translate3d(18px, 0, 0)";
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
                                    }, 110 + idx * 100)
                                );
                            });

                            timersRef.current.push(
                                window.setTimeout(() => {
                                    if (run.cancelled || !asideRef.current) return;
                                    const aProxy = { x: 18, opacity: 0 };
                                    animsRef.current.push(
                                        animate(aProxy, {
                                            x: [18, 0],
                                            opacity: [0, 1],
                                            duration: 540,
                                            ease: BEZIER_OUT,
                                            onUpdate: () => {
                                                if (run.cancelled || !asideRef.current) return;
                                                asideRef.current.style.transform = `translate3d(${aProxy.x.toFixed(2)}px, 0, 0)`;
                                                asideRef.current.style.opacity = aProxy.opacity.toFixed(3);
                                            },
                                        })
                                    );
                                }, 420)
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
    }, [content.eyebrow, content.headline, articlesToDisplay]);

    return (
        <section
            ref={sectionRef}
            aria-label={content.eyebrow}
            className={`w-full py-16 sm:py-24 px-4 sm:px-6 lg:px-10 text-foreground ${className}`}
        >
            <div className="mx-auto flex w-full max-w-400 flex-col gap-y-10 sm:gap-y-12">
                <div className="flex flex-col items-start gap-y-4">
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
                        className="min-h-[1.15em] text-2xl sm:text-4xl lg:text-[2.65rem] font-normal uppercase tracking-[0.12em] leading-[1.15] text-foreground"
                    >
                        {content.headline}
                    </h2>
                </div>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-12 lg:gap-6">
                    {articlesToDisplay.map((article, idx) => (
                        <Link
                            key={article.id ?? `${article.title}-${idx}`}
                            ref={(el) => {
                                cardRefs.current[idx] = el;
                            }}
                            href={article.href}
                            className="group relative flex min-h-68 sm:min-h-72 lg:col-span-3 flex-col justify-end overflow-hidden border border-foreground/12 bg-zinc-900/40 p-6 transition-colors duration-300 hover:border-foreground/40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground/50 will-change-[transform,opacity] backface-hidden"
                        >
                            {article.imageSrc && (
                                <img
                                    src={article.imageSrc}
                                    alt={article.imageAlt ?? article.title}
                                    loading="lazy"
                                    decoding="async"
                                    className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-center opacity-70 transition-transform duration-700 ease-out group-hover:scale-105 group-hover:opacity-85"
                                />
                            )}
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 z-0 bg-linear-to-t from-zinc-950 via-zinc-950/65 to-zinc-950/15"
                            />
                            <div className="relative z-10 flex flex-col gap-y-2.5">
                                <time className="text-[10px] font-medium uppercase tracking-[0.2em] text-zinc-400">
                                    {article.date}
                                </time>
                                <h3 className="text-sm sm:text-[15px] font-normal leading-snug text-foreground">
                                    {article.title}
                                </h3>
                                <span className="inline-flex items-center gap-2 pt-1.5 text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.2em] text-zinc-300 transition-colors duration-300 group-hover:text-foreground">
                                    <span>LIRE LA SUITE</span>
                                    <ArrowRight
                                        size={13}
                                        className="transition-transform duration-300 group-hover:translate-x-1.5"
                                    />
                                </span>
                            </div>
                        </Link>
                    ))}

                    <div
                        ref={asideRef}
                        className="flex flex-col justify-between gap-y-8 sm:col-span-2 lg:col-span-3 lg:pl-6 will-change-[transform,opacity] backface-hidden"
                    >
                        {content.ctaLabel && content.ctaHref && (
                            <div className="self-start">
                                <Button
                                    asLink
                                    href={content.ctaHref}
                                    variant="ghost"
                                    size="sm"
                                    hasAnimation
                                    wipeClassName="bg-foreground"
                                    activeTextClassName="text-zinc-950 group"
                                    blendMode="difference"
                                    className="group border-b border-foreground/30 px-2 py-2 text-[10px] sm:text-[11px] tracking-[0.2em] uppercase"
                                    rightIcon={
                                        <ArrowRight
                                            size={13}
                                            className="transition-transform duration-300 group-hover:translate-x-1.5"
                                        />
                                    }
                                >
                                    {content.ctaLabel}
                                </Button>
                            </div>
                        )}

                        {(content.quoteText || content.quoteAuthor) && (
                            <figure className="flex flex-col gap-y-4">
                                {content.quoteText && (
                                    <blockquote className="text-xs sm:text-sm italic leading-relaxed text-zinc-300/90">
                                        {content.quoteText}
                                    </blockquote>
                                )}
                                {content.quoteAuthor && (
                                    <figcaption className="text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.22em] text-zinc-400">
                                        {content.quoteAuthor}
                                    </figcaption>
                                )}
                            </figure>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
};