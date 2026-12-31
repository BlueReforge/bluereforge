"use client";

import {ArrowUpRight, Briefcase, Cpu, Gamepad2, Layers, Radio, Server, Sparkles,} from "lucide-react";
import { Button } from "../../components/button.tsx";
import { Link } from "../../lib/navigation.tsx";

const STUDIO_DISCIPLINES = [
    {
        code: "POLE-01",
        title: "Game Design & Systèmes",
        accent: "cyan",
        icon: <Gamepad2 size={16} className="text-cyan-400" />,
        detail: "Mécaniques de combat, équilibrage compétitif, narration environnementale et conception de niveaux.",
    },
    {
        code: "POLE-02",
        title: "Ingénierie Minecraft",
        accent: "violet",
        icon: <Cpu size={16} className="text-violet-400" />,
        detail: "Développement Java sous Fabric / NeoForge, datapacks avancés, optimisation client et outillage interne.",
    },
    {
        code: "POLE-03",
        title: "Architecture & Réseau",
        accent: "emerald",
        icon: <Server size={16} className="text-emerald-400" />,
        detail: "Infrastructure serveurs multi-région, proxies haute fréquence, télémétrie et automatisation.",
    },
];

export default function Careers() {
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

            {/* Hero + Recruitment Telemetry */}
            <section
                id="hero"
                className="relative mx-auto max-w-400 px-4 sm:px-6 lg:px-10 pt-32 pb-16 lg:pt-40 lg:pb-20"
            >
                <div className="grid gap-10 lg:grid-cols-[1.25fr_0.75fr] lg:items-end">
                    <div>
                        <div className="inline-flex items-center gap-2.5 border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs uppercase tracking-[0.26em] text-cyan-300">
                            <Briefcase size={13} className="text-cyan-300" />
                            Carrières • BlueReforge Studios
                        </div>

                        <h1 className="mt-5 text-4xl sm:text-6xl lg:text-7xl font-semibold tracking-tight leading-[1.04]">
                            Rejoindre la{" "}
                            <span className="bg-linear-to-r from-cyan-300 via-foreground to-violet-400 bg-clip-text text-transparent">
                                forge
                            </span>{" "}
                            du studio.
                        </h1>

                        <p className="mt-5 max-w-2xl text-sm sm:text-base text-zinc-400 leading-relaxed">
                            BlueReforge Studios rassemble des créateurs passionnés par les mondes sombres,
                            l&apos;ingénierie Minecraft et le développement de jeux indépendants exigeants.
                        </p>

                        <div className="mt-8 flex flex-wrap items-center gap-3">
                            <Button
                                asLink
                                href="/about"
                                variant="outline"
                                size="lg"
                                hasAnimation
                                wipeClassName="bg-foreground"
                                activeTextClassName="text-zinc-950"
                                rightIcon={<Sparkles size={16} />}
                            >
                                Découvrir le studio
                            </Button>

                            <Button
                                asLink
                                href="/news"
                                variant="ghost"
                                size="lg"
                                className="border border-foreground/15 bg-zinc-900/60 hover:border-cyan-400/50"
                            >
                                Suivre les actualités
                            </Button>
                        </div>
                    </div>

                    {/* Recruitment Status Telemetry Panel */}
                    <div className="border border-foreground/15 bg-zinc-900/65 backdrop-blur-md p-6">
                        <div className="flex items-center justify-between border-b border-foreground/10 pb-3 text-xs uppercase tracking-[0.22em] text-zinc-400">
                            <span>Statut Recrutement</span>
                            <span className="text-amber-300">● En Veille</span>
                        </div>

                        <div className="mt-5 grid grid-cols-2 gap-4">
                            <div className="border border-foreground/10 bg-zinc-950/80 p-3.5">
                                <div className="flex items-center gap-2 text-xs text-zinc-400">
                                    <Briefcase size={14} className="text-cyan-400" />
                                    Postes Ouverts
                                </div>
                                <p className="mt-1.5 text-xl font-semibold tracking-tight text-foreground">
                                    00 <span className="text-xs font-normal text-zinc-400">Actuellement</span>
                                </p>
                            </div>

                            <div className="border border-foreground/10 bg-zinc-950/80 p-3.5">
                                <div className="flex items-center gap-2 text-xs text-zinc-400">
                                    <Layers size={14} className="text-violet-400" />
                                    Organisation
                                </div>
                                <p className="mt-1.5 text-xl font-semibold tracking-tight text-foreground">
                                    100% <span className="text-xs font-normal text-violet-300">Remote</span>
                                </p>
                            </div>

                            <div className="border border-foreground/10 bg-zinc-950/80 p-3.5 col-span-2">
                                <div className="flex items-center gap-2 text-xs text-zinc-400">
                                    <Radio size={14} className="text-emerald-400" />
                                    Prochaines Ouvertures
                                </div>
                                <p className="mt-1.5 text-sm font-medium text-foreground">
                                    Annoncées directement sur notre{" "}
                                    <Link href="/news" pageLabel="Nouveautés" className="text-cyan-300 hover:underline">
                                        journal de bord
                                    </Link>
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Empty Positions Section (No open jobs or application form yet) */}
            <section
                id="open-positions"
                className="relative mx-auto max-w-400 px-4 sm:px-6 lg:px-10 pb-20"
            >
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-foreground/12 pb-6">
                    <div>
                        <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">
                            Opportunités
                        </p>
                        <h2 className="mt-2 text-2xl sm:text-4xl font-semibold tracking-tight">
                            Postes Ouverts
                        </h2>
                    </div>

                    <span className="border border-foreground/15 bg-zinc-900/70 px-3 py-1 font-mono text-xs text-zinc-400">
                        0 OFFRE DISPONIBLE
                    </span>
                </div>

                {/* Empty State Container */}
                <div className="mt-8 border border-dashed border-foreground/20 bg-zinc-900/40 px-6 py-16 sm:py-20 text-center">
                    <div className="mx-auto inline-flex h-12 w-12 items-center justify-center border border-foreground/15 bg-zinc-950 text-zinc-400">
                        <Briefcase size={20} />
                    </div>

                    <p className="mt-5 font-mono text-xs uppercase tracking-[0.26em] text-cyan-300">
                        Aucune offre active pour le moment
                    </p>

                    <h3 className="mt-2 text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
                        Aucun poste n&apos;est ouvert actuellement
                    </h3>

                    <p className="mx-auto mt-3 max-w-xl text-sm text-zinc-400 leading-relaxed">
                        Notre équipe est au complet sur les productions en cours et aucun formulaire de
                        candidature n&apos;est ouvert pour l&apos;instant. Dès qu&apos;un nouveau rôle sera
                        disponible, les fiches de poste apparaîtront ici.
                    </p>

                    <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                        <Button
                            asLink
                            href="/news"
                            variant="outline"
                            size="md"
                            hasAnimation
                            wipeClassName="bg-foreground"
                            activeTextClassName="text-zinc-950"
                            rightIcon={<ArrowUpRight size={15} />}
                        >
                            Voir les dernières annonces
                        </Button>
                    </div>
                </div>
            </section>

            {/* Studio Disciplines Overview */}
            <section className="relative mx-auto max-w-400 px-4 sm:px-6 lg:px-10 pb-24">
                <div className="border-b border-foreground/12 pb-6">
                    <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">
                        Équipe &amp; Savoir-Faire
                    </p>
                    <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight">
                        Les pôles qui composent le studio
                    </h2>
                </div>

                <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
                    {STUDIO_DISCIPLINES.map((pole) => (
                        <div
                            key={pole.code}
                            className="border border-foreground/12 bg-zinc-900/55 p-6"
                        >
                            <div className="flex items-center justify-between">
                                {pole.icon}
                                <span className="font-mono text-[11px] text-zinc-500">{pole.code}</span>
                            </div>

                            <h3 className="mt-4 text-lg font-medium tracking-tight text-foreground">
                                {pole.title}
                            </h3>

                            <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                                {pole.detail}
                            </p>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}