"use client";

import React from "react";
import {ArrowUpRight, Blocks, Compass, Cpu, Gamepad2, Layers, Server, Shield, Sparkles, Terminal,} from "lucide-react";
import { Button } from "../../components/button.tsx";
import { Link } from "../../lib/navigation.tsx";

interface CraftPillar {
    id: string;
    title: string;
    subtitle: string;
    accent: "cyan" | "violet" | "emerald";
    icon: React.ReactNode;
    description: string;
    tags: string[];
}

interface Milestone {
    year: string;
    code: string;
    title: string;
    detail: string;
    accent: "cyan" | "violet" | "emerald";
}

const CRAFT_PILLARS: CraftPillar[] = [
    {
        id: "DIV-01",
        title: "Jeux Originaux",
        subtitle: "Mondes Sombres & Atmosphériques",
        accent: "cyan",
        icon: <Gamepad2 size={18} className="text-cyan-400" />,
        description: "Conception d'expériences solo et multijoueurs mêlant narration environnementale, direction artistique soignée et systèmes de combat exigeants.",
        tags: ["Action-RPG", "Stratégie", "Narratif"],
    },
    {
        id: "DIV-02",
        title: "Créations Minecraft",
        subtitle: "Mods • Modpacks • Maps • Datapacks",
        accent: "violet",
        icon: <Blocks size={18} className="text-violet-400" />,
        description: "Développement technique complet sous Fabric et NeoForge, génération procédurale vanilla+ et construction de mondes monumentaux sculptés à la main.",
        tags: ["Fabric / NeoForge", "Vanilla+", "Worldbuilding"],
    },
    {
        id: "DIV-03",
        title: "Infrastructures Serveurs",
        subtitle: "Haute Fréquence & Faible Latence",
        accent: "emerald",
        icon: <Server size={18} className="text-emerald-400" />,
        description: "Architecture multijoueur calibrée au tick près, provisionnement dynamique des instances et équilibrage compétitif pour les arènes 1.7 à 1.21.",
        tags: ["20.0 TPS", "Multi-Région", "PvP & Mini-Jeux"],
    },
    {
        id: "DIV-04",
        title: "Outils & Pipeline",
        subtitle: "Artisanat Technique Interne",
        accent: "cyan",
        icon: <Cpu size={18} className="text-cyan-400" />,
        description: "Création de nos propres utilitaires de terraforming, d'interfaces tactiques et de télémétrie afin d'accélérer chaque étape de production.",
        tags: ["Outils Builders", "HUD & UI", "Télémétrie"],
    },
];

const MILESTONES: Milestone[] = [
    {
        year: "2024",
        code: "PHASE 01",
        title: "Fondation de BlueReforge Studios",
        detail: "Réunion d'une équipe de développeurs, builders et game designers autour d'une vision commune : fusionner esthétique dark sci-fi et rigueur technique.",
        accent: "cyan",
    },
    {
        year: "2025",
        code: "PHASE 02",
        title: "Lancement de l'écosystème Minecraft & premiers prototypes",
        detail: "Déploiement de nos premiers mods Fabric, datapacks procéduraux et cartes aventure, en parallèle de la pré-production d'Ashen Dawn.",
        accent: "violet",
    },
    {
        year: "2026",
        code: "PHASE 03",
        title: "Déploiement du réseau multi-région & portail studio",
        detail: "Ouverture de l'infrastructure officielle play.bluereforge.net, sortie du modpack Aether Protocol et accélération de nos productions originales.",
        accent: "emerald",
    },
];

const ACCENT_MAP = {
    cyan: {
        borderHover: "hover:border-cyan-400/60",
        badge: "border-cyan-400/40 bg-cyan-400/10 text-cyan-300",
        dot: "bg-cyan-400",
    },
    violet: {
        borderHover: "hover:border-violet-400/60",
        badge: "border-violet-400/40 bg-violet-400/10 text-violet-300",
        dot: "bg-violet-400",
    },
    emerald: {
        borderHover: "hover:border-emerald-400/60",
        badge: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
        dot: "bg-emerald-400",
    },
};

export default function About() {
    return (
        <div className="relative overflow-hidden bg-zinc-950 text-foreground">
            {/* Ambient Sci-Fi Grid & Radial Glows */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_16%_12%,rgba(34,211,238,0.12),transparent_40%),radial-gradient(circle_at_84%_22%,rgba(139,92,246,0.12),transparent_42%),radial-gradient(circle_at_50%_82%,rgba(16,185,129,0.08),transparent_45%)]"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-size-[64px_64px] mask-[radial-gradient(ellipse_at_center,black_45%,transparent_90%)]"
            />

            {/* Hero + Manifesto */}
            <section
                id="hero"
                className="relative mx-auto max-w-400 px-4 sm:px-6 lg:px-10 pt-32 pb-16 lg:pt-40 lg:pb-20"
            >
                <div className="grid gap-10 lg:grid-cols-[1.25fr_0.75fr] lg:items-end">
                    <div>
                        <div className="inline-flex items-center gap-2.5 border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs uppercase tracking-[0.26em] text-cyan-300">
                            <Compass size={13} className="text-cyan-300" />
                            Identité &amp; Vision • BlueReforge Studios
                        </div>

                        <h1 className="mt-5 text-4xl sm:text-6xl lg:text-7xl font-semibold tracking-tight leading-[1.04]">
                            Forger des mondes{" "}
                            <span className="bg-linear-to-r from-cyan-300 via-foreground to-violet-400 bg-clip-text text-transparent">
                                mémorables
                            </span>{" "}
                            sans compromis.
                        </h1>

                        <p className="mt-5 max-w-2xl text-sm sm:text-base text-zinc-400 leading-relaxed">
                            BlueReforge Studios est un studio indépendant né de la volonté de réunir direction
                            artistique sombre, mécaniques de jeu précises et maîtrise technique — de nos jeux
                            originaux jusqu&apos;à nos mods, modpacks, maps, datapacks et serveurs Minecraft.
                        </p>

                        <div className="mt-8 flex flex-wrap items-center gap-3">
                            <Button
                                asLink
                                href="/games"
                                variant="outline"
                                size="lg"
                                hasAnimation
                                wipeClassName="bg-foreground"
                                activeTextClassName="text-zinc-950"
                                rightIcon={<Sparkles size={16} />}
                            >
                                Découvrir nos jeux
                            </Button>

                            <Button
                                asLink
                                href="/minecraft"
                                variant="ghost"
                                size="lg"
                                className="border border-foreground/15 bg-zinc-900/60 hover:border-cyan-400/50"
                            >
                                Explorer Minecraft
                            </Button>
                        </div>
                    </div>

                    {/* Studio Telemetry Card */}
                    <div className="border border-foreground/15 bg-zinc-900/65 backdrop-blur-md p-6">
                        <div className="flex items-center justify-between border-b border-foreground/10 pb-3 text-xs uppercase tracking-[0.22em] text-zinc-400">
                            <span>Profil Studio</span>
                            <span className="text-emerald-400">● Indépendant</span>
                        </div>

                        <div className="mt-5 grid grid-cols-2 gap-4">
                            <div className="border border-foreground/10 bg-zinc-950/80 p-3.5">
                                <div className="flex items-center gap-2 text-xs text-zinc-400">
                                    <Layers size={14} className="text-cyan-400" />
                                    Disciplines
                                </div>
                                <p className="mt-1.5 text-xl font-semibold tracking-tight text-foreground">
                                    Jeux <span className="text-xs font-normal text-cyan-300">&amp; Minecraft</span>
                                </p>
                            </div>

                            <div className="border border-foreground/10 bg-zinc-950/80 p-3.5">
                                <div className="flex items-center gap-2 text-xs text-zinc-400">
                                    <Shield size={14} className="text-violet-400" />
                                    Philosophie
                                </div>
                                <p className="mt-1.5 text-xl font-semibold tracking-tight text-foreground">
                                    Précision <span className="text-xs font-normal text-violet-300">Artisanale</span>
                                </p>
                            </div>

                            <div className="border border-foreground/10 bg-zinc-950/80 p-3.5">
                                <div className="flex items-center gap-2 text-xs text-zinc-400">
                                    <Terminal size={14} className="text-emerald-400" />
                                    Architecture
                                </div>
                                <p className="mt-1.5 text-xl font-semibold tracking-tight text-foreground">
                                    Modulaire <span className="text-xs font-normal text-emerald-300">100%</span>
                                </p>
                            </div>

                            <div className="border border-foreground/10 bg-zinc-950/80 p-3.5">
                                <div className="flex items-center gap-2 text-xs text-zinc-400">
                                    <Cpu size={14} className="text-cyan-400" />
                                    Esthétique
                                </div>
                                <p className="mt-1.5 text-xl font-semibold tracking-tight text-foreground">
                                    Dark <span className="text-xs font-normal text-cyan-300">Sci-Fi</span>
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 4 Craft Pillars */}
            <section className="relative mx-auto max-w-400 px-4 sm:px-6 lg:px-10 pb-20">
                <div className="border-b border-foreground/12 pb-6">
                    <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">
                        Savoir-Faire
                    </p>
                    <h2 className="mt-2 text-2xl sm:text-4xl font-semibold tracking-tight">
                        Les quatre piliers du studio
                    </h2>
                </div>

                <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
                    {CRAFT_PILLARS.map((pillar) => {
                        const style = ACCENT_MAP[pillar.accent];
                        return (
                            <article
                                key={pillar.id}
                                className={`flex flex-col justify-between border border-foreground/12 bg-zinc-900/60 p-6 sm:p-7 transition-colors duration-200 ${style.borderHover}`}
                            >
                                <div>
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="inline-flex items-center gap-2.5">
                                            {pillar.icon}
                                            <span className="text-xs uppercase tracking-[0.2em] text-zinc-400">
                                                {pillar.subtitle}
                                            </span>
                                        </div>
                                        <span className="border border-foreground/15 bg-zinc-950 px-2.5 py-0.5 font-mono text-[11px] text-zinc-400">
                                            {pillar.id}
                                        </span>
                                    </div>

                                    <h3 className="mt-4 text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
                                        {pillar.title}
                                    </h3>

                                    <p className="mt-3 text-sm text-zinc-400 leading-relaxed">
                                        {pillar.description}
                                    </p>
                                </div>

                                <div className="mt-6 pt-4 border-t border-foreground/10 flex flex-wrap items-center gap-2">
                                    {pillar.tags.map((tag) => (
                                        <span
                                            key={tag}
                                            className={`border px-2.5 py-0.5 text-[11px] uppercase tracking-wider ${style.badge}`}
                                        >
                                            {tag}
                                        </span>
                                    ))}
                                </div>
                            </article>
                        );
                    })}
                </div>
            </section>

            {/* Studio Timeline + CTA Banner */}
            <section className="relative mx-auto max-w-400 px-4 sm:px-6 lg:px-10 pb-24">
                <div className="border-b border-foreground/12 pb-6">
                    <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">
                        Trajectoire
                    </p>
                    <h2 className="mt-2 text-2xl sm:text-4xl font-semibold tracking-tight">
                        Évolution de BlueReforge Studios
                    </h2>
                </div>

                <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {MILESTONES.map((item) => {
                        const style = ACCENT_MAP[item.accent];
                        return (
                            <div
                                key={item.code}
                                className={`border border-foreground/12 bg-zinc-900/55 p-6 transition-colors ${style.borderHover}`}
                            >
                                <div className="flex items-center justify-between">
                                    <span className="inline-flex items-center gap-2 font-mono text-xs text-zinc-300">
                                        <span className={`h-2 w-2 rounded-full ${style.dot}`} />
                                        {item.code}
                                    </span>
                                    <span className="text-lg font-semibold tracking-tight text-foreground">
                                        {item.year}
                                    </span>
                                </div>

                                <h3 className="mt-4 text-lg font-medium tracking-tight text-foreground">
                                    {item.title}
                                </h3>

                                <p className="mt-2.5 text-sm text-zinc-400 leading-relaxed">
                                    {item.detail}
                                </p>
                            </div>
                        );
                    })}
                </div>

                {/* Bottom Studio CTA */}
                <div className="mt-12 border border-foreground/15 bg-zinc-900/70 p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div>
                        <p className="text-xs uppercase tracking-[0.26em] text-cyan-300">
                            Collaborer ou Échanger
                        </p>
                        <h3 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
                            Une idée de projet ou une question pour l&apos;équipe ?
                        </h3>
                        <p className="mt-2 text-sm text-zinc-400 max-w-2xl">
                            Que ce soit pour nos jeux, nos créations Minecraft ou une commande sur mesure,
                            notre équipe reste accessible directement depuis notre espace support.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                        <Button
                            asLink
                            href="/support"
                            variant="outline"
                            size="lg"
                            hasAnimation
                            wipeClassName="bg-foreground"
                            activeTextClassName="text-zinc-950"
                            rightIcon={<ArrowUpRight size={16} />}
                        >
                            Contacter le studio
                        </Button>

                        <Link
                            href="/news"
                            pageLabel="Nouveautés"
                            className="px-4 py-2.5 text-xs uppercase tracking-widest text-zinc-400 hover:text-cyan-300 transition-colors"
                        >
                            Journal de bord →
                        </Link>
                    </div>
                </div>
            </section>
        </div>
    );
}