import React, { useEffect, useRef, useState } from "react";
import { useLenis } from "../lib/smoothScrollProvider";

interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    alpha: number;
    decay: number;
    color: string;
    size: number;
    gravity: number;
}

interface Rocket {
    x: number;
    y: number;
    targetY: number;
    vy: number;
    color: string;
}

interface NewYearOverlayProps {
    onIntroStateChange?: (isLocked: boolean) => void;
}

const PALETTE = [
    "#FDE047", // Gold
    "#F59E0B", // Amber
    "#38BDF8", // Cyan / BlueReforge accent
    "#F472B6", // Rose
    "#A78BFA", // Violet
    "#FFFFFF", // Starlight white
];

const BLOCKED_KEYS = new Set([
    " ",
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "PageUp",
    "PageDown",
    "Home",
    "End",
    "Tab",
]);

function getTargetTimestamp(): number {
    // Automatically uses the visitor's local timezone for Jan 1, 2027 00:00:00
    return new Date(2027, 0, 1, 0, 0, 0, 0).getTime();
}

export const NewYearOverlay: React.FC<NewYearOverlayProps> = ({ onIntroStateChange }) => {
    const { lenis } = useLenis();

    const [now, setNow] = useState<number>(() => Date.now());
    const target = useRef<number>(getTargetTimestamp()).current;

    const isMidnightReached = now >= target;
    const [overlayRemoved, setOverlayRemoved] = useState<boolean>(() => Date.now() >= target);

    // Intro stays locked until midnight hits
    const isIntroLocked = !isMidnightReached;

    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const particlesRef = useRef<Particle[]>([]);
    const rocketsRef = useRef<Rocket[]>([]);
    const isCelebrationRef = useRef<boolean>(isMidnightReached);

    useEffect(() => {
        isCelebrationRef.current = isMidnightReached;
    }, [isMidnightReached]);

    // Notify parent (e.g., to toggle `inert` on main content)
    useEffect(() => {
        onIntroStateChange?.(isIntroLocked);
    }, [isIntroLocked, onIntroStateChange]);

    // Hard-lock scroll (Lenis + native overflow + wheel/touch/keyboard) during intro
    useEffect(() => {
        if (!isIntroLocked) {
            document.documentElement.style.overflow = "";
            document.body.style.overflow = "";
            lenis?.start();
            return;
        }

        window.scrollTo(0, 0);
        document.documentElement.style.overflow = "hidden";
        document.body.style.overflow = "hidden";
        lenis?.stop();

        const preventScroll = (e: Event) => {
            e.preventDefault();
        };

        const preventScrollKeys = (e: KeyboardEvent) => {
            if (BLOCKED_KEYS.has(e.key)) {
                e.preventDefault();
            }
        };

        window.addEventListener("wheel", preventScroll, { passive: false });
        window.addEventListener("touchmove", preventScroll, { passive: false });
        window.addEventListener("keydown", preventScrollKeys, { capture: true });

        return () => {
            document.documentElement.style.overflow = "";
            document.body.style.overflow = "";
            window.removeEventListener("wheel", preventScroll);
            window.removeEventListener("touchmove", preventScroll);
            window.removeEventListener("keydown", preventScrollKeys, { capture: true });
            lenis?.start();
        };
    }, [isIntroLocked, lenis]);

    // Countdown tick
    useEffect(() => {
        if (isMidnightReached) return;
        const interval = window.setInterval(() => {
            const current = Date.now();
            setNow(current);
            if (current >= target) {
                window.clearInterval(interval);
            }
        }, 200);
        return () => window.clearInterval(interval);
    }, [isMidnightReached, target]);

    // Trigger grand finale, reset scroll to top, and fade out intro at 00:00
    useEffect(() => {
        if (!isMidnightReached) return;

        window.scrollTo(0, 0);
        lenis?.scrollTo(0, { immediate: true, force: true });

        const w = window.innerWidth;
        const h = window.innerHeight;
        for (let i = 0; i < 6; i++) {
            rocketsRef.current.push({
                x: w * (0.15 + i * 0.14),
                y: h,
                targetY: h * (0.18 + Math.random() * 0.25),
                vy: -(9 + Math.random() * 4),
                color: PALETTE[i % PALETTE.length],
            });
        }

        const fadeTimer = window.setTimeout(() => {
            setOverlayRemoved(true);
        }, 1100);

        return () => window.clearTimeout(fadeTimer);
    }, [isMidnightReached, lenis]);

    // Fixed full-viewport canvas for fireworks + cursor particles
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        let animId = 0;

        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = window.innerWidth * dpr;
            canvas.height = window.innerHeight * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        resize();
        window.addEventListener("resize", resize);

        const explode = (x: number, y: number, color: string, count = 65) => {
            for (let i = 0; i < count; i++) {
                const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
                const speed = 1.5 + Math.random() * 5.2;
                particlesRef.current.push({
                    x,
                    y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    alpha: 1,
                    decay: 0.012 + Math.random() * 0.015,
                    color: Math.random() > 0.25 ? color : "#FFFFFF",
                    size: 1.5 + Math.random() * 2,
                    gravity: 0.055,
                });
            }
        };

        const spawnRocket = () => {
            const w = window.innerWidth;
            const h = window.innerHeight;
            rocketsRef.current.push({
                x: w * (0.1 + Math.random() * 0.8),
                y: h + 10,
                targetY: h * (0.12 + Math.random() * 0.35),
                vy: -(8 + Math.random() * 4.5),
                color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
            });
        };

        const onPointerMove = (e: PointerEvent) => {
            for (let i = 0; i < 3; i++) {
                const angle = Math.random() * Math.PI * 2;
                const speed = 0.4 + Math.random() * 1.6;
                particlesRef.current.push({
                    x: e.clientX,
                    y: e.clientY,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - 0.4,
                    alpha: 0.95,
                    decay: 0.025 + Math.random() * 0.02,
                    color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
                    size: 1.2 + Math.random() * 1.8,
                    gravity: 0.02,
                });
            }
        };
        window.addEventListener("pointermove", onPointerMove, { passive: true });

        let lastLaunch = 0;

        const render = (time: number) => {
            const w = window.innerWidth;
            const h = window.innerHeight;

            ctx.clearRect(0, 0, w, h);

            const interval = isCelebrationRef.current ? 650 : 1800;
            if (time - lastLaunch > interval) {
                spawnRocket();
                if (isCelebrationRef.current && Math.random() > 0.5) spawnRocket();
                lastLaunch = time;
            }

            for (let i = rocketsRef.current.length - 1; i >= 0; i--) {
                const r = rocketsRef.current[i];
                r.y += r.vy;
                r.vy *= 0.985;

                ctx.beginPath();
                ctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2);
                ctx.fillStyle = r.color;
                ctx.fill();

                if (r.y <= r.targetY || r.vy >= -1.2) {
                    explode(r.x, r.y, r.color, isCelebrationRef.current ? 75 : 45);
                    rocketsRef.current.splice(i, 1);
                }
            }

            ctx.globalCompositeOperation = "lighter";
            for (let i = particlesRef.current.length - 1; i >= 0; i--) {
                const p = particlesRef.current[i];
                p.vx *= 0.97;
                p.vy = p.vy * 0.97 + p.gravity;
                p.x += p.vx;
                p.y += p.vy;
                p.alpha -= p.decay;

                if (p.alpha <= 0) {
                    particlesRef.current.splice(i, 1);
                    continue;
                }

                ctx.globalAlpha = p.alpha;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fillStyle = p.color;
                ctx.fill();
            }
            ctx.globalAlpha = 1;
            ctx.globalCompositeOperation = "source-over";

            animId = requestAnimationFrame(render);
        };

        animId = requestAnimationFrame(render);

        return () => {
            cancelAnimationFrame(animId);
            window.removeEventListener("resize", resize);
            window.removeEventListener("pointermove", onPointerMove);
        };
    }, []);

    const diff = Math.max(0, target - now);
    const hours = String(Math.floor(diff / 3_600_000)).padStart(2, "0");
    const minutes = String(Math.floor((diff % 3_600_000) / 60_000)).padStart(2, "0");
    const seconds = String(Math.floor((diff % 60_000) / 1000)).padStart(2, "0");

    return (
        <>
            {/* Fixed canvas stays active during scroll after 00:00 */}
            <canvas
                ref={canvasRef}
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 z-[10001] h-full w-full"
            />

            {/* Full-screen intro blocker until 00:00 local time */}
            {!overlayRemoved && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="New Year 2027 Countdown"
                    data-lenis-prevent
                    className={`fixed inset-0 z-[10000] flex touch-none select-none flex-col items-center justify-center overflow-hidden bg-zinc-950 px-6 text-center transition-opacity duration-1000 ${
                        isMidnightReached ? "pointer-events-none opacity-0" : "pointer-events-auto opacity-100"
                    }`}
                >
                    {/* Decorative glows & 2027 watermark */}
                    <div className="pointer-events-none absolute inset-0 overflow-hidden">
                        <div className="absolute -top-24 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-amber-400/15 blur-3xl" />
                        <div className="absolute bottom-10 right-10 h-72 w-72 rounded-full bg-sky-500/15 blur-3xl" />
                        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[22vw] font-black tracking-tighter text-white/[0.03]">
              2027
            </span>
                    </div>

                    <div className="relative z-10 flex max-w-xl flex-col items-center">
            <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-amber-400/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.25em] text-amber-200">
              ✦ Bonne Année depuis BlueReforge ✦
            </span>

                        <h1 className="bg-gradient-to-b from-white via-amber-100 to-amber-400 bg-clip-text text-6xl font-black tracking-tight text-transparent sm:text-8xl">
                            2027
                        </h1>

                        <p className="mt-3 text-sm text-zinc-300 sm:text-base">
                            Célébrez ce magnifique jour avec l'ouverture du site officiel
                        </p>

                        <div className="mt-8 grid grid-cols-3 gap-3 sm:gap-5">
                            {[
                                { label: "Heures", value: hours },
                                { label: "Minutes", value: minutes },
                                { label: "Secondes", value: seconds },
                            ].map((unit) => (
                                <div
                                    key={unit.label}
                                    className="flex min-w-[5.5rem] flex-col items-center rounded-2xl border border-amber-300/20 bg-white/[0.04] px-4 py-4 shadow-[0_0_30px_rgba(251,191,36,0.08)] sm:min-w-[7rem] sm:px-6 sm:py-5"
                                >
                  <span className="font-mono text-3xl font-bold tabular-nums text-white sm:text-5xl">
                    {unit.value}
                  </span>
                                    <span className="mt-1 text-[11px] uppercase tracking-widest text-amber-200/70">
                    {unit.label}
                  </span>
                                </div>
                            ))}
                        </div>

                        <div className="mt-8 flex items-center gap-3 text-xs uppercase tracking-widest text-zinc-400">
                            <span className="h-px w-10 bg-gradient-to-r from-transparent to-amber-400/50" />
                            <span>Faites défiler votre souris pour plus de surprises</span>
                            <span className="h-px w-10 bg-gradient-to-l from-transparent to-amber-400/50" />
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};