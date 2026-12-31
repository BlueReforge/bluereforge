import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { animate, cubicBezier, type JSAnimation, stagger } from "animejs";
import { ArrowRight, ChevronRight, Compass, Menu, X } from "lucide-react";
import { Button, type ButtonSize } from "./button";
import { useLenis } from "../lib/smoothScrollProvider.tsx";
import { Link } from "../lib/navigation.tsx";

export interface NavLinkItem {
    href: string;
    label: string;
    icon?: React.ReactNode;
}
export type NavDrawerSide = "left" | "right";
export type BezierEase = ReturnType<typeof cubicBezier>;

interface NavMenuProps {
    items: NavLinkItem[];
    activeHref?: string;
    ctaHref?: string;
    ctaLabel?: string;
    side?: NavDrawerSide;
    size?: ButtonSize;
    bezierEase?: BezierEase;
    exitEase?: BezierEase;
    openDuration?: number;
    closeDuration?: number;
    typeCharDelay?: number;
    typeStartProgress?: number;
    hasBackdrop?: boolean;
    backdropClassName?: string;
    drawerClassName?: string;
    disabled?: boolean;
    className?: string;
}

const BEZIER_OUT = cubicBezier(0.122, 0.923, 0.474, 1.001);
const SLIDE_DISTANCE = 420;

export const NavMenu: React.FC<NavMenuProps> = ({
                                                    items,
                                                    activeHref,
                                                    ctaHref = "/games",
                                                    ctaLabel = "Jeux",
                                                    side = "left",
                                                    size = "md",
                                                    bezierEase = BEZIER_OUT,
                                                    exitEase = BEZIER_OUT,
                                                    openDuration = 460,
                                                    closeDuration = 340,
                                                    typeCharDelay = 18,
                                                    typeStartProgress = 0.5,
                                                    hasBackdrop = true,
                                                    backdropClassName = "bg-background/60",
                                                    drawerClassName = "",
                                                    disabled = false,
                                                    className = "",
                                                }) => {
    const [mounted, setMounted] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [isRendered, setIsRendered] = useState(false);
    const [isDesktop, setIsDesktop] = useState(false);

    const { lenis } = useLenis();

    useEffect(() => {
        if (!lenis) return;
        if (isRendered) lenis.stop();
        else lenis.start();
        return () => {
            lenis.start();
        };
    }, [lenis, isRendered]);

    const triggerRef = useRef<HTMLDivElement | null>(null);
    const drawerRef = useRef<HTMLElement | null>(null);
    const backdropRef = useRef<HTMLDivElement | null>(null);
    const iconRefs = useRef<(HTMLSpanElement | null)[]>([]);
    const labelTextRefs = useRef<(HTMLSpanElement | null)[]>([]);
    const wipeRefs = useRef<(HTMLSpanElement | null)[]>([]);
    const groupRefs = useRef<(HTMLSpanElement | null)[]>([]);

    const itemWipeAnims = useRef<(JSAnimation | null)[]>([]);
    const itemShiftAnims = useRef<(JSAnimation | null)[]>([]);
    const itemState = useRef<{ scaleX: number; translateX: number }[]>([]);
    const drawerAnimRef = useRef<JSAnimation | null>(null);
    const iconAnimRef = useRef<JSAnimation | null>(null);
    const touchWipeAnimRef = useRef<JSAnimation | null>(null);
    const typeRafRef = useRef<number | null>(null);

    const currentXRef = useRef(0);
    const isClosingRef = useRef(false);
    const typeStartedRef = useRef(false);
    const runIdRef = useRef(0);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        const mq = window.matchMedia("(min-width: 1024px)");
        const sync = () => setIsDesktop(mq.matches);
        sync();
        mq.addEventListener("change", sync);
        return () => mq.removeEventListener("change", sync);
    }, []);

    const prefersReducedMotion = () =>
        typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stopTypewriter = () => {
        if (typeRafRef.current !== null) {
            cancelAnimationFrame(typeRafRef.current);
            typeRafRef.current = null;
        }
    };

    const cancelHoverAnims = (index?: number) => {
        if (typeof index === "number") {
            itemWipeAnims.current[index]?.cancel();
            itemShiftAnims.current[index]?.cancel();
            itemWipeAnims.current[index] = null;
            itemShiftAnims.current[index] = null;
            return;
        }
        itemWipeAnims.current.forEach((a) => a?.cancel());
        itemShiftAnims.current.forEach((a) => a?.cancel());
        itemWipeAnims.current = [];
        itemShiftAnims.current = [];
    };

    const cancelAllAnims = useCallback(() => {
        stopTypewriter();
        drawerAnimRef.current?.cancel();
        iconAnimRef.current?.cancel();
        touchWipeAnimRef.current?.cancel();
        drawerAnimRef.current = null;
        iconAnimRef.current = null;
        touchWipeAnimRef.current = null;
        cancelHoverAnims();
    }, []);

    const setLabelsInstant = useCallback(
        (full: boolean) => {
            for (let i = 0; i < items.length; i++) {
                const el = labelTextRefs.current[i];
                if (el) el.textContent = full ? items[i].label : "";
            }
        },
        [items]
    );

    const animateRowHover = (index: number, direction: "in" | "out") => {
        const wipeEl = wipeRefs.current[index];
        const groupEl = groupRefs.current[index];
        if (!wipeEl || !groupEl) return;
        cancelHoverAnims(index);

        const prev = itemState.current[index] ?? { scaleX: 0, translateX: 0 };
        const toScale = direction === "in" ? 1 : 0;
        const toShift = direction === "in" ? 6 : 0;
        const state = { scaleX: prev.scaleX, translateX: prev.translateX };

        if (prefersReducedMotion()) {
            state.scaleX = toScale;
            state.translateX = toShift;
            itemState.current[index] = state;
            wipeEl.style.transform = `scale3d(${toScale}, 1, 1)`;
            groupEl.style.transform = `translate3d(${toShift}px, 0, 0)`;
            return;
        }

        const ratio = direction === "in" ? Math.max(0.2, 1 - prev.scaleX) : Math.max(0.2, prev.scaleX);
        itemWipeAnims.current[index] = animate(state, {
            scaleX: [prev.scaleX, toScale],
            duration: Math.round((direction === "in" ? 240 : 180) * ratio),
            ease: direction === "in" ? bezierEase : exitEase,
            onUpdate: () => {
                itemState.current[index] = {
                    scaleX: state.scaleX,
                    translateX: itemState.current[index]?.translateX ?? state.translateX,
                };
                wipeEl.style.transform = `scale3d(${state.scaleX}, 1, 1)`;
            },
        });
        itemShiftAnims.current[index] = animate(groupEl, {
            translateX: [prev.translateX, toShift],
            duration: Math.round((direction === "in" ? 220 : 170) * ratio),
            ease: direction === "in" ? bezierEase : exitEase,
            onUpdate: () => {
                itemState.current[index] = {
                    scaleX: itemState.current[index]?.scaleX ?? state.scaleX,
                    translateX: toShift,
                };
            },
        });
    };

    const triggerTouchWipe = () => {
        if (disabled || prefersReducedMotion()) return;
        const wipeEl = triggerRef.current?.querySelector<HTMLElement>("[data-wipe], .wipe");
        if (!wipeEl) return;
        touchWipeAnimRef.current?.cancel();
        wipeEl.style.transformOrigin = "left center";
        const proxy = { s: 0 };
        touchWipeAnimRef.current = animate(proxy, {
            s: [0, 1, 0],
            duration: 360,
            ease: bezierEase,
            onUpdate: () => {
                wipeEl.style.transform = `scale3d(${proxy.s}, 1, 1)`;
            },
        });
    };

    const startProgressiveTypewriter = useCallback(
        (token: number) => {
            stopTypewriter();
            const charDelay = Math.max(1, typeCharDelay);
            const icons = iconRefs.current.filter((el): el is HTMLSpanElement => el !== null);
            if (icons.length > 0) {
                iconAnimRef.current = animate(icons, {
                    opacity: [0, 1],
                    scale: [0.85, 1],
                    duration: 180,
                    delay: stagger(28),
                    ease: bezierEase,
                });
            }

            const rowOffsets = items.map((_, idx) => idx * 45);
            const totalMs = items.reduce(
                (max, item, idx) => Math.max(max, rowOffsets[idx] + item.label.length * charDelay),
                0
            );
            const startedAt = performance.now();
            const lastLens = new Int32Array(items.length);

            const step = (now: number) => {
                if (runIdRef.current !== token || isClosingRef.current) return;
                const elapsed = now - startedAt;
                for (let i = 0; i < items.length; i++) {
                    const el = labelTextRefs.current[i];
                    if (!el) continue;
                    const chars = Math.max(
                        0,
                        Math.min(items[i].label.length, Math.floor((elapsed - rowOffsets[i]) / charDelay))
                    );
                    if (chars !== lastLens[i]) {
                        lastLens[i] = chars;
                        el.textContent = items[i].label.slice(0, chars);
                    }
                }
                if (elapsed < totalMs) typeRafRef.current = requestAnimationFrame(step);
                else typeRafRef.current = null;
            };
            typeRafRef.current = requestAnimationFrame(step);
        },
        [items, typeCharDelay, bezierEase]
    );

    const applyDrawerFrame = (tx: number, startX: number, endX: number, isClosing: boolean) => {
        const drawer = drawerRef.current;
        const backdrop = backdropRef.current;
        currentXRef.current = tx;
        if (drawer) drawer.style.transform = `translate3d(${tx}px, 0, 0)`;
        if (backdrop) {
            const span = Math.abs(endX - startX) || 1;
            const progress = Math.min(1, Math.max(0, Math.abs(tx - startX) / span));
            backdrop.style.opacity = (isClosing ? 1 - progress : progress).toFixed(3);
        }
    };

    const startOpenMotion = useCallback(
        (token: number) => {
            const drawer = drawerRef.current;
            const backdrop = backdropRef.current;
            if (!drawer) return;

            const icons = iconRefs.current.filter((el): el is HTMLSpanElement => el !== null);
            const startX = side === "right" ? SLIDE_DISTANCE : -SLIDE_DISTANCE;

            if (prefersReducedMotion()) {
                if (backdrop) backdrop.style.opacity = "1";
                currentXRef.current = 0;
                drawer.style.transform = "translate3d(0, 0, 0)";
                icons.forEach((el) => {
                    el.style.opacity = "1";
                    el.style.transform = "scale3d(1, 1, 1)";
                });
                setLabelsInstant(true);
                return;
            }

            typeStartedRef.current = false;
            setLabelsInstant(false);
            icons.forEach((el) => {
                el.style.opacity = "0";
                el.style.transform = "scale3d(0.85, 0.85, 1)";
            });
            if (backdrop) backdrop.style.opacity = "0";
            currentXRef.current = startX;
            drawer.style.transform = `translate3d(${startX}px, 0, 0)`;

            const proxy = { tx: startX };
            drawerAnimRef.current = animate(proxy, {
                tx: [startX, 0],
                duration: openDuration,
                ease: bezierEase,
                onUpdate: () => {
                    if (runIdRef.current !== token || isClosingRef.current) return;
                    applyDrawerFrame(proxy.tx, startX, 0, false);
                    const progress = 1 - Math.min(1, Math.max(0, Math.abs(proxy.tx) / SLIDE_DISTANCE));
                    if (!typeStartedRef.current && progress >= typeStartProgress) {
                        typeStartedRef.current = true;
                        startProgressiveTypewriter(token);
                    }
                },
                onComplete: () => {
                    if (runIdRef.current !== token || isClosingRef.current) return;
                    applyDrawerFrame(0, startX, 0, false);
                    if (backdrop) backdrop.style.opacity = "1";
                    if (!typeStartedRef.current) {
                        typeStartedRef.current = true;
                        startProgressiveTypewriter(token);
                    }
                },
            });
        },
        [side, openDuration, bezierEase, typeStartProgress, setLabelsInstant, startProgressiveTypewriter]
    );

    const openDrawer = () => {
        if (disabled) return;
        cancelAllAnims();
        isClosingRef.current = false;
        typeStartedRef.current = false;
        const token = ++runIdRef.current;
        setIsOpen(true);
        setIsRendered(true);
        queueMicrotask(() => {
            if (runIdRef.current !== token) return;
            startOpenMotion(token);
        });
    };

    const closeDrawer = useCallback(() => {
        if (!isRendered || isClosingRef.current) return;
        isClosingRef.current = true;
        cancelAllAnims();
        const token = ++runIdRef.current;
        setIsOpen(false);

        const drawer = drawerRef.current;
        const backdrop = backdropRef.current;
        if (prefersReducedMotion() || !drawer) {
            setLabelsInstant(false);
            setIsRendered(false);
            isClosingRef.current = false;
            return;
        }

        const startX = currentXRef.current;
        const endX = side === "right" ? SLIDE_DISTANCE : -SLIDE_DISTANCE;
        const proxy = { tx: startX };

        drawerAnimRef.current = animate(proxy, {
            tx: [startX, endX],
            duration: closeDuration,
            ease: exitEase,
            onUpdate: () => {
                if (runIdRef.current !== token) return;
                applyDrawerFrame(proxy.tx, startX, endX, true);
            },
            onComplete: () => {
                if (runIdRef.current !== token) return;
                currentXRef.current = endX;
                if (backdrop) backdrop.style.opacity = "0";
                setLabelsInstant(false);
                setIsRendered(false);
                isClosingRef.current = false;
            },
        });
    }, [isRendered, cancelAllAnims, side, closeDuration, exitEase, setLabelsInstant]);

    const handleTriggerClick = () => {
        if (isOpen) closeDrawer();
        else openDrawer();
    };

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") closeDrawer();
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [isOpen, closeDrawer]);

    useEffect(
        () => () => {
            runIdRef.current += 1;
            cancelAllAnims();
        },
        [cancelAllAnims]
    );

    const sideEdgeClass = side === "right" ? "right-3 sm:right-4" : "left-3 sm:left-4";

    const overlay = isRendered ? (
        <div className="fixed inset-0 z-999 contain-[layout_style_paint]">
            {hasBackdrop && (
                <div
                    ref={backdropRef}
                    aria-hidden="true"
                    onClick={closeDrawer}
                    style={{ opacity: 0 }}
                    className={`fixed inset-0 will-change-[opacity] backface-hidden ${backdropClassName}`}
                />
            )}
            <aside
                ref={drawerRef}
                role="dialog"
                aria-modal="true"
                aria-label="Navigation menu"
                data-lenis-prevent
                className={`fixed top-3 bottom-3 sm:top-4 sm:bottom-4 ${sideEdgeClass} z-10 w-[min(19.5rem,calc(100vw-1.5rem))] flex flex-col border border-foreground/15 bg-zinc-950 shadow-[0_20px_50px_rgba(0,0,0,0.7)] will-change-transform backface-hidden contain-[layout_style_paint] ${drawerClassName}`}
            >
                <div className="flex items-center justify-between border-b border-foreground/10 px-4 py-3 shrink-0">
                    <div className="flex items-center gap-2 text-md text-foreground/80">
                        <Compass size={16} />
                        <span>Navigation</span>
                    </div>
                    <button
                        type="button"
                        onClick={closeDrawer}
                        aria-label="Close navigation sidebar"
                        className="inline-flex h-8 w-8 items-center justify-center text-foreground/70 hover:bg-foreground/10 hover:text-foreground cursor-pointer transition-colors duration-150"
                    >
                        <X size={16} />
                    </button>
                </div>
                <nav aria-label="Mobile navigation" className="flex flex-col gap-y-1 overflow-y-auto overscroll-contain flex-1 p-2">
                    {items.map((item, idx) => {
                        const isActive = activeHref === item.href;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={closeDrawer}
                                onMouseEnter={() => animateRowHover(idx, "in")}
                                onMouseLeave={() => animateRowHover(idx, "out")}
                                onFocus={() => animateRowHover(idx, "in")}
                                onBlur={() => animateRowHover(idx, "out")}
                                className={`group relative overflow-hidden isolate flex w-full shrink-0 items-center justify-between px-3.5 py-2.5 text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground/40 ${
                                    isActive ? "bg-foreground/10" : ""
                                }`}
                            >
                                <span
                                    ref={(el) => {
                                        wipeRefs.current[idx] = el;
                                    }}
                                    aria-hidden="true"
                                    style={{ transform: "scale3d(0, 1, 1)", transformOrigin: "left center" }}
                                    className="pointer-events-none absolute inset-0 z-0 bg-foreground/15 will-change-transform backface-hidden"
                                />
                                <span
                                    ref={(el) => {
                                        groupRefs.current[idx] = el;
                                    }}
                                    className="relative z-10 flex items-center gap-x-2.5 will-change-transform backface-hidden"
                                >
                                    <span
                                        ref={(el) => {
                                            iconRefs.current[idx] = el;
                                        }}
                                        className="inline-flex shrink-0 opacity-0 will-change-[transform,opacity] backface-hidden"
                                    >
                                        {item.icon ?? <ChevronRight size={15} className="text-foreground/60" />}
                                    </span>
                                    <span
                                        ref={(el) => {
                                            labelTextRefs.current[idx] = el;
                                        }}
                                        className="min-h-[1.25em] leading-snug text-left whitespace-nowrap"
                                    />
                                </span>
                            </Link>
                        );
                    })}
                </nav>
                <div className="border-t border-foreground/10 p-3 shrink-0">
                    <Button
                        asLink
                        href={ctaHref}
                        variant="outline"
                        size="md"
                        hasAnimation
                        wipeClassName="bg-foreground"
                        activeTextClassName="text-background group"
                        className="w-full justify-between group"
                        onClick={closeDrawer}
                        rightIcon={<ArrowRight size={16} className="group-hover:translate-x-1 transition-transform duration-200" />}
                    >
                        {ctaLabel}
                    </Button>
                </div>
            </aside>
        </div>
    ) : null;

    return (
        <div
            ref={triggerRef}
            className={`relative inline-block ${className}`}
            onPointerDown={(e) => {
                if (e.pointerType === "touch") triggerTouchWipe();
            }}
        >
            <Button
                variant="ghost"
                size={size}
                asIcon={!isDesktop}
                leftIcon={<Menu size={18} />}
                hasAnimation={false}
                disabled={disabled}
                aria-expanded={isOpen}
                aria-haspopup="dialog"
                aria-label="Open navigation menu"
                onClick={handleTriggerClick}
                className="touch-manipulation"
            >
                {isDesktop ? "Menu" : undefined}
            </Button>
            {mounted && overlay ? createPortal(overlay, document.body) : null}
        </div>
    );
};