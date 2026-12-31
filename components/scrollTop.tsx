"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowUp } from "lucide-react";
import { animate, cubicBezier, type JSAnimation } from "animejs";
import { Button } from "./button.tsx";
import { useLenis } from "../lib/smoothScrollProvider";

export interface ScrollTopProps {
    /** Selector or #id for the second section (e.g. "#section-2" or "[data-section='2']") */
    targetSelector?: string;
    /** Extra pixels past the bottom of the target section before showing */
    offsetAfterSection?: number;
    /** Fallback scrollY threshold if the target element isn't mounted yet */
    fallbackThreshold?: number;
    /** Lenis scroll duration in seconds */
    scrollDuration?: number;
    ariaLabel?: string;
    className?: string;
}

const BEZIER_OUT = cubicBezier(0.122, 0.923, 0.474, 1.001);

export const ScrollTop: React.FC<ScrollTopProps> = ({
                                                            targetSelector = "#hero",
                                                            offsetAfterSection = 0,
                                                            fallbackThreshold = 1400,
                                                            scrollDuration = 1.1,
                                                            ariaLabel = "Retour en haut de la page",
                                                            className = "",
                                                        }) => {
    const [mounted, setMounted] = useState(false);
    const [shouldShow, setShouldShow] = useState(false);
    const [isRendered, setIsRendered] = useState(false);

    const wrapRef = useRef<HTMLDivElement | null>(null);
    const animRef = useRef<JSAnimation | null>(null);
    const isClosingRef = useRef(false);
    const runIdRef = useRef(0);

    const { lenis, scrollTo } = useLenis();

    useEffect(() => {
        setMounted(true);
    }, []);

    const prefersReducedMotion = () =>
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Detect when the viewport has scrolled past the bottom of Section 2
    useEffect(() => {
        if (typeof window === "undefined") return;

        let rafId: number | null = null;

        const evaluateVisibility = () => {
            rafId = null;
            const targetEl = document.querySelector<HTMLElement>(targetSelector);

            if (targetEl) {
                const rect = targetEl.getBoundingClientRect();
                setShouldShow(rect.bottom + offsetAfterSection <= 0);
                return;
            }

            setShouldShow(window.scrollY >= fallbackThreshold);
        };

        const scheduleCheck = () => {
            if (rafId !== null) return;
            rafId = window.requestAnimationFrame(evaluateVisibility);
        };

        evaluateVisibility();

        window.addEventListener("scroll", scheduleCheck, { passive: true });
        window.addEventListener("resize", scheduleCheck, { passive: true });
        lenis?.on("scroll", scheduleCheck);

        return () => {
            if (rafId !== null) window.cancelAnimationFrame(rafId);
            window.removeEventListener("scroll", scheduleCheck);
            window.removeEventListener("resize", scheduleCheck);
            lenis?.off("scroll", scheduleCheck);
        };
    }, [targetSelector, offsetAfterSection, fallbackThreshold, lenis]);

    // Animate enter / exit with Anime.js cubic-bezier
    useEffect(() => {
        if (!mounted) return;

        const token = ++runIdRef.current;
        animRef.current?.cancel();
        animRef.current = null;

        if (shouldShow) {
            isClosingRef.current = false;
            setIsRendered(true);

            queueMicrotask(() => {
                if (runIdRef.current !== token || !wrapRef.current) return;
                const el = wrapRef.current;

                if (prefersReducedMotion()) {
                    el.style.opacity = "1";
                    el.style.transform = "translate3d(0, 0, 0)";
                    return;
                }

                const proxy = { y: 16, opacity: 0 };
                el.style.opacity = "0";
                el.style.transform = "translate3d(0, 16px, 0)";

                animRef.current = animate(proxy, {
                    y: [16, 0],
                    opacity: [0, 1],
                    duration: 420,
                    ease: BEZIER_OUT,
                    onUpdate: () => {
                        if (runIdRef.current !== token || !wrapRef.current) return;
                        wrapRef.current.style.transform = `translate3d(0, ${proxy.y.toFixed(2)}px, 0)`;
                        wrapRef.current.style.opacity = proxy.opacity.toFixed(3);
                    },
                });
            });
        } else if (isRendered) {
            isClosingRef.current = true;
            const el = wrapRef.current;

            if (!el || prefersReducedMotion()) {
                setIsRendered(false);
                isClosingRef.current = false;
                return;
            }

            const proxy = { y: 0, opacity: 1 };
            animRef.current = animate(proxy, {
                y: [0, 14],
                opacity: [1, 0],
                duration: 280,
                ease: BEZIER_OUT,
                onUpdate: () => {
                    if (runIdRef.current !== token || !wrapRef.current) return;
                    wrapRef.current.style.transform = `translate3d(0, ${proxy.y.toFixed(2)}px, 0)`;
                    wrapRef.current.style.opacity = proxy.opacity.toFixed(3);
                },
                onComplete: () => {
                    if (runIdRef.current !== token) return;
                    setIsRendered(false);
                    isClosingRef.current = false;
                },
            });
        }
    }, [shouldShow, mounted, isRendered]);

    useEffect(() => {
        return () => {
            runIdRef.current += 1;
            animRef.current?.cancel();
        };
    }, []);

    const handleScrollTop = useCallback(() => {
        if (lenis) {
            scrollTo(0, { offset: 0, duration: scrollDuration });
            return;
        }
        window.scrollTo({
            top: 0,
            behavior: prefersReducedMotion() ? "auto" : "smooth",
        });
    }, [lenis, scrollTo, scrollDuration]);

    if (!mounted || !isRendered) return null;

    const buttonNode = (
        <div
            ref={wrapRef}
            style={{ opacity: 0, transform: "translate3d(0, 16px, 0)" }}
            className={`fixed bottom-5 right-5 sm:bottom-7 sm:right-7 z-50 will-change-[transform,opacity] backface-hidden ${className}`}
        >
            <Button
                type="button"
                variant="outline"
                size="md"
                asIcon
                hasAnimation
                wipeClassName="bg-foreground"
                activeTextClassName="text-zinc-950 group"
                blendMode="difference"
                aria-label={ariaLabel}
                title={ariaLabel}
                onClick={handleScrollTop}
                className="group h-11 w-11 border-foreground/20 bg-zinc-950/85 backdrop-blur-sm shadow-[0_12px_32px_rgba(0,0,0,0.65)]"
                leftIcon={
                    <ArrowUp
                        size={17}
                        className="transition-transform duration-300 group-hover:-translate-y-0.5"
                    />
                }
            />
        </div>
    );

    return createPortal(buttonNode, document.body);
};