"use client";

import {ArrowRight, ShoppingCart} from "lucide-react";
import {Button} from '../components/button.tsx';
import {LanguageMenu, type LanguageOption} from '../components/languageMenu.tsx';
import {type NavLinkItem, NavMenu} from '../components/navigationMenu.tsx';
import {useEffect, useState} from "react";
import {IconFrance, IconSaudiArabia, IconUnitedStates} from "nucleo-flags";
import {Link} from "../lib/navigation.tsx";
import {useLocation} from "react-router";

const NAV_LINKS: NavLinkItem[] = [
    { href: "/", label: "Accueil" },
    { href: "/minecraft", label: "Minecraft" },
    { href: "/news", label: "Nouveautés" },
    { href: "/support", label: "Support" },
    { href: "https://store.bluereforge.net", label: "Boutique" },
];

const CENTER_NAV_LINKS = NAV_LINKS.slice(0, 4);

const LANGUAGES: LanguageOption[] = [
    { code: "fr", label: "Français", flag: <span><IconFrance size={20} /></span> },
    { code: "en", label: "Anglais", flag: <span><IconUnitedStates size={20} /></span> },
    { code: "ar", label: "Arabe", flag: <span><IconSaudiArabia size={20} /></span> },
];

function isRouteActive(pathname: string, href: string): boolean {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
}

export function Navbar() {
    const { pathname } = useLocation();
    const [locale, setLocale] = useState("fr");
    const [isScrolled, setIsScrolled] = useState(false);

    useEffect(() => {
        let rafId: number | null = null;

        const syncScroll = () => {
            rafId = null;
            const next = window.scrollY > 0;
            setIsScrolled((prev) => (prev === next ? prev : next));
        };

        const onScroll = () => {
            if (rafId !== null) return;
            rafId = window.requestAnimationFrame(syncScroll);
        };

        syncScroll();
        window.addEventListener("scroll", onScroll, { passive: true });

        return () => {
            window.removeEventListener("scroll", onScroll);
            if (rafId !== null) window.cancelAnimationFrame(rafId);
        };
    }, []);

    return (
        <nav className={`fixed top-0 left-0 z-50 flex w-full px-3 sm:px-6 transition-colors duration-200 transform-gpu ${isScrolled ? "bg-background/10 backdrop-blur-2xl" : "bg-transparent"}`}>
            <div className="mx-auto flex w-full max-w-400 items-center justify-between py-4 grid grid-cols-[1fr_auto_1fr] lg:flex">
                {/* Left Navigation (Mobile icon-only drawer + Desktop brand) */}
                <div className="flex items-center justify-start">
                    <div className="lg:hidden">
                        <NavMenu items={NAV_LINKS} side="left" />
                    </div>
                    <a href="/" className="hidden lg:inline-flex whitespace-nowrap">BlueReforge Studios</a>
                </div>

                {/* Center Brand on <= md / Links on lg+ */}
                <a href="/" className="lg:hidden text-center whitespace-nowrap">BlueReforge Studios</a>
                <div className="hidden lg:flex items-center gap-x-10 text-zinc-400">
                    {CENTER_NAV_LINKS.map((item) => {
                        const active = isRouteActive(pathname, item.href);
                        return (
                            <Link key={item.href} href={item.href} pageLabel={item.label} aria-current={active ? "page" : undefined} className={`transition-colors duration-150 ${active ? "text-white font-medium" : "text-zinc-400 hover:text-white"}`}>
                                {item.label}
                            </Link>
                        );
                    })}
                </div>

                {/* Right Controls */}
                <div className="flex items-center justify-end gap-x-2">
                    <div className={"hidden lg:flex"}>
                        <Button asLink asIcon href="https://store.bluereforge.net" target={"_blank"} variant="ghost" size="lg" className="hidden md:flex group hover:bg-zinc-300/20" title={"Boutique en cours de développement !"}><ShoppingCart size={22} className={"text-foreground/70 group-hover:text-foreground"} /></Button>
                    </div>
                    <LanguageMenu languages={LANGUAGES} value={locale} onChange={setLocale} side="right" />
                    <div className="hidden lg:flex">
                        <Button asLink href="/games" variant="outline" size="lg" hasAnimation wipeClassName="bg-foreground" activeTextClassName="text-background group" className="group" rightIcon={<ArrowRight size={18} className="group-hover:translate-x-2 transition-all duration-300" />}>Jeux</Button>
                    </div>
                </div>
            </div>
        </nav>
    );
}