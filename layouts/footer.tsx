"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { animate, cubicBezier, type JSAnimation } from "animejs";
import {Link} from "../lib/navigation.tsx";

export interface FooterProps {
    className?: string;
}

interface NavLinkItem {
    label: string;
    href: string;
}

interface SocialLinkItem {
    label: string;
    href: string;
    iconClass: string;
}

const BEZIER_OUT = cubicBezier(0.122, 0.923, 0.474, 1.001);

const STUDIO_NAME = "BLUEREFORGE";
const NAV_LINKS: NavLinkItem[] = [
    { label: "Studio", href: "/about" },
    { label: "Carrières", href: "/careers" },
    { label: "Actualités", href: "/news" },
];

const LANGUAGES = ["FR", "EN"] as const;

const SOCIAL_LINKS: SocialLinkItem[] = [
    { label: "YouTube", href: "https://youtube.com/@bluereforge", iconClass: "bi-youtube" },
    { label: "Twitter", href: "https://x.com/bluereforge", iconClass: "bi-twitter-x" },
    { label: "Instagram", href: "https://instagram.com/bluereforge", iconClass: "bi-instagram" },
    { label: "Discord", href: "https://discord.gg/ZRUXrCVD92", iconClass: "bi-discord" },
];

const CONTACT_LINK: NavLinkItem = { label: "Contact", href: "/support" };
const COPYRIGHT_TEXT = "© 2026 BlueReforge Studios. Tous droits réservés.";
const LOCATION_TEXT = "France / Global";

export const Footer: React.FC<FooterProps> = ({ className = "" }) => {
    const [lang, setLang] = useState<(typeof LANGUAGES)[number]>("FR");
    const [langOpen, setLangOpen] = useState(false);

    const footerRef = useRef<HTMLElement | null>(null);
    const topRowRef = useRef<HTMLDivElement | null>(null);
    const dividerRef = useRef<HTMLDivElement | null>(null);
    const bottomRowRef = useRef<HTMLDivElement | null>(null);
    const langMenuWrapRef = useRef<HTMLDivElement | null>(null);

    const hasPlayedRef = useRef(false);
    const animsRef = useRef<JSAnimation[]>([]);
    const timersRef = useRef<number[]>([]);

    useEffect(() => {
        const handleOutsideClick = (e: MouseEvent) => {
            if (!langMenuWrapRef.current?.contains(e.target as Node)) {
                setLangOpen(false);
            }
        };
        document.addEventListener("mousedown", handleOutsideClick);
        return () => document.removeEventListener("mousedown", handleOutsideClick);
    }, []);

    useEffect(() => {
        const footerEl = footerRef.current;
        if (!footerEl) return;

        const prefersReduced =
            typeof window !== "undefined" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        const clearAll = () => {
            animsRef.current.forEach((a) => a.cancel());
            animsRef.current = [];
            timersRef.current.forEach((id) => window.clearTimeout(id));
            timersRef.current = [];
        };

        const revealInstant = () => {
            if (topRowRef.current) {
                topRowRef.current.style.opacity = "1";
                topRowRef.current.style.transform = "translate3d(0, 0, 0)";
            }
            if (dividerRef.current) {
                dividerRef.current.style.transform = "scale3d(1, 1, 1)";
            }
            if (bottomRowRef.current) {
                bottomRowRef.current.style.opacity = "1";
                bottomRowRef.current.style.transform = "translate3d(0, 0, 0)";
            }
        };

        if (prefersReduced) {
            revealInstant();
            return;
        }

        if (topRowRef.current) {
            topRowRef.current.style.opacity = "0";
            topRowRef.current.style.transform = "translate3d(0, 16px, 0)";
        }
        if (dividerRef.current) {
            dividerRef.current.style.transformOrigin = "left center";
            dividerRef.current.style.transform = "scale3d(0, 1, 1)";
        }
        if (bottomRowRef.current) {
            bottomRowRef.current.style.opacity = "0";
            bottomRowRef.current.style.transform = "translate3d(0, 12px, 0)";
        }

        const run = { cancelled: false };

        const startEntrance = () => {
            if (hasPlayedRef.current || run.cancelled) return;
            hasPlayedRef.current = true;

            if (topRowRef.current) {
                const topProxy = { y: 16, opacity: 0 };
                animsRef.current.push(
                    animate(topProxy, {
                        y: [16, 0],
                        opacity: [0, 1],
                        duration: 540,
                        ease: BEZIER_OUT,
                        onUpdate: () => {
                            if (run.cancelled || !topRowRef.current) return;
                            topRowRef.current.style.transform = `translate3d(0, ${topProxy.y.toFixed(2)}px, 0)`;
                            topRowRef.current.style.opacity = topProxy.opacity.toFixed(3);
                        },
                    })
                );
            }

            timersRef.current.push(
                window.setTimeout(() => {
                    if (run.cancelled || !dividerRef.current) return;
                    const divProxy = { sx: 0 };
                    animsRef.current.push(
                        animate(divProxy, {
                            sx: [0, 1],
                            duration: 680,
                            ease: BEZIER_OUT,
                            onUpdate: () => {
                                if (run.cancelled || !dividerRef.current) return;
                                dividerRef.current.style.transform = `scale3d(${divProxy.sx.toFixed(4)}, 1, 1)`;
                            },
                        })
                    );
                }, 140)
            );

            timersRef.current.push(
                window.setTimeout(() => {
                    if (run.cancelled || !bottomRowRef.current) return;
                    const botProxy = { y: 12, opacity: 0 };
                    animsRef.current.push(
                        animate(botProxy, {
                            y: [12, 0],
                            opacity: [0, 1],
                            duration: 500,
                            ease: BEZIER_OUT,
                            onUpdate: () => {
                                if (run.cancelled || !bottomRowRef.current) return;
                                bottomRowRef.current.style.transform = `translate3d(0, ${botProxy.y.toFixed(2)}px, 0)`;
                                bottomRowRef.current.style.opacity = botProxy.opacity.toFixed(3);
                            },
                        })
                    );
                }, 260)
            );
        };

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((e) => e.isIntersecting)) {
                    observer.disconnect();
                    startEntrance();
                }
            },
            { threshold: 0.25 }
        );

        observer.observe(footerEl);

        return () => {
            run.cancelled = true;
            observer.disconnect();
            clearAll();
        };
    }, []);

    return (
        <footer ref={footerRef} aria-label="Pied de page BlueReforge Studios" className={`w-full border-t border-foreground/10 py-12 sm:py-14 px-4 sm:px-6 lg:px-10 text-foreground ${className}`}>
            <div className="mx-auto flex w-full max-w-400 flex-col gap-y-8 sm:gap-y-10">
                {/* Top Tier: Brand Mark | Primary Nav | Language + Socials + Contact */}
                <div ref={topRowRef} className="flex flex-col justify-between gap-y-8 lg:flex-row lg:items-center will-change-[transform,opacity] backface-hidden">
                    {/* Left Brand Mark + Center Navigation */}
                    <div className="flex flex-col gap-y-6 sm:flex-row sm:items-center sm:gap-x-12 lg:gap-x-16">
                        <Link href="/" aria-label="BlueReforge Studios — Accueil" className="group inline-flex items-center gap-x-3.5 text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground/50">
                            <span className="text-xs sm:text-[13px] font-medium uppercase tracking-[0.34em]">{STUDIO_NAME}</span>
                        </Link>
                        <nav aria-label="Navigation pied de page">
                            <ul className="flex flex-wrap items-center gap-x-6 gap-y-2.5 sm:gap-x-8">
                                {NAV_LINKS.map((link) => (
                                    <li key={link.label}>
                                        <Link href={link.href} className="text-sm font-normal tracking-wide text-zinc-400 transition-colors duration-200 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground/50">
                                            {link.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </nav>
                    </div>
                    {/* Right Utility Group: Language Switcher + Social Icons + Contact */}
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-4 sm:gap-x-8">
                        {/* Compact Language Selector */}
                        <div ref={langMenuWrapRef} className="relative">
                            <button type="button" aria-haspopup="listbox" aria-expanded={langOpen} onClick={() => setLangOpen((prev) => !prev)} className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-300 transition-colors duration-200 hover:text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground/50">
                                <span>{lang}</span>
                                <ChevronDown size={12} className={`transition-transform duration-200 ${langOpen ? "rotate-180" : ""}`}/>
                            </button>
                            {langOpen && (
                                <ul role="listbox" aria-label="Choisir la langue" className="absolute bottom-full left-0 z-30 mb-2 min-w-16 border border-foreground/15 bg-zinc-950 py-1 shadow-xl">
                                    {LANGUAGES.map((code) => (
                                        <li key={code} role="option" aria-selected={lang === code}>
                                            <button type="button"
                                                onClick={() => {setLang(code);setLangOpen(false);}}
                                                className={`block w-full px-3 py-1.5 text-left text-[11px] uppercase tracking-[0.16em] transition-colors cursor-pointer ${lang === code ? "bg-foreground/10 text-foreground" : "text-zinc-400 hover:text-foreground"}`}
                                            >
                                                {code}
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                        {/* Bootstrap Social Icons */}
                        <div className="flex items-center gap-x-4">
                            {SOCIAL_LINKS.map((social) => (
                                <Link key={social.label} href={social.href} target="_blank" rel="noreferrer" aria-label={social.label} title={social.label} className="text-zinc-400 transition-colors duration-200 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground/50">
                                    <i className={`bi ${social.iconClass} text-md leading-none`} aria-hidden="true" />
                                </Link>
                            ))}
                        </div>
                        {/* Contact Link */}
                        <Link href={CONTACT_LINK.href} className="text-sm font-normal tracking-wide text-zinc-400 transition-colors duration-200 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground/50">
                            {CONTACT_LINK.label}
                        </Link>
                    </div>
                </div>
                {/* Animated Horizontal Divider */}
                <div ref={dividerRef} aria-hidden="true" className="h-px w-full bg-foreground/12 will-change-transform backface-hidden"/>
                {/* Bottom Tier: Copyright + Location */}
                <div ref={bottomRowRef} className="flex flex-col justify-between gap-y-2 text-xs tracking-wide text-zinc-500 sm:flex-row sm:items-center will-change-[transform,opacity] backface-hidden">
                    <p>{COPYRIGHT_TEXT}</p>
                    <p className="text-zinc-400/80">{LOCATION_TEXT}</p>
                </div>
            </div>
        </footer>
    );
};