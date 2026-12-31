import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { animate, cubicBezier, type JSAnimation } from "animejs";
import { Check, ChevronDown, Globe, X } from "lucide-react";
import { Button, type ButtonSize } from "./button.tsx";
import { useLenis } from "../lib/smoothScrollProvider.tsx";


export interface LanguageOption { code: string; label: string; flag: React.ReactNode; }
export type SidebarSide = "left" | "right";
export type BezierEase = ReturnType<typeof cubicBezier>;

interface LanguageMenuProps {
    languages: LanguageOption[];
    value: string;
    onChange: (code: string) => void;
    side?: SidebarSide;
    size?: ButtonSize;
    bezierEase?: BezierEase;
    exitEase?: BezierEase;
    openDuration?: number;
    closeDuration?: number;
    typeCharDelay?: number;
    typeStartProgress?: number;
    hasBackdrop?: boolean;
    backdropClassName?: string;
    sidebarClassName?: string;
    disabled?: boolean;
    className?: string;
}

const BEZIER_OUT = cubicBezier(0.122, 0.923, 0.474, 1.001);
const DEFAULT_OPEN_DURATION = 460;
const DEFAULT_CLOSE_DURATION = 340;
const SLIDE_DISTANCE = 420;

export const LanguageMenu: React.FC<LanguageMenuProps> = ({ languages, value, onChange, side = "right", size = "md", bezierEase = BEZIER_OUT, exitEase = BEZIER_OUT, openDuration = DEFAULT_OPEN_DURATION, closeDuration = DEFAULT_CLOSE_DURATION, typeCharDelay = 18, typeStartProgress = 0.5, hasBackdrop = true, backdropClassName = "bg-background/60", sidebarClassName = "", disabled = false, className = "" }) => {
    const [mounted, setMounted] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [isRendered, setIsRendered] = useState(false);

    const triggerRef = useRef<HTMLDivElement | null>(null);
    const sidebarRef = useRef<HTMLElement | null>(null);
    const backdropRef = useRef<HTMLDivElement | null>(null);
    const flagRefs = useRef<(HTMLSpanElement | null)[]>([]);
    const labelTextRefs = useRef<(HTMLSpanElement | null)[]>([]);
    const wipeRefs = useRef<(HTMLSpanElement | null)[]>([]);
    const labelGroupRefs = useRef<(HTMLSpanElement | null)[]>([]);

    const itemWipeAnims = useRef<(JSAnimation | null)[]>([]);
    const itemShiftAnims = useRef<(JSAnimation | null)[]>([]);
    const itemWipeState = useRef<{ scaleX: number; translateX: number }[]>([]);
    const sidebarAnimRef = useRef<JSAnimation | null>(null);
    const flagAnimRef = useRef<JSAnimation | null>(null);
    const touchWipeAnimRef = useRef<JSAnimation | null>(null);
    const typeRafRef = useRef<number | null>(null);

    const currentXRef = useRef(0);
    const isClosingRef = useRef(false);
    const typeStartedRef = useRef(false);
    const runIdRef = useRef(0);

    const currentLang = languages.find((l) => l.code === value) ?? languages[0];
    const { lenis } = useLenis();

    useEffect(() => {
        if (!lenis) return;
        if (isRendered) lenis.stop();
        else lenis.start();
        return () => {
            lenis.start();
        };
    }, [lenis, isRendered]);

    // eslint-disable-next-line react-hooks/set-state-in-effect
    useEffect(() => { setMounted(true); }, []);

    const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const stopTypewriter = () => { if (typeRafRef.current !== null) { cancelAnimationFrame(typeRafRef.current); typeRafRef.current = null; } };

    const cancelHoverAnims = (index?: number) => {
        if (typeof index === "number") { itemWipeAnims.current[index]?.cancel(); itemShiftAnims.current[index]?.cancel(); itemWipeAnims.current[index] = null; itemShiftAnims.current[index] = null; return; }
        itemWipeAnims.current.forEach((a) => a?.cancel());
        itemShiftAnims.current.forEach((a) => a?.cancel());
        itemWipeAnims.current = [];
        itemShiftAnims.current = [];
    };

    const cancelAllAnims = useCallback(() => {
        stopTypewriter();
        sidebarAnimRef.current?.cancel();
        flagAnimRef.current?.cancel();
        touchWipeAnimRef.current?.cancel();
        sidebarAnimRef.current = null;
        flagAnimRef.current = null;
        touchWipeAnimRef.current = null;
        cancelHoverAnims();
    }, []);

    const setLabelsInstant = useCallback((full: boolean) => {
        for (let i = 0; i < languages.length; i++) { const el = labelTextRefs.current[i]; if (el) el.textContent = full ? languages[i].label : ""; }
    }, [languages]);

    const animateRowHover = (index: number, direction: "in" | "out") => {
        const wipeEl = wipeRefs.current[index];
        const groupEl = labelGroupRefs.current[index];
        if (!wipeEl || !groupEl) return;

        cancelHoverAnims(index);

        const prev = itemWipeState.current[index] ?? { scaleX: 0, translateX: 0 };
        const toScale = direction === "in" ? 1 : 0;
        const toShift = direction === "in" ? 6 : 0;
        const state = { scaleX: prev.scaleX, translateX: prev.translateX };

        if (prefersReducedMotion()) { state.scaleX = toScale; state.translateX = toShift; itemWipeState.current[index] = state; wipeEl.style.transform = `scale3d(${toScale}, 1, 1)`; groupEl.style.transform = `translate3d(${toShift}px, 0, 0)`; return; }

        const ratio = direction === "in" ? Math.max(0.2, 1 - prev.scaleX) : Math.max(0.2, prev.scaleX);
        itemWipeAnims.current[index] = animate(state, { scaleX: [prev.scaleX, toScale], duration: Math.round((direction === "in" ? 240 : 180) * ratio), ease: direction === "in" ? bezierEase : exitEase, onUpdate: () => { itemWipeState.current[index] = { scaleX: state.scaleX, translateX: itemWipeState.current[index]?.translateX ?? state.translateX }; wipeEl.style.transform = `scale3d(${state.scaleX}, 1, 1)`; } });
        itemShiftAnims.current[index] = animate(groupEl, { translateX: [prev.translateX, toShift], duration: Math.round((direction === "in" ? 220 : 170) * ratio), ease: direction === "in" ? bezierEase : exitEase, onUpdate: () => { itemWipeState.current[index] = { scaleX: itemWipeState.current[index]?.scaleX ?? state.scaleX, translateX: toShift }; } });
    };

    const triggerTouchWipe = () => {
        if (disabled || prefersReducedMotion()) return;
        const wipeEl = triggerRef.current?.querySelector<HTMLElement>("[data-wipe], .wipe");
        if (!wipeEl) return;
        touchWipeAnimRef.current?.cancel();
        wipeEl.style.transformOrigin = "left center";
        const proxy = { s: 0 };
        touchWipeAnimRef.current = animate(proxy, { s: [0, 1, 0], duration: 360, ease: bezierEase, onUpdate: () => { wipeEl.style.transform = `scale3d(${proxy.s}, 1, 1)`; } });
    };

    const startProgressiveTypewriter = useCallback((token: number, options?: { charDelay?: number; rowStagger?: number; flagDuration?: number; flagStagger?: number; flagScaleFrom?: number; ease?: BezierEase; }) => {
        stopTypewriter();

        const charDelay = Math.max(1, options?.charDelay ?? typeCharDelay);
        const rowStagger = options?.rowStagger ?? 45;
        const flagDuration = options?.flagDuration ?? 180;
        const flagStagger = options?.flagStagger ?? 28;
        const flagScaleFrom = options?.flagScaleFrom ?? 0.85;
        const curve = options?.ease ?? bezierEase;

        const flags = flagRefs.current.filter((el): el is HTMLSpanElement => el !== null);
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        if (flags.length > 0) { // @ts-expect-error
            flagAnimRef.current = animate(flags, { opacity: [0, 1], scale: [flagScaleFrom, 1], duration: flagDuration, delay: (_el, i) => i * flagStagger, ease: curve });
        }

        const rowOffsets = languages.map((_, idx) => idx * rowStagger);
        const totalMs = languages.reduce((max, lang, idx) => Math.max(max, rowOffsets[idx] + lang.label.length * charDelay), 0);
        const startedAt = performance.now();
        const lastLens = new Int32Array(languages.length);

        const step = (now: number) => {
            if (runIdRef.current !== token || isClosingRef.current) return;
            const elapsed = now - startedAt;

            for (let i = 0; i < languages.length; i++) {
                const lang = languages[i];
                const el = labelTextRefs.current[i];
                if (!el) continue;
                const chars = Math.max(0, Math.min(lang.label.length, Math.floor((elapsed - rowOffsets[i]) / charDelay)));
                if (chars !== lastLens[i]) { lastLens[i] = chars; el.textContent = lang.label.slice(0, chars); }
            }

            if (elapsed < totalMs) typeRafRef.current = requestAnimationFrame(step);
            else typeRafRef.current = null;
        };

        typeRafRef.current = requestAnimationFrame(step);
    }, [languages, typeCharDelay, bezierEase]);

    const applySidebarFrame = (tx: number, startX: number, endX: number, isClosing: boolean) => {
        const sidebar = sidebarRef.current;
        const backdrop = backdropRef.current;
        currentXRef.current = tx;
        if (sidebar) sidebar.style.transform = `translate3d(${tx}px, 0, 0)`;
        if (backdrop) { const span = Math.abs(endX - startX) || 1; const progress = Math.min(1, Math.max(0, Math.abs(tx - startX) / span)); backdrop.style.opacity = (isClosing ? 1 - progress : progress).toFixed(3); }
    };

    const startOpenMotion = useCallback((token: number) => {
        const sidebar = sidebarRef.current;
        const backdrop = backdropRef.current;
        if (!sidebar) return;

        const flags = flagRefs.current.filter((el): el is HTMLSpanElement => el !== null);
        const startX = side === "right" ? SLIDE_DISTANCE : -SLIDE_DISTANCE;

        if (prefersReducedMotion()) {
            if (backdrop) backdrop.style.opacity = "1";
            currentXRef.current = 0;
            sidebar.style.transform = "translate3d(0, 0, 0)";
            flags.forEach((el) => { el.style.opacity = "1"; el.style.transform = "scale3d(1, 1, 1)"; });
            setLabelsInstant(true);
            return;
        }

        typeStartedRef.current = false;
        setLabelsInstant(false);
        flags.forEach((el) => { el.style.opacity = "0"; el.style.transform = "scale3d(0.85, 0.85, 1)"; });
        if (backdrop) backdrop.style.opacity = "0";
        currentXRef.current = startX;
        sidebar.style.transform = `translate3d(${startX}px, 0, 0)`;

        const proxy = { tx: startX };
        sidebarAnimRef.current = animate(proxy, {
            tx: [startX, 0],
            duration: openDuration,
            ease: bezierEase,
            onUpdate: () => {
                if (runIdRef.current !== token || isClosingRef.current) return;
                applySidebarFrame(proxy.tx, startX, 0, false);
                const progress = 1 - Math.min(1, Math.max(0, Math.abs(proxy.tx) / SLIDE_DISTANCE));
                if (!typeStartedRef.current && progress >= typeStartProgress) { typeStartedRef.current = true; startProgressiveTypewriter(token); }
            },
            onComplete: () => {
                if (runIdRef.current !== token || isClosingRef.current) return;
                applySidebarFrame(0, startX, 0, false);
                if (backdrop) backdrop.style.opacity = "1";
                if (!typeStartedRef.current) { typeStartedRef.current = true; startProgressiveTypewriter(token); }
            },
        });
    }, [side, openDuration, bezierEase, typeStartProgress, setLabelsInstant, startProgressiveTypewriter]);

    const openSidebar = () => {
        if (disabled) return;
        cancelAllAnims();
        isClosingRef.current = false;
        typeStartedRef.current = false;
        const token = ++runIdRef.current;
        setIsOpen(true);
        setIsRendered(true);

        queueMicrotask(() => { if (runIdRef.current !== token) return; startOpenMotion(token); });
    };

    const closeSidebar = useCallback(() => {
        if (!isRendered || isClosingRef.current) return;
        isClosingRef.current = true;
        cancelAllAnims();
        const token = ++runIdRef.current;

        setIsOpen(false);

        const sidebar = sidebarRef.current;
        const backdrop = backdropRef.current;
        if (prefersReducedMotion() || !sidebar) { setLabelsInstant(false); setIsRendered(false); isClosingRef.current = false; return; }

        const startX = currentXRef.current;
        const endX = side === "right" ? SLIDE_DISTANCE : -SLIDE_DISTANCE;
        const proxy = { tx: startX };

        sidebarAnimRef.current = animate(proxy, {
            tx: [startX, endX],
            duration: closeDuration,
            ease: exitEase,
            onUpdate: () => { if (runIdRef.current !== token) return; applySidebarFrame(proxy.tx, startX, endX, true); },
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

    const handleTriggerClick = () => { if (isOpen) closeSidebar(); else openSidebar(); };

    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => { if (e.key === "Escape") closeSidebar(); };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, closeSidebar]);

    useEffect(() => () => { runIdRef.current += 1; cancelAllAnims(); }, [cancelAllAnims]);

    const sideEdgeClass = side === "right" ? "right-3 sm:right-4" : "left-3 sm:left-4";

    const overlay = isRendered ? (
        <div className="fixed inset-0 z-999 contain-[layout_style_paint]">
            {hasBackdrop && <div ref={backdropRef} aria-hidden="true" onClick={closeSidebar} style={{ opacity: 0 }} className={`fixed inset-0 will-change-[opacity] backface-hidden ${backdropClassName}`} />}
            <aside ref={sidebarRef} role="dialog" aria-modal="true" aria-label="Language selector" data-lenis-prevent className={`fixed top-3 bottom-3 sm:top-4 sm:bottom-4 ${sideEdgeClass} z-10 w-[min(19.5rem,calc(100vw-1.5rem))] flex flex-col border border-foreground/15 bg-zinc-950 shadow-[0_20px_50px_rgba(0,0,0,0.7)] will-change-transform backface-hidden contain-[layout_style_paint] ${sidebarClassName}`}>
                <div className="flex items-center justify-between border-b border-foreground/10 px-4 py-3 shrink-0">
                    <div className="flex items-center gap-2 text-md text-foreground/80"><Globe size={16} /><span>Language</span></div>
                    <button type="button" onClick={closeSidebar} aria-label="Close language sidebar" className="inline-flex h-8 w-8 items-center justify-center text-foreground/70 hover:bg-foreground/10 hover:text-foreground cursor-pointer transition-colors duration-150"><X size={16} /></button>
                </div>
                <div className="flex flex-col gap-y-1 overflow-y-auto overscroll-contain flex-1 p-2">
                    {languages.map((lang, idx) => {
                        const isSelected = lang.code === value;
                        return (
                            <button key={lang.code} type="button" role="menuitemradio" aria-checked={isSelected} onMouseEnter={() => animateRowHover(idx, "in")} onMouseLeave={() => animateRowHover(idx, "out")} onFocus={() => animateRowHover(idx, "in")} onBlur={() => animateRowHover(idx, "out")} onClick={() => { onChange(lang.code); closeSidebar(); }} className={`group relative overflow-hidden isolate flex w-full shrink-0 items-center justify-between px-3.5 py-2.5 text-sm font-medium text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground/40 ${isSelected ? "bg-foreground/10" : ""}`}>
                                <span ref={(el) => { wipeRefs.current[idx] = el; }} aria-hidden="true" style={{ transform: "scale3d(0, 1, 1)", transformOrigin: "left center" }} className="pointer-events-none absolute inset-0 z-0 bg-foreground/15 will-change-transform backface-hidden" />
                                <span ref={(el) => { labelGroupRefs.current[idx] = el; }} className="relative z-10 flex items-center gap-x-2.5 will-change-transform backface-hidden">
                  <span ref={(el) => { flagRefs.current[idx] = el; }} className="inline-flex shrink-0 opacity-0 will-change-[transform,opacity] backface-hidden">{lang.flag}</span>
                  <span ref={(el) => { labelTextRefs.current[idx] = el; }} className="min-h-[1.25em] leading-snug text-left whitespace-nowrap" />
                </span>
                                <span className="relative z-10 inline-flex w-4 shrink-0 items-center justify-end text-foreground/90">{isSelected && <Check size={15} strokeWidth={2.5} />}</span>
                            </button>
                        );
                    })}
                </div>
            </aside>
        </div>
    ) : null;

    return (
        <div ref={triggerRef} className={`relative inline-block ${className}`} onPointerDown={(e) => { if (e.pointerType === "touch") triggerTouchWipe(); }}>
            <span className="inline-flex lg:hidden"><Button variant="ghost" size={size} asIcon disabled={disabled} aria-expanded={isOpen} aria-haspopup="menu" aria-label={currentLang?.label ?? "Language"} onClick={handleTriggerClick} className="touch-manipulation" leftIcon={<Globe size={18} />} /></span>
            <span className="hidden lg:inline-flex"><Button variant="ghost" size={size} leftIcon={<Globe size={18} />} hasAnimation wipeClassName="bg-foreground/15" activeTextClassName="text-background" blendMode="difference" disabled={disabled} aria-expanded={isOpen} aria-haspopup="menu" aria-label={currentLang?.label ?? "Language"} onClick={handleTriggerClick} className="touch-manipulation" rightIcon={<ChevronDown size={18} className={`transition-transform duration-200 ${isOpen ? "rotate-180" : "rotate-0"}`} />}>{currentLang?.code.toUpperCase() ?? "FR"}</Button></span>
            {mounted && overlay ? createPortal(overlay, document.body) : null}
        </div>
    );
};