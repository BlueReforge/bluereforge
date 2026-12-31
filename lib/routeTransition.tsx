"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router";
import { animate, cubicBezier, type JSAnimation } from "animejs";
import { useLenis } from "./smoothScrollProvider";

type Phase = "idle" | "leaving" | "entering";

interface RouteTransitionContextValue {
    navigateWithTransition: (to: string, options?: { replace?: boolean; label?: string }) => void;
    isTransitioning: boolean;
}

const DEFAULT_ROUTE_LABELS: Record<string, string> = {
    "/": "Accueil",
    "/games": "Jeux",
    "/minecraft": "Minecraft",
    "/news": "Nouveautés",
    "/support": "Support",
    "/store": "Boutique",
    "/about": "Studio",
    "/careers": "Carrières",
};

function resolvePageLabel(to: string, routeLabels: Record<string, string>): string {
    const cleanPath = to.split(/[?#]/)[0] || "/";
    if (routeLabels[cleanPath]) return routeLabels[cleanPath];

    const lastSegment = cleanPath.split("/").filter(Boolean).pop();
    if (!lastSegment) return routeLabels["/"] ?? "Accueil";

    return decodeURIComponent(lastSegment).replace(/[-_]+/g, " ");
}

const BEZIER_WIPE = cubicBezier(0.122, 0.923, 0.474, 1.001);

const RouteTransitionContext = createContext<RouteTransitionContextValue | null>(null);

export const useRouteTransition = () => {
    const ctx = useContext(RouteTransitionContext);
    if (!ctx) throw new Error("useRouteTransition must be used inside RouteTransitionProvider");
    return ctx;
};

export const RouteTransitionProvider: React.FC<{
    children: React.ReactNode;
    routeLabels?: Record<string, string>;
    leaveMs?: number;
    holdMs?: number;
    enterMs?: number;
}> = ({
          children,
          routeLabels = DEFAULT_ROUTE_LABELS,
          leaveMs = 340,
          holdMs = 150,
          enterMs = 340,
      }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const { lenis } = useLenis();

    const [mounted, setMounted] = useState(false);
    const [phase, setPhase] = useState<Phase>("idle");
    const [pageTitle, setPageTitle] = useState("");

    const curtainRef = useRef<HTMLDivElement | null>(null);
    const textRef = useRef<HTMLSpanElement | null>(null);
    const animRef = useRef<JSAnimation | null>(null);
    const timersRef = useRef<number[]>([]);
    const runIdRef = useRef(0);
    const isTransitioningRef = useRef(false);
    const pendingLocationKeyRef = useRef<string | null>(null);
    const lastLocationKeyRef = useRef(location.key);

    const clearTimers = () => {
        timersRef.current.forEach((id) => window.clearTimeout(id));
        timersRef.current = [];
    };

    const prefersReducedMotion = () =>
        typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const resetScrollToTop = useCallback(() => {
        window.scrollTo({ top: 0, left: 0, behavior: "auto" });
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
        lenis?.scrollTo(0, { immediate: true, force: true });
    }, [lenis]);

    useEffect(() => {
        setMounted(true);
        if ("scrollRestoration" in window.history) {
            window.history.scrollRestoration = "manual";
        }
    }, []);

    const runEnter = useCallback(
        (token: number) => {
            setPhase("entering");

            const curtainEl = curtainRef.current;
            const textEl = textRef.current;

            if (!curtainEl || prefersReducedMotion()) {
                if (curtainEl) {
                    curtainEl.style.transformOrigin = "right center";
                    curtainEl.style.transform = "scaleX(0)";
                }
                if (textEl) {
                    textEl.style.opacity = "0";
                    textEl.style.transform = "scale(0.92)";
                }
                lenis?.start();
                isTransitioningRef.current = false;
                pendingLocationKeyRef.current = null;
                setPhase("idle");
                return;
            }

            const t = window.setTimeout(() => {
                if (runIdRef.current !== token || !curtainRef.current) return;

                curtainRef.current.style.transformOrigin = "right center";

                const proxy = { progress: 0 };
                animRef.current?.cancel();
                animRef.current = animate(proxy, {
                    progress: [0, 1],
                    duration: enterMs,
                    ease: BEZIER_WIPE,
                    onUpdate: () => {
                        if (runIdRef.current !== token || !curtainRef.current) return;
                        const p = proxy.progress;
                        curtainRef.current.style.transform = `scaleX(${(1 - p).toFixed(4)})`;

                        if (textRef.current) {
                            const textOpacity = Math.max(0, 1 - p * 1.4);
                            const textScale = 1 + p * 0.04;
                            textRef.current.style.opacity = textOpacity.toFixed(3);
                            textRef.current.style.transform = `scale(${textScale.toFixed(4)})`;
                        }
                    },
                    onComplete: () => {
                        if (runIdRef.current !== token) return;
                        if (curtainRef.current) {
                            curtainRef.current.style.transform = "scaleX(0)";
                        }
                        if (textRef.current) {
                            textRef.current.style.opacity = "0";
                            textRef.current.style.transform = "scale(0.92)";
                        }
                        lenis?.start();
                        isTransitioningRef.current = false;
                        pendingLocationKeyRef.current = null;
                        setPhase("idle");
                    },
                });
            }, holdMs);

            timersRef.current.push(t);
        },
        [enterMs, holdMs, lenis]
    );

    const navigateWithTransition = useCallback(
        (to: string, options?: { replace?: boolean; label?: string }) => {
            const currentFull = `${location.pathname}${location.search}${location.hash}`;
            if (to === currentFull) return;

            const nextTitle = options?.label?.trim() || resolvePageLabel(to, routeLabels);
            setPageTitle(nextTitle);

            const token = ++runIdRef.current;
            animRef.current?.cancel();
            clearTimers();
            isTransitioningRef.current = true;
            setPhase("leaving");
            lenis?.stop();

            const curtainEl = curtainRef.current;
            const textEl = textRef.current;

            const commitSwap = () => {
                if (runIdRef.current !== token) return;
                pendingLocationKeyRef.current = "awaiting-commit";
                navigate(to, { replace: options?.replace });

                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        if (runIdRef.current !== token) return;
                        resetScrollToTop();
                        runEnter(token);
                    });
                });
            };

            if (!curtainEl || prefersReducedMotion()) {
                if (curtainEl) {
                    curtainEl.style.transformOrigin = "left center";
                    curtainEl.style.transform = "scaleX(1)";
                }
                if (textEl) {
                    textEl.style.opacity = "1";
                    textEl.style.transform = "scale(1)";
                }
                commitSwap();
                return;
            }

            curtainEl.style.transformOrigin = "left center";
            curtainEl.style.transform = "scaleX(0)";
            if (textEl) {
                textEl.style.opacity = "0";
                textEl.style.transform = "scale(0.92)";
            }

            const proxy = { progress: 0 };
            animRef.current = animate(proxy, {
                progress: [0, 1],
                duration: leaveMs,
                ease: BEZIER_WIPE,
                onUpdate: () => {
                    if (runIdRef.current !== token || !curtainRef.current) return;
                    const p = proxy.progress;
                    curtainRef.current.style.transform = `scaleX(${p.toFixed(4)})`;

                    if (textRef.current) {
                        const textProgress = Math.min(1, Math.max(0, (p - 0.15) / 0.85));
                        const scale = 0.92 + textProgress * 0.08;
                        textRef.current.style.opacity = textProgress.toFixed(3);
                        textRef.current.style.transform = `scale(${scale.toFixed(4)})`;
                    }
                },
                onComplete: commitSwap,
            });
        },
        [location.pathname, location.search, location.hash, routeLabels, leaveMs, lenis, navigate, resetScrollToTop, runEnter]
    );

    useEffect(() => {
        if (!mounted) return;
        const prevKey = lastLocationKeyRef.current;
        lastLocationKeyRef.current = location.key;

        if (prevKey === location.key) return;
        if (isTransitioningRef.current && pendingLocationKeyRef.current === "awaiting-commit") {
            pendingLocationKeyRef.current = location.key;
            return;
        }

        setPageTitle(resolvePageLabel(location.pathname, routeLabels));

        const token = ++runIdRef.current;
        animRef.current?.cancel();
        clearTimers();
        isTransitioningRef.current = true;
        lenis?.stop();

        if (curtainRef.current) {
            curtainRef.current.style.transformOrigin = "right center";
            curtainRef.current.style.transform = "scaleX(1)";
        }
        if (textRef.current) {
            textRef.current.style.opacity = "1";
            textRef.current.style.transform = "scale(1)";
        }

        resetScrollToTop();
        runEnter(token);
    }, [location.key, location.pathname, mounted, lenis, routeLabels, resetScrollToTop, runEnter]);

    useEffect(() => {
        return () => {
            runIdRef.current += 1;
            animRef.current?.cancel();
            clearTimers();
            lenis?.start();
        };
    }, [lenis]);

    const overlay = mounted
        ? createPortal(
            <div
                aria-hidden={phase === "idle"}
                data-lenis-prevent
                className={`fixed inset-0 z-9999 flex items-center justify-center select-none overflow-hidden ${
                    phase === "idle" ? "pointer-events-none" : "pointer-events-auto"
                }`}
            >
                <div
                    ref={curtainRef}
                    style={{ transform: "scaleX(0)", transformOrigin: "left center" }}
                    className="absolute inset-0 bg-background will-change-transform"
                />
                <span
                    ref={textRef}
                    style={{ opacity: 0, transform: "scale(0.92)" }}
                    className="relative z-10 px-6 text-center text-lg sm:text-2xl font-medium uppercase text-foreground will-change-[transform,opacity]"
                >
                    {pageTitle}
                </span>
            </div>,
            document.body
        )
        : null;

    return (
        <RouteTransitionContext.Provider value={{ navigateWithTransition, isTransitioning: phase !== "idle" }}>
            {children}
            {overlay}
        </RouteTransitionContext.Provider>
    );
};