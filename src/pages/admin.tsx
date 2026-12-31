"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
    Briefcase,
    FolderOpen,
    Gamepad2,
    HelpCircle,
    Home,
    Info,
    KeyRound,
    LogOut,
    Newspaper,
    PanelLeftClose,
    PanelLeftOpen,
    Pickaxe,
    RefreshCw,
    ShieldCheck
} from "lucide-react";
import { HudButton } from "../../components/hudButton";
import { HudInput } from "../../components/hudInput";
import { HudSkeletonCard } from "../../components/hudReveal";
import { authLogin, authLogout, authMe, BackendOfflineError, checkBackendHealth, fetchGamesList, fetchSectionLive, getSessionMeta, getWsUrl, type HomeSectionKey, type PageSectionKey, type SectionKey, type StaffUser } from "../../lib/studioApi";
import { ErrorPage } from "./errorPage.tsx";
import type { SectionMeta } from "../../layouts/adminDashboard/types";
import { HeroEditor } from "../../layouts/adminDashboard/home/heroEditor";
import { Section1Editor } from "../../layouts/adminDashboard/home/Section1Editor";
import { Section2Editor } from "../../layouts/adminDashboard/home/Section2Editor";
import { Section3Editor } from "../../layouts/adminDashboard/home/Section3Editor";
import { Section4Editor } from "../../layouts/adminDashboard/home/Section4Editor";
import { Section5Editor } from "../../layouts/adminDashboard/home/Section5Editor";
import { Section6Editor } from "../../layouts/adminDashboard/home/Section6Editor";
import { GamesEditor } from "../../layouts/adminDashboard/games/GamesEditor";
import { MediaEditor } from "../../layouts/adminDashboard/media/MediaEditor";
import { SectionPlaceholder } from "../../layouts/adminDashboard/home/SectionPlaceholder";

type AdminPageKey = "home" | PageSectionKey | "media";
type AdminSectionKey = SectionKey | "media";

const SIDEBAR_PAGES: { key: AdminPageKey; label: string; defaultSection: AdminSectionKey; icon: React.ComponentType<{ size?: number; className?: string }> }[] = [
    { key: "home", label: "Home", defaultSection: "hero", icon: Home },
    { key: "games", label: "Games", defaultSection: "games", icon: Gamepad2 },
    { key: "minecraft", label: "Minecraft", defaultSection: "minecraft", icon: Pickaxe },
    { key: "news", label: "News", defaultSection: "news", icon: Newspaper },
    { key: "about", label: "About", defaultSection: "about", icon: Info },
    { key: "careers", label: "Careers", defaultSection: "careers", icon: Briefcase },
    { key: "support", label: "Support", defaultSection: "support", icon: HelpCircle },
    { key: "media", label: "Media", defaultSection: "media", icon: FolderOpen },
];

const HOME_TABS: { key: HomeSectionKey; label: string; order: string }[] = [
    { key: "hero", label: "hero", order: "01" },
    { key: "section1", label: "section1", order: "02" },
    { key: "section2", label: "section2", order: "03" },
    { key: "section3", label: "section3", order: "04" },
    { key: "section4", label: "section4", order: "05" },
    { key: "section5", label: "section5", order: "06" },
    { key: "section6", label: "section6", order: "07" },
];

const AmbientBackdrop: React.FC = () => (
    <>
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_16%_12%,rgba(34,211,238,0.12),transparent_40%),radial-gradient(circle_at_84%_22%,rgba(139,92,246,0.12),transparent_42%),radial-gradient(circle_at_50%_82%,rgba(16,185,129,0.08),transparent_45%)]" />
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-size-[64px_64px] mask-[radial-gradient(ellipse_at_center,black_45%,transparent_90%)]" />
    </>
);

export default function AdminDashboard() {
    const [checkingSession, setCheckingSession] = useState(true);
    const [user, setUser] = useState<StaffUser | null>(null);
    const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
    const [retryingBackend, setRetryingBackend] = useState(false);

    const [username, setUsername] = useState("");
    const [token, setToken] = useState("");
    const [rememberMe, setRememberMe] = useState(false);
    const [authError, setAuthError] = useState<string | null>(null);
    const [loggingIn, setLoggingIn] = useState(false);

    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [activePage, setActivePage] = useState<AdminPageKey>("home");
    const [activeSection, setActiveSection] = useState<AdminSectionKey>("hero");
    const [reloadNonce, setReloadNonce] = useState(0);

    const [sectionPayload, setSectionPayload] = useState<unknown>(null);
    const [lastMeta, setLastMeta] = useState<SectionMeta>({ updatedAt: null, updatedBy: null });
    const [loadingSection, setLoadingSection] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const requestIdRef = useRef(0);
    const wsRef = useRef<WebSocket | null>(null);

    const tripBackendOffline = useCallback(() => {
        wsRef.current?.close();
        wsRef.current = null;
        setUser(null);
        setBackendOnline(false);
        setCheckingSession(false);
        setRetryingBackend(false);
    }, []);

    const verifyBackendAndSession = useCallback(async () => {
        setRetryingBackend(true);
        const online = await checkBackendHealth(1800);
        setBackendOnline(online);
        if (!online) return tripBackendOffline();
        try {
            setUser(await authMe());
        } catch (err) {
            if (err instanceof BackendOfflineError) return tripBackendOffline();
            setUser(null);
        } finally {
            setCheckingSession(false);
            setRetryingBackend(false);
        }
    }, [tripBackendOffline]);

    const handleSessionExpired = useCallback(() => {
        setUser(null);
    }, []);

    // eslint-disable-next-line react-hooks/set-state-in-effect
    useEffect(() => { void verifyBackendAndSession(); }, [verifyBackendAndSession]);

    useEffect(() => {
        if (!user || backendOnline === false) return;
        const id = window.setInterval(() => {
            void checkBackendHealth(1500).then((online) => { if (!online) tripBackendOffline(); });
        }, 4000);
        return () => window.clearInterval(id);
    }, [user, backendOnline, tripBackendOffline]);

    useEffect(() => {
        if (!user) return;
        const reqId = ++requestIdRef.current;
        let cancelled = false;
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setLoadingSection(true);
        setErrorMessage(null);

        const minDelay = new Promise<void>((resolve) => window.setTimeout(resolve, 220));

        if (activeSection === "games") {
            Promise.all([
                fetchGamesList().then(
                    (games) => ({ ok: true as const, games }),
                    (err: unknown) => ({ ok: false as const, err })
                ),
                minDelay,
            ]).then(([result]) => {
                if (cancelled || reqId !== requestIdRef.current) return;
                if (result.ok) {
                    setSectionPayload({ games: result.games });
                    setErrorMessage(null);
                } else if (result.err instanceof BackendOfflineError) {
                    return tripBackendOffline();
                } else {
                    setSectionPayload({ games: [] });
                }
                setLoadingSection(false);
            });

            return () => { cancelled = true; };
        }

        if (activeSection === "media") {
            minDelay.then(() => {
                if (cancelled || reqId !== requestIdRef.current) return;
                setSectionPayload(null);
                setErrorMessage(null);
                setLoadingSection(false);
            });
            return () => { cancelled = true; };
        }

        const sectionKey = activeSection as SectionKey;

        Promise.all([
            fetchSectionLive(sectionKey).then((doc) => ({ ok: true as const, doc }), (err: unknown) => ({ ok: false as const, err })),
            minDelay,
        ]).then(([result]) => {
            if (cancelled || reqId !== requestIdRef.current) return;
            if (result.ok) {
                setSectionPayload(result.doc.data ?? result.doc.items ?? result.doc);
                setLastMeta({ updatedAt: result.doc.updatedAt ?? null, updatedBy: result.doc.updatedBy ?? null });
            } else if (result.err instanceof BackendOfflineError) {
                return tripBackendOffline();
            } else {
                setErrorMessage(result.err instanceof Error ? result.err.message : "Erreur de chargement.");
            }
            setLoadingSection(false);
        });

        return () => { cancelled = true; };
    }, [user, activeSection, reloadNonce, tripBackendOffline]);

    useEffect(() => {
        if (!user) return;
        let active = true;
        let ws: WebSocket | null = null;
        let reconnectTimer: number | null = null;
        let hasConnectedOnce = false;

        const connect = () => {
            if (!active) return;
            try { ws = new WebSocket(getWsUrl()); } catch { return tripBackendOffline(); }
            wsRef.current = ws;

            ws.onopen = () => {
                if (!active) return;
                setBackendOnline(true);
                if (hasConnectedOnce) setReloadNonce((n) => n + 1);
                hasConnectedOnce = true;
            };
            ws.onmessage = (event) => {
                if (!active) return;
                try {
                    const msg = JSON.parse(event.data) as { type?: string; section?: string; updatedAt?: string; updatedBy?: string; removedMedia?: string; data?: unknown };
                    if (msg.type !== "section_updated") return;
                    if (msg.section === "games" && activeSection === "games") {
                        setReloadNonce((n) => n + 1);
                        return;
                    }
                    if (msg.section !== activeSection) return;
                    setSectionPayload(msg.data ?? null);
                    setLastMeta({ updatedAt: msg.updatedAt ?? null, updatedBy: msg.updatedBy ?? null });
                    if (msg.removedMedia) setErrorMessage(`Fichier supprimé (${msg.removedMedia}) — champ vidé.`);
                } catch { /* ignore */ }
            };
            ws.onerror = () => ws?.close();
            ws.onclose = () => {
                if (!active) return;
                wsRef.current = null;
                void checkBackendHealth(1200).then((online) => {
                    if (!active) return;
                    if (!online) return tripBackendOffline();
                    reconnectTimer = window.setTimeout(connect, 1500);
                });
            };
        };

        connect();
        return () => {
            active = false;
            if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
            ws?.close();
            if (wsRef.current === ws) wsRef.current = null;
        };
    }, [user, activeSection, tripBackendOffline]);

    if (checkingSession) {
        return <div className="relative min-h-screen bg-[#040b12] text-slate-100 pt-28 flex items-center justify-center"><AmbientBackdrop /><HudButton variant="ghost" loading>Vérification...</HudButton></div>;
    }
    if (backendOnline === false) {
        return <ErrorPage code="503" onRetry={() => void verifyBackendAndSession()} retrying={retryingBackend} />;
    }
    if (!user) {
        return (
            <div className="relative min-h-screen bg-[#040b12] text-slate-100 pt-28 flex items-center justify-center px-4">
                <AmbientBackdrop />
                <form onSubmit={async (e) => { e.preventDefault(); setAuthError(null); setLoggingIn(true); try { const staff = await authLogin(username.trim(), token.trim(), rememberMe); setBackendOnline(true); setUser(staff); setToken(""); } catch (err) { if (err instanceof BackendOfflineError) return tripBackendOffline(); setAuthError(err instanceof Error ? err.message : "Erreur."); } finally { setLoggingIn(false); } }} className="relative z-10 w-full max-w-md border border-cyan-400/25 bg-[#071521]/90 p-6 sm:p-7 space-y-5 backdrop-blur-md">
                    <div className="flex items-center gap-2 text-cyan-300 text-xs uppercase tracking-[0.24em]"><KeyRound size={15} />BlueReforge HUD • /s</div>
                    <h1 className="text-2xl font-semibold">Connexion Staff</h1>
                    <HudInput label="Nom d'utilisateur" type="text" value={username} onChange={(e) => setUsername(e.target.value)} required />
                    <HudInput label="Jeton d'accès" type="password" value={token} onChange={(e) => setToken(e.target.value)} required className="font-mono" message={authError ?? undefined} state={authError ? "danger" : "normal"} />
                    <label className="flex items-center justify-between gap-3 border border-cyan-400/15 bg-[#040b12]/80 px-3.5 py-2.5 text-xs text-slate-300 cursor-pointer">
                        <span className="flex items-center gap-2"><input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="h-4 w-4 accent-cyan-400 cursor-pointer" />Se souvenir de moi</span>
                        <span className="font-mono text-[11px] text-cyan-300">{rememberMe ? "24h" : "2h"}</span>
                    </label>
                    <HudButton type="submit" variant="primary" size="lg" loading={loggingIn} className="w-full">Accéder au HUD</HudButton>
                </form>
            </div>
        );
    }

    const sessionMeta = getSessionMeta();
    const currentPageMeta = SIDEBAR_PAGES.find((p) => p.key === activePage)!;

    const goToGamesTab = () => {
        setActivePage("games");
        setActiveSection("games");
    };

    const renderSectionEditor = () => {
        if (activeSection === "media") {
            return (
                <MediaEditor onBackendOffline={tripBackendOffline} onSessionExpired={handleSessionExpired} onError={setErrorMessage} />
            );
        }

        const sharedProps = {
            section: activeSection as SectionKey,
            initialData: sectionPayload,
            meta: lastMeta,
            onMetaChange: setLastMeta,
            onBackendOffline: tripBackendOffline,
            onSessionExpired: () => setUser(null),
            onError: setErrorMessage,
        };
        if (activeSection === "hero") return <HeroEditor {...sharedProps} />;
        if (activeSection === "section1") {
            return <Section1Editor {...sharedProps} onNavigateToGamesTab={goToGamesTab} />;
        }
        if (activeSection === "section2") return <Section2Editor {...sharedProps} />;
        if (activeSection === "section3") return <Section3Editor {...sharedProps} />;
        if (activeSection === "section4") return <Section4Editor {...sharedProps} />;
        if (activeSection === "section5") return <Section5Editor {...sharedProps} />;
        if (activeSection === "section6") {
            return (
                <Section6Editor
                    onNavigateToNewsTab={() => {
                        setActivePage("news");
                        setActiveSection("news");
                    }}
                    {...sharedProps}
                />
            );
        }
        if (activeSection === "games") {
            return <GamesEditor {...sharedProps} />;
        }
        return <SectionPlaceholder section={activeSection} />;
    };

    return (
        <div className="relative min-h-screen bg-[#040b12] text-slate-100">
            <AmbientBackdrop />
            <div className="relative z-10 mx-auto w-full max-w-7xl px-3 sm:px-6 lg:px-8 pt-20 sm:pt-24 lg:pt-28 pb-10 flex flex-col lg:flex-row items-stretch gap-4 sm:gap-6">
                <aside className={`relative shrink-0 border border-cyan-400/20 bg-[#06121d]/85 backdrop-blur-md transition-all duration-200 w-full flex flex-col lg:min-h-[calc(100vh-9rem)] ${sidebarOpen ? "lg:w-64" : "lg:w-16"}`}>
                    <div className={`flex items-center border-b border-cyan-400/15 py-3.5 ${sidebarOpen ? "justify-between px-4" : "justify-between px-4 lg:justify-center lg:px-0"}`}>
                        <span className={`font-mono text-xs uppercase tracking-[0.22em] text-cyan-300 ${sidebarOpen ? "block" : "block lg:hidden"}`}>BlueReforge // CMS</span>
                        <button type="button" onClick={() => setSidebarOpen((v) => !v)} className="hidden lg:inline-flex items-center justify-center p-1.5 text-cyan-300 hover:bg-cyan-400/10 cursor-pointer" aria-label="Toggle sidebar">
                            {sidebarOpen ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
                        </button>
                    </div>
                    <nav className="p-2.5 sm:p-3 flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-x-visible flex-1">
                        {SIDEBAR_PAGES.map((page) => {
                            const Icon = page.icon;
                            const isActive = activePage === page.key;
                            return (
                                <button key={page.key} type="button" disabled={loadingSection} onClick={() => { setActivePage(page.key); setActiveSection(page.defaultSection); }} className={`shrink-0 lg:w-full flex items-center border py-2.5 text-xs uppercase tracking-wider transition-colors cursor-pointer ${sidebarOpen ? "justify-start gap-3 px-3" : "justify-center px-3 lg:px-0"} ${isActive ? "border-cyan-400 bg-cyan-400/15 text-cyan-200" : "border-transparent text-slate-400 hover:bg-cyan-400/5 hover:text-slate-100"}`}>
                                    <Icon size={16} className="shrink-0" />
                                    <span className={sidebarOpen ? "inline" : "inline lg:hidden"}>{page.label}</span>
                                </button>
                            );
                        })}
                    </nav>
                </aside>

                <main className="flex-1 min-w-0 w-full space-y-5 sm:space-y-6">
                    {loadingSection ? (
                        <div className="space-y-6 select-none" aria-busy="true">
                            <HudSkeletonCard lines={2} className="h-24" />
                            <HudSkeletonCard lines={6} className="h-80" />
                        </div>
                    ) : (
                        <div className="space-y-5 sm:space-y-6">
                            <header className="relative border border-cyan-400/25 bg-[#071521]/85 backdrop-blur-md p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-[0.2em] text-emerald-400">
                                        <ShieldCheck size={14} className="shrink-0" />
                                        <span>{user.username} ({user.role}) • {sessionMeta?.rememberMe ? "24h" : "2h"}</span>
                                    </div>
                                    <h1 className="mt-1 text-lg sm:text-2xl font-semibold truncate">
                                        Page {currentPageMeta.label} — {activeSection}{" "}
                                        <span className="font-mono text-xs text-cyan-300">
                                            {activeSection === "media" ? "(uploads/)" : `(${activeSection}.json)`}
                                        </span>
                                    </h1>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <HudButton variant="normal" size="sm" loading={retryingBackend} onClick={async () => { setRetryingBackend(true); const online = await checkBackendHealth(1500); if (!online) return tripBackendOffline(); setRetryingBackend(false); setReloadNonce((n) => n + 1); }} leftIcon={<RefreshCw size={13} />}>Recharger</HudButton>
                                    <HudButton variant="danger" size="sm" onClick={async () => {await authLogout();wsRef.current?.close(); setActivePage("home"); setActiveSection("hero");setUser(null)}} leftIcon={<LogOut size={13} />}>Sortir</HudButton>
                                </div>
                            </header>

                            {activePage === "home" && (
                                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                                    {HOME_TABS.map((tab) => (
                                        <HudButton key={tab.key} variant={tab.key === activeSection ? "primary" : "normal"} size="sm" disabled={loadingSection} onClick={() => { setActivePage("home"); setActiveSection(tab.key); }} className="shrink-0">
                                            {tab.order} {tab.label}
                                        </HudButton>
                                    ))}
                                </div>
                            )}

                            {errorMessage && <div className="border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs sm:text-sm text-rose-300">{errorMessage}</div>}
                            {renderSectionEditor()}
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}