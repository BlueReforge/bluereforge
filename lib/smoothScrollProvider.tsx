"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import Lenis from "lenis";

interface SmoothScrollContextValue {
    lenis: Lenis | null;
    scrollTo: (
        target: string | number | HTMLElement,
        options?: { offset?: number; immediate?: boolean; duration?: number }
    ) => void;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue>({
    lenis: null,
    scrollTo: () => {},
});

export const useLenis = () => useContext(SmoothScrollContext);

export interface SmoothScrollProviderProps {
    children: React.ReactNode;
    /** Match your studio's deceleration curve */
    duration?: number;
    wheelMultiplier?: number;
    touchMultiplier?: number;
}

export const SmoothScrollProvider: React.FC<SmoothScrollProviderProps> = ({
                                                                              children,
                                                                              duration = 1.15,
                                                                              wheelMultiplier = 1,
                                                                              touchMultiplier = 1.2,
                                                                          }) => {
    const [lenisInstance, setLenisInstance] = useState<Lenis | null>(null);
    const rafIdRef = useRef<number | null>(null);

    useEffect(() => {
        if (typeof window === "undefined") return;

        const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (prefersReduced) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setLenisInstance(null);
            return;
        }

        const lenis = new Lenis({
            duration,
            easing: (t) => 1 - Math.pow(1 - t, 4), // Quartic out matching studio deceleration
            orientation: "vertical",
            gestureOrientation: "vertical",
            smoothWheel: true,
            wheelMultiplier,
            touchMultiplier,
            autoRaf: false,
        });

        setLenisInstance(lenis);

        const raf = (time: number) => {
            lenis.raf(time);
            rafIdRef.current = window.requestAnimationFrame(raf);
        };

        rafIdRef.current = window.requestAnimationFrame(raf);

        return () => {
            if (rafIdRef.current !== null) {
                window.cancelAnimationFrame(rafIdRef.current);
                rafIdRef.current = null;
            }
            lenis.destroy();
            setLenisInstance(null);
        };
    }, [duration, wheelMultiplier, touchMultiplier]);

    const scrollTo: SmoothScrollContextValue["scrollTo"] = (target, options) => {
        if (!lenisInstance) {
            if (typeof target === "number") {
                window.scrollTo({ top: target, behavior: "auto" });
            } else if (typeof target === "string") {
                document.querySelector(target)?.scrollIntoView();
            } else if (target instanceof HTMLElement) {
                target.scrollIntoView();
            }
            return;
        }

        lenisInstance.scrollTo(target, {
            offset: options?.offset ?? -80, // Accounts for fixed Navbar height
            immediate: options?.immediate ?? false,
            duration: options?.duration,
        });
    };

    return (
        <SmoothScrollContext.Provider value={{ lenis: lenisInstance, scrollTo }}>
            {children}
        </SmoothScrollContext.Provider>
    );
};