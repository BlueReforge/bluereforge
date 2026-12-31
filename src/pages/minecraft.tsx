"use client";

import { useMemo, useState } from "react";
import {ArrowUpRight, Check, Copy, Cpu, FileCode2, Layers, Package, Server, Sparkles,} from "lucide-react";
import { Button } from "../../components/button.tsx";
import { Link } from "../../lib/navigation.tsx";
import { Pagination } from "../../components/pagination.tsx";
import { useLenis } from "../../lib/smoothScrollProvider.tsx";

type MinecraftCategory = "all" | "mods" | "modpacks" | "maps" | "datapacks" | "servers";

interface MinecraftEntry {
    id: string;
    slug: string;
    title: string;
    category: Exclude<MinecraftCategory, "all">;
    categoryLabel: string;
    version: string;
    status: "Disponible" | "En ligne" | "Bêta";
    meta: string;
    accent: "cyan" | "emerald" | "violet";
    description: string;
    image: string;
}

const ITEMS_PER_PAGE = 9; // Strict 3x3 maximum per page
const SERVER_IP = "play.bluereforge.net";

const MINECRAFT_ITEMS: MinecraftEntry[] = [
    {
        id: "MOD-01",
        slug: "reforge-combat-core",
        title: "Reforge Combat Core",
        category: "mods",
        categoryLabel: "Mod",
        version: "Fabric / NeoForge 1.21",
        status: "Disponible",
        meta: "Client & Serveur",
        accent: "cyan",
        description: "Refonte complète de la physique de combat, animations d'armes fluides, parades directionnelles et hit-detection haute fréquence.",
        image: "https://c4.wallpaperflare.com/wallpaper/757/216/assassin-s-creed-rogue-artwork-featuring-hooded-assassin-and-mountain-fortress-wallpaper-preview.jpg",
    },
    {
        id: "PCK-02",
        slug: "aether-protocol-modpack",
        title: "Aether Protocol",
        category: "modpacks",
        categoryLabel: "Modpack",
        version: "NeoForge 1.20.4",
        status: "Disponible",
        meta: "185 Mods • Quêtes",
        accent: "violet",
        description: "Modpack sci-fi dark orienté ingénierie lourde, réacteurs orbitaux, magie runique et arbre de progression entièrement scénarisé.",
        image: "https://c4.wallpaperflare.com/wallpaper/409/399/588/fantasy-art-dark-fantasy-game-of-thrones-the-night-king-wallpaper-preview.jpg",
    },
    {
        id: "MAP-03",
        slug: "citadel-of-ash",
        title: "Citadel of Ash",
        category: "maps",
        categoryLabel: "Map",
        version: "1.20.4 — 1.21",
        status: "Disponible",
        meta: "4000 × 4000 • Aventure",
        accent: "emerald",
        description: "Monde ouvert médiéval sombre sculpté bloc par bloc avec donjons souterrains, boss scriptés et architecture monumentale.",
        image: "https://c4.wallpaperflare.com/wallpaper/757/216/assassin-s-creed-rogue-artwork-featuring-hooded-assassin-and-mountain-fortress-wallpaper-preview.jpg",
    },
    {
        id: "DTP-04",
        slug: "abyssal-worldgen",
        title: "Abyssal WorldGen+",
        category: "datapacks",
        categoryLabel: "Datapack",
        version: "Vanilla 1.21+",
        status: "Disponible",
        meta: "24 Biomes • Sans Mod",
        accent: "cyan",
        description: "Génération de terrain procédurale 100% vanilla ajoutant falaises basaltiques, ruines antiques et cavernes bioluminescentes.",
        image: "https://c4.wallpaperflare.com/wallpaper/409/399/588/fantasy-art-dark-fantasy-game-of-thrones-the-night-king-wallpaper-preview.jpg",
    },
    {
        id: "SRV-05",
        slug: "bluereforge-network",
        title: "BlueReforge Network",
        category: "servers",
        categoryLabel: "Serveur",
        version: "1.7.10 — 1.21",
        status: "En ligne",
        meta: "Multi-Région • 20 TPS",
        accent: "violet",
        description: "Infrastructure officielle hébergeant nos arènes PvP classiques, mini-jeux originaux et instances survie moddées à faible latence.",
        image: "https://c4.wallpaperflare.com/wallpaper/757/216/assassin-s-creed-rogue-artwork-featuring-hooded-assassin-and-mountain-fortress-wallpaper-preview.jpg",
    },
    {
        id: "MOD-06",
        slug: "obsidian-hud-tactical",
        title: "Obsidian HUD & Telemetry",
        category: "mods",
        categoryLabel: "Mod",
        version: "Fabric 1.20 — 1.21",
        status: "Disponible",
        meta: "Client • FPS Boost",
        accent: "cyan",
        description: "Interface tactique minimaliste avec keystrokes, compteur CPS, état des armures, mini-carte vectorielle et moniteur réseau.",
        image: "https://c4.wallpaperflare.com/wallpaper/409/399/588/fantasy-art-dark-fantasy-game-of-thrones-the-night-king-wallpaper-preview.jpg",
    },
    {
        id: "PCK-07",
        slug: "ironclad-hardcore-pack",
        title: "Ironclad Survival",
        category: "modpacks",
        categoryLabel: "Modpack",
        version: "Fabric 1.21",
        status: "Bêta",
        meta: "120 Mods • Coop",
        accent: "emerald",
        description: "Expérience de survie exigeante avec saisons dynamiques, IA hostile avancée, forge d'alliages et équilibrage multijoueur.",
        image: "https://c4.wallpaperflare.com/wallpaper/757/216/assassin-s-creed-rogue-artwork-featuring-hooded-assassin-and-mountain-fortress-wallpaper-preview.jpg",
    },
    {
        id: "MAP-08",
        slug: "helios-orbital-arena",
        title: "Helios Orbital Station",
        category: "maps",
        categoryLabel: "Map",
        version: "1.8.9 — 1.21",
        status: "Disponible",
        meta: "Arène PvP • 32v32",
        accent: "violet",
        description: "Complexe spatial symétrique conçu pour les tournois compétitifs avec lignes de vue calibrées et zones de capture verticales.",
        image: "https://c4.wallpaperflare.com/wallpaper/409/399/588/fantasy-art-dark-fantasy-game-of-thrones-the-night-king-wallpaper-preview.jpg",
    },
    {
        id: "DTP-09",
        slug: "chronicle-boss-engine",
        title: "Chronicle Boss Engine",
        category: "datapacks",
        categoryLabel: "Datapack",
        version: "Vanilla 1.20.4+",
        status: "Disponible",
        meta: "12 Boss • Loot Tables",
        accent: "emerald",
        description: "Ajoute douze gardiens à phases multiples, attaques télégraphiées et reliques uniques directement sur serveur vanilla.",
        image: "https://c4.wallpaperflare.com/wallpaper/757/216/assassin-s-creed-rogue-artwork-featuring-hooded-assassin-and-mountain-fortress-wallpaper-preview.jpg",
    },
    {
        id: "SRV-10",
        slug: "legacy-pvp-cluster",
        title: "Legacy PvP Cluster",
        category: "servers",
        categoryLabel: "Serveur",
        version: "1.7.10 — 1.8.9",
        status: "En ligne",
        meta: "Duels & UHC Classés",
        accent: "cyan",
        description: "Serveur compétitif dédié aux mécaniques PvP 1.7/1.8 refurbishées avec knockback sur mesure et matchmaking instantané.",
        image: "https://c4.wallpaperflare.com/wallpaper/409/399/588/fantasy-art-dark-fantasy-game-of-thrones-the-night-king-wallpaper-preview.jpg",
    },
    {
        id: "MOD-11",
        slug: "forge-architekt-tools",
        title: "Architekt World Tools",
        category: "mods",
        categoryLabel: "Mod",
        version: "Fabric / NeoForge",
        status: "Disponible",
        meta: "Créatif • Builders",
        accent: "violet",
        description: "Suite d'outils de terraforming temps réel, pinceaux procéduraux et export de schémas haute vitesse pour créateurs de maps.",
        image: "https://c4.wallpaperflare.com/wallpaper/757/216/assassin-s-creed-rogue-artwork-featuring-hooded-assassin-and-mountain-fortress-wallpaper-preview.jpg",
    },
    {
        id: "MAP-12",
        slug: "valkyrie-sky-islands",
        title: "Valkyrie Archipelago",
        category: "maps",
        categoryLabel: "Map",
        version: "1.16.5 — 1.21",
        status: "Disponible",
        meta: "Lobby & Mini-Jeux",
        accent: "emerald",
        description: "Archipel flottant gothique-futuriste prêt à déployer comme hub principal de serveur avec zones secrètes et parkour intégré.",
        image: "https://c4.wallpaperflare.com/wallpaper/409/399/588/fantasy-art-dark-fantasy-game-of-thrones-the-night-king-wallpaper-preview.jpg",
    },
];

const CATEGORY_TABS: { key: MinecraftCategory; label: string }[] = [
    { key: "all", label: "Tout" },
    { key: "mods", label: "Mods" },
    { key: "modpacks", label: "Modpacks" },
    { key: "maps", label: "Maps" },
    { key: "datapacks", label: "Datapacks" },
    { key: "servers", label: "Serveurs" },
];

const ACCENT_STYLES: Record<
    MinecraftEntry["accent"],
    { badge: string; borderHover: string; glow: string }
> = {
    cyan: {
        badge: "border-cyan-400/40 bg-cyan-400/10 text-cyan-300",
        borderHover: "hover:border-cyan-400/60",
        glow: "from-cyan-500/15",
    },
    emerald: {
        badge: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
        borderHover: "hover:border-emerald-400/60",
        glow: "from-emerald-500/15",
    },
    violet: {
        badge: "border-violet-400/40 bg-violet-400/10 text-violet-300",
        borderHover: "hover:border-violet-400/60",
        glow: "from-violet-500/15",
    },
};

export default function Minecraft() {
    const { scrollTo } = useLenis();
    const [activeCategory, setActiveCategory] = useState<MinecraftCategory>("all");
    const [currentPage, setCurrentPage] = useState(1);
    const [copied, setCopied] = useState(false);

    const filteredItems = useMemo(() => {
        if (activeCategory === "all") return MINECRAFT_ITEMS;
        return MINECRAFT_ITEMS.filter((item) => item.category === activeCategory);
    }, [activeCategory]);

    const totalPages = Math.max(1, Math.ceil(filteredItems.length / ITEMS_PER_PAGE));
    const safePage = Math.min(currentPage, totalPages);

    // Strictly capped at 9 cards (3x3 grid)
    const paginatedItems = useMemo(() => {
        const start = (safePage - 1) * ITEMS_PER_PAGE;
        return filteredItems.slice(start, start + ITEMS_PER_PAGE);
    }, [filteredItems, safePage]);

    const handleCategoryChange = (category: MinecraftCategory) => {
        setActiveCategory(category);
        setCurrentPage(1);
    };

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
        scrollTo("#minecraft-catalog", { offset: -96 });
    };

    const handleCopyIp = async () => {
        try {
            await navigator.clipboard.writeText(SERVER_IP);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            setCopied(false);
        }
    };

    return (
        <div className="relative overflow-hidden bg-zinc-950 text-foreground">
            {/* Ambient Sci-Fi Grid & Radial Glows */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_12%,rgba(34,211,238,0.12),transparent_40%),radial-gradient(circle_at_82%_24%,rgba(139,92,246,0.12),transparent_42%),radial-gradient(circle_at_50%_80%,rgba(16,185,129,0.08),transparent_45%)]"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-size-[64px_64px] mask-[radial-gradient(ellipse_at_center,black_45%,transparent_90%)]"
            />

            {/* Hero Section */}
            <section
                id="hero"
                className="relative mx-auto max-w-400 px-4 sm:px-6 lg:px-10 pt-32 pb-16 lg:pt-40 lg:pb-24"
            >
                <div className="grid gap-10 lg:grid-cols-[1.25fr_0.75fr] lg:items-end">
                    <div>
                        <div className="inline-flex items-center gap-2.5 border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs uppercase tracking-[0.26em] text-cyan-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            Studio Minecraft • Mods • Modpacks • Maps • Datapacks • Serveurs
                        </div>

                        <h1 className="mt-5 text-4xl sm:text-6xl lg:text-7xl font-semibold tracking-tight leading-[1.04]">
                            Créations Minecraft{" "}
                            <span className="bg-linear-to-r from-cyan-300 via-foreground to-violet-400 bg-clip-text text-transparent">
                                forgées
                            </span>{" "}
                            sur mesure.
                        </h1>

                        <p className="mt-5 max-w-2xl text-sm sm:text-base text-zinc-400 leading-relaxed">
                            BlueReforge Studios conçoit des mods haute performance, des modpacks scénarisés,
                            des maps monumentales, des datapacks vanilla avancés et des serveurs multijoueurs calibrés.
                        </p>

                        {/* Action Bar + Server IP Copy */}
                        <div className="mt-8 flex flex-wrap items-center gap-3">
                            <Button
                                asLink
                                href="#minecraft-catalog"
                                variant="outline"
                                size="lg"
                                hasAnimation
                                wipeClassName="bg-foreground"
                                activeTextClassName="text-zinc-950"
                                rightIcon={<Sparkles size={16} />}
                            >
                                Explorer le catalogue
                            </Button>

                            <button
                                type="button"
                                onClick={handleCopyIp}
                                className="inline-flex items-center gap-3 border border-foreground/20 bg-zinc-900/80 px-4 py-2 text-sm text-foreground transition-colors hover:border-cyan-400/60 cursor-pointer"
                            >
                                <span className="font-mono tracking-wider text-cyan-300">{SERVER_IP}</span>
                                <span className="inline-flex items-center gap-1 text-xs uppercase tracking-widest text-zinc-400">
                                    {copied ? (
                                        <>
                                            <Check size={14} className="text-emerald-400" />
                                            Copié
                                        </>
                                    ) : (
                                        <>
                                            <Copy size={14} />
                                            Serveur
                                        </>
                                    )}
                                </span>
                            </button>
                        </div>
                    </div>

                    {/* Studio Craft Pillars Telemetry Panel */}
                    <div className="border border-foreground/15 bg-zinc-900/65 backdrop-blur-md p-6">
                        <div className="flex items-center justify-between border-b border-foreground/10 pb-3 text-xs uppercase tracking-[0.22em] text-zinc-400">
                            <span>Écosystème Studio</span>
                            <span className="text-emerald-400">● 5 Pôles Actifs</span>
                        </div>

                        <div className="mt-5 grid grid-cols-2 gap-4">
                            <div className="border border-foreground/10 bg-zinc-950/80 p-3.5">
                                <div className="flex items-center gap-2 text-xs text-zinc-400">
                                    <Cpu size={14} className="text-cyan-400" />
                                    Mods &amp; Modpacks
                                </div>
                                <p className="mt-1.5 text-xl font-semibold tracking-tight text-foreground">
                                    Fabric <span className="text-xs font-normal text-cyan-300">/ NeoForge</span>
                                </p>
                            </div>

                            <div className="border border-foreground/10 bg-zinc-950/80 p-3.5">
                                <div className="flex items-center gap-2 text-xs text-zinc-400">
                                    Maps Sur Mesure
                                </div>
                                <p className="mt-1.5 text-xl font-semibold tracking-tight text-foreground">
                                    Aventure <span className="text-xs font-normal text-emerald-300">&amp; PvP</span>
                                </p>
                            </div>

                            <div className="border border-foreground/10 bg-zinc-950/80 p-3.5">
                                <div className="flex items-center gap-2 text-xs text-zinc-400">
                                    <FileCode2 size={14} className="text-violet-400" />
                                    Datapacks
                                </div>
                                <p className="mt-1.5 text-xl font-semibold tracking-tight text-foreground">
                                    100% <span className="text-xs font-normal text-violet-300">Vanilla+</span>
                                </p>
                            </div>

                            <div className="border border-foreground/10 bg-zinc-950/80 p-3.5">
                                <div className="flex items-center gap-2 text-xs text-zinc-400">
                                    <Server size={14} className="text-cyan-400" />
                                    Serveurs
                                </div>
                                <p className="mt-1.5 text-xl font-semibold tracking-tight text-foreground">
                                    1.7 — 1.21 <span className="text-xs font-normal text-cyan-300">20 TPS</span>
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 3x3 Max Cards Catalog + Pagination */}
            <section
                id="minecraft-catalog"
                className="relative mx-auto max-w-400 px-4 sm:px-6 lg:px-10 pb-24"
            >
                {/* Header & Category Filter */}
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-foreground/12 pb-6">
                    <div>
                        <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">
                            Productions &amp; Infrastructures
                        </p>
                        <h2 className="mt-2 text-2xl sm:text-4xl font-semibold tracking-tight">
                            Catalogue Minecraft
                        </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {CATEGORY_TABS.map((tab) => {
                            const isActive = activeCategory === tab.key;
                            return (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => handleCategoryChange(tab.key)}
                                    className={`px-3.5 py-1.5 text-xs uppercase tracking-[0.18em] border transition-colors cursor-pointer ${
                                        isActive
                                            ? "border-cyan-400 bg-cyan-400/15 text-cyan-300"
                                            : "border-foreground/15 bg-zinc-900/60 text-zinc-400 hover:border-foreground/35 hover:text-foreground"
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* 3-Column Grid (Strictly <= 9 Cards) */}
                <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {paginatedItems.map((item) => {
                        const accent = ACCENT_STYLES[item.accent];
                        return (
                            <article
                                key={item.id}
                                className={`group relative flex flex-col justify-between overflow-hidden border border-foreground/12 bg-zinc-900/60 transition-colors duration-200 ${accent.borderHover}`}
                            >
                                {/* Top Visual Banner */}
                                <div>
                                    <div className="relative h-48 w-full overflow-hidden bg-zinc-950">
                                        <img
                                            src={item.image}
                                            alt={item.title}
                                            loading="lazy"
                                            className="h-full w-full object-cover opacity-80 transition-transform duration-500 ease-out group-hover:scale-105 group-hover:opacity-95"
                                        />
                                        <div
                                            aria-hidden="true"
                                            className="absolute inset-0 bg-linear-to-t from-zinc-950 via-zinc-950/35 to-transparent"
                                        />
                                        <div
                                            aria-hidden="true"
                                            className={`absolute inset-0 bg-linear-to-br ${accent.glow} to-transparent opacity-70`}
                                        />

                                        {/* Top Badges */}
                                        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                                            <span
                                                className={`border px-2.5 py-0.5 text-[11px] uppercase tracking-widest backdrop-blur-sm ${accent.badge}`}
                                            >
                                                {item.categoryLabel}
                                            </span>
                                            <span className="border border-foreground/15 bg-zinc-950/85 px-2 py-0.5 font-mono text-[11px] text-zinc-300">
                                                {item.id}
                                            </span>
                                        </div>

                                        {/* Bottom Metadata Strip */}
                                        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-zinc-300">
                                            <span className="font-mono text-[11px] text-zinc-400">
                                                {item.version}
                                            </span>
                                            <span className="inline-flex items-center gap-1.5 text-[11px] text-foreground/90">
                                                <Package size={12} className="text-cyan-300" />
                                                {item.meta}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Card Body */}
                                    <div className="p-5">
                                        <div className="flex items-center justify-between gap-2">
                                            <h3 className="text-lg font-medium tracking-tight text-foreground group-hover:text-cyan-200 transition-colors">
                                                {item.title}
                                            </h3>
                                            <span className="text-[11px] uppercase tracking-wider text-emerald-400">
                                                {item.status}
                                            </span>
                                        </div>

                                        <p className="mt-2.5 text-sm text-zinc-400 leading-relaxed">
                                            {item.description}
                                        </p>
                                    </div>
                                </div>

                                {/* Card Footer Action */}
                                <div className="border-t border-foreground/10 px-5 py-3.5 flex items-center justify-between">
                                    <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-zinc-500">
                                        <Layers size={12} className="text-zinc-500" />
                                        {item.categoryLabel}
                                    </span>
                                    <Link
                                        href={`/minecraft/${item.slug}`}
                                        pageLabel={item.title}
                                        className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-widest text-foreground hover:text-cyan-300 transition-colors"
                                    >
                                        Découvrir
                                        <ArrowUpRight
                                            size={14}
                                            className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                        />
                                    </Link>
                                </div>
                            </article>
                        );
                    })}
                </div>

                {/* Pagination Component (Triggers automatically when filteredItems.length > 9) */}
                <Pagination
                    className="mt-10"
                    currentPage={safePage}
                    totalPages={totalPages}
                    totalItems={filteredItems.length}
                    itemsPerPage={ITEMS_PER_PAGE}
                    onPageChange={handlePageChange}
                />
            </section>
        </div>
    );
}