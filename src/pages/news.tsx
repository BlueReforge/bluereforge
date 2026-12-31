"use client";

import { useMemo, useState } from "react";
import {ArrowUpRight, Calendar, Clock, Cpu, Flame, Newspaper, Radio, Sparkles, Terminal,} from "lucide-react";
import { Button } from "../../components/button.tsx";
import { Link } from "../../lib/navigation.tsx";
import { Pagination } from "../../components/pagination.tsx";
import { useLenis } from "../../lib/smoothScrollProvider.tsx";

type NewsCategory = "all" | "studio" | "minecraft" | "patch" | "devlog";

interface NewsEntry {
    id: string;
    slug: string;
    title: string;
    category: Exclude<NewsCategory, "all">;
    categoryLabel: string;
    date: string;
    readTime: string;
    tag: string;
    accent: "cyan" | "emerald" | "violet";
    excerpt: string;
    image: string;
    featured?: boolean;
}

const ITEMS_PER_PAGE = 9; // Strict 3x3 maximum per page

const NEWS_ITEMS: NewsEntry[] = [
    {
        id: "LOG-12",
        slug: "bluereforge-2026-roadmap",
        title: "Feuille de route 2026 : nouvelle architecture réseau et créations originales",
        category: "studio",
        categoryLabel: "Annonce Studio",
        date: "20 Déc. 2026",
        readTime: "4 min",
        tag: "À la une",
        accent: "cyan",
        featured: true,
        excerpt: "Déploiement de notre nouveau cluster multi-région à faible latence, sortie prochaine du modpack Aether Protocol et ouverture des candidatures créateurs.",
        image: "https://c4.wallpaperflare.com/wallpaper/409/399/588/fantasy-art-dark-fantasy-game-of-thrones-the-night-king-wallpaper-preview.jpg",
    },
    {
        id: "LOG-11",
        slug: "aether-protocol-1-2-update",
        title: "Aether Protocol v1.2 : réacteurs orbitaux et chapitre III des quêtes",
        category: "minecraft",
        categoryLabel: "Minecraft",
        date: "14 Déc. 2026",
        readTime: "5 min",
        tag: "Modpack",
        accent: "violet",
        excerpt: "Ajout de douze machines multiblocs, refonte de l'arbre technologique spatial et optimisation majeure de la mémoire serveur sous NeoForge.",
        image: "https://c4.wallpaperflare.com/wallpaper/757/216/assassin-s-creed-rogue-artwork-featuring-hooded-assassin-and-mountain-fortress-wallpaper-preview.jpg",
    },
    {
        id: "LOG-10",
        slug: "reforge-combat-core-patch-2-4",
        title: "Patch 2.4 — Calibrage du knockback 1.7/1.8 et réduction du délai d'impact",
        category: "patch",
        categoryLabel: "Notes de Patch",
        date: "08 Déc. 2026",
        readTime: "3 min",
        tag: "PvP & Serveurs",
        accent: "emerald",
        excerpt: "Synchronisation des ticks de mêlée sur l'ensemble des arènes Legacy PvP et correction des désynchronisations de projectiles à haute vitesse.",
        image: "https://c4.wallpaperflare.com/wallpaper/409/399/588/fantasy-art-dark-fantasy-game-of-thrones-the-night-king-wallpaper-preview.jpg",
    },
    {
        id: "LOG-09",
        slug: "devlog-procedural-basalt-biomes",
        title: "Devlog #09 : sculpter des falaises basaltiques 100% vanilla avec Abyssal WorldGen+",
        category: "devlog",
        categoryLabel: "Devlog",
        date: "01 Déc. 2026",
        readTime: "6 min",
        tag: "Datapack",
        accent: "cyan",
        excerpt: "Plongée technique dans nos fonctions de densité JSON, le placement déterministe des ruines antiques et le budget de génération par chunk.",
        image: "https://c4.wallpaperflare.com/wallpaper/757/216/assassin-s-creed-rogue-artwork-featuring-hooded-assassin-and-mountain-fortress-wallpaper-preview.jpg",
    },
    {
        id: "LOG-08",
        slug: "citadel-of-ash-release",
        title: "Sortie officielle de Citadel of Ash : 16 km² d'exploration médiévale sombre",
        category: "minecraft",
        categoryLabel: "Minecraft",
        date: "23 Nov. 2026",
        readTime: "4 min",
        tag: "Map Aventure",
        accent: "emerald",
        excerpt: "Après huit mois de terraforming et de scripting, notre carte monumentale est désormais disponible avec bande-son ambiante et boss scriptés.",
        image: "https://c4.wallpaperflare.com/wallpaper/409/399/588/fantasy-art-dark-fantasy-game-of-thrones-the-night-king-wallpaper-preview.jpg",
    },
    {
        id: "LOG-07",
        slug: "obsidian-hud-fabric-1-21",
        title: "Obsidian HUD passe en 1.21 avec télémétrie réseau et profils exportables",
        category: "patch",
        categoryLabel: "Notes de Patch",
        date: "15 Nov. 2026",
        readTime: "2 min",
        tag: "Mod Client",
        accent: "violet",
        excerpt: "Nouveau module de latence en temps réel, rendu vectoriel sans perte de FPS et partage instantané des configurations d'interface.",
        image: "https://c4.wallpaperflare.com/wallpaper/757/216/assassin-s-creed-rogue-artwork-featuring-hooded-assassin-and-mountain-fortress-wallpaper-preview.jpg",
    },
    {
        id: "LOG-06",
        slug: "devlog-zero-downtime-lobbies",
        title: "Devlog #08 : provisionnement dynamique des lobbys et nettoyage automatique",
        category: "devlog",
        categoryLabel: "Devlog",
        date: "06 Nov. 2026",
        readTime: "7 min",
        tag: "Infrastructure",
        accent: "cyan",
        excerpt: "Comment notre proxy orchestre l'ouverture des instances à la demande et libère les conteneurs vides en moins de trois secondes.",
        image: "https://c4.wallpaperflare.com/wallpaper/409/399/588/fantasy-art-dark-fantasy-game-of-thrones-the-night-king-wallpaper-preview.jpg",
    },
    {
        id: "LOG-05",
        slug: "chronicle-boss-engine-v2",
        title: "Chronicle Boss Engine v2 : douze gardiens à phases multiples sans aucun mod",
        category: "minecraft",
        categoryLabel: "Minecraft",
        date: "28 Oct. 2026",
        readTime: "4 min",
        tag: "Datapack",
        accent: "emerald",
        excerpt: "Nouvelles arènes dynamiques, attaques télégraphiées par particules et tables de butin configurables pour serveurs survie et RPG.",
        image: "https://c4.wallpaperflare.com/wallpaper/757/216/assassin-s-creed-rogue-artwork-featuring-hooded-assassin-and-mountain-fortress-wallpaper-preview.jpg",
    },
    {
        id: "LOG-04",
        slug: "studio-visual-identity-reforge",
        title: "Refonte de l'identité BlueReforge Studios et lancement du portail web",
        category: "studio",
        categoryLabel: "Annonce Studio",
        date: "19 Oct. 2026",
        readTime: "3 min",
        tag: "Studio",
        accent: "violet",
        excerpt: "Présentation de notre nouvelle direction artistique sombre, de l'espace de support centralisé et des prochaines sorties communautaires.",
        image: "https://c4.wallpaperflare.com/wallpaper/409/399/588/fantasy-art-dark-fantasy-game-of-thrones-the-night-king-wallpaper-preview.jpg",
    },
    {
        id: "LOG-03",
        slug: "helios-orbital-tournament-season",
        title: "Tournoi d'ouverture sur Helios Orbital Station : inscriptions et format 32v32",
        category: "minecraft",
        categoryLabel: "Minecraft",
        date: "10 Oct. 2026",
        readTime: "3 min",
        tag: "Événement",
        accent: "cyan",
        excerpt: "Affrontez les meilleures escouades sur notre complexe spatial symétrique avec récompenses cosmétiques exclusives de Saison I.",
        image: "https://c4.wallpaperflare.com/wallpaper/757/216/assassin-s-creed-rogue-artwork-featuring-hooded-assassin-and-mountain-fortress-wallpaper-preview.jpg",
    },
    {
        id: "LOG-02",
        slug: "architekt-world-tools-patch",
        title: "Patch 1.9 — Pinceaux d'érosion hydraulique dans Architekt World Tools",
        category: "patch",
        categoryLabel: "Notes de Patch",
        date: "02 Oct. 2026",
        readTime: "4 min",
        tag: "Outils Builders",
        accent: "emerald",
        excerpt: "Accélération de 40% sur les sélections massives et ajout d'un aperçu filaire instantané avant application sur le terrain.",
        image: "https://c4.wallpaperflare.com/wallpaper/409/399/588/fantasy-art-dark-fantasy-game-of-thrones-the-night-king-wallpaper-preview.jpg",
    },
    {
        id: "LOG-01",
        slug: "devlog-lighting-dark-fantasy-worlds",
        title: "Devlog #07 : direction artistique et gestion des contrastes dans nos mondes sombres",
        category: "devlog",
        categoryLabel: "Devlog",
        date: "21 Sept. 2026",
        readTime: "5 min",
        tag: "Direction Art",
        accent: "violet",
        excerpt: "Retour sur nos palettes de matériaux, l'équilibre entre pierre obsidienne et lueurs cyan, et la lisibilité en combat nocturne.",
        image: "https://c4.wallpaperflare.com/wallpaper/757/216/assassin-s-creed-rogue-artwork-featuring-hooded-assassin-and-mountain-fortress-wallpaper-preview.jpg",
    },
];

const CATEGORY_TABS: { key: NewsCategory; label: string }[] = [
    { key: "all", label: "Toutes les actus" },
    { key: "studio", label: "Studio" },
    { key: "minecraft", label: "Minecraft" },
    { key: "patch", label: "Notes de Patch" },
    { key: "devlog", label: "Devlogs" },
];

const ACCENT_STYLES: Record<
    NewsEntry["accent"],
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

export default function News() {
    const { scrollTo } = useLenis();
    const [activeCategory, setActiveCategory] = useState<NewsCategory>("all");
    const [currentPage, setCurrentPage] = useState(1);

    const featuredPost = useMemo(
        () => NEWS_ITEMS.find((item) => item.featured) ?? NEWS_ITEMS[0],
        []
    );

    const filteredItems = useMemo(() => {
        if (activeCategory === "all") return NEWS_ITEMS;
        return NEWS_ITEMS.filter((item) => item.category === activeCategory);
    }, [activeCategory]);

    const totalPages = Math.max(1, Math.ceil(filteredItems.length / ITEMS_PER_PAGE));
    const safePage = Math.min(currentPage, totalPages);

    // Strictly capped at 9 cards (3x3 grid)
    const paginatedItems = useMemo(() => {
        const start = (safePage - 1) * ITEMS_PER_PAGE;
        return filteredItems.slice(start, start + ITEMS_PER_PAGE);
    }, [filteredItems, safePage]);

    const handleCategoryChange = (category: NewsCategory) => {
        setActiveCategory(category);
        setCurrentPage(1);
    };

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
        scrollTo("#news-archive", { offset: -96 });
    };

    return (
        <div className="relative overflow-hidden bg-zinc-950 text-foreground">
            {/* Ambient Sci-Fi Grid & Radial Glows */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_10%,rgba(34,211,238,0.12),transparent_40%),radial-gradient(circle_at_85%_20%,rgba(139,92,246,0.12),transparent_42%),radial-gradient(circle_at_50%_82%,rgba(16,185,129,0.08),transparent_45%)]"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-size-[64px_64px] mask-[radial-gradient(ellipse_at_center,black_45%,transparent_90%)]"
            />

            {/* Hero + Featured Dispatch */}
            <section
                id="hero"
                className="relative mx-auto max-w-400 px-4 sm:px-6 lg:px-10 pt-32 pb-16 lg:pt-40 lg:pb-20"
            >
                {/* Top Header */}
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                    <div>
                        <div className="inline-flex items-center gap-2.5 border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs uppercase tracking-[0.26em] text-cyan-300">
                            <Radio size={13} className="text-cyan-300 animate-pulse" />
                            Transmissions • Nouveautés &amp; Devlogs
                        </div>

                        <h1 className="mt-5 text-4xl sm:text-6xl lg:text-7xl font-semibold tracking-tight leading-[1.04]">
                            Journal de{" "}
                            <span className="bg-linear-to-r from-cyan-300 via-foreground to-violet-400 bg-clip-text text-transparent">
                                bord
                            </span>{" "}
                            du studio.
                        </h1>
                    </div>

                    <p className="max-w-md text-sm sm:text-base text-zinc-400 leading-relaxed">
                        Suivez l&apos;évolution de nos mods, modpacks, maps, datapacks et infrastructures
                        serveurs à travers nos notes de mise à jour et carnets techniques.
                    </p>
                </div>

                {/* Featured Story Dossier */}
                <article className="mt-10 group grid overflow-hidden border border-foreground/15 bg-zinc-900/65 backdrop-blur-md lg:grid-cols-[1.15fr_0.85fr] transition-colors hover:border-cyan-400/50">
                    <div className="relative min-h-64 sm:min-h-80 overflow-hidden bg-zinc-950">
                        <img
                            src={featuredPost.image}
                            alt={featuredPost.title}
                            className="h-full w-full object-cover opacity-85 transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                        <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-linear-to-t from-zinc-950 via-zinc-950/30 to-transparent lg:bg-linear-to-r lg:from-transparent lg:via-zinc-950/20 lg:to-zinc-900/90"
                        />
                        <div className="absolute top-4 left-4 flex items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 border border-cyan-400/50 bg-zinc-950/85 px-3 py-1 text-[11px] uppercase tracking-widest text-cyan-300 backdrop-blur-sm">
                                <Flame size={12} />
                                {featuredPost.tag}
                            </span>
                            <span className="border border-foreground/15 bg-zinc-950/85 px-2.5 py-1 font-mono text-[11px] text-zinc-300">
                                {featuredPost.id}
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-col justify-between p-6 sm:p-8 lg:p-10">
                        <div>
                            <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.2em] text-zinc-400">
                                <span className="text-cyan-300">{featuredPost.categoryLabel}</span>
                                <span>•</span>
                                <span className="inline-flex items-center gap-1.5">
                                    <Calendar size={13} />
                                    {featuredPost.date}
                                </span>
                                <span>•</span>
                                <span className="inline-flex items-center gap-1.5">
                                    <Clock size={13} />
                                    {featuredPost.readTime}
                                </span>
                            </div>

                            <h2 className="mt-4 text-2xl sm:text-3xl font-semibold tracking-tight leading-snug text-foreground group-hover:text-cyan-200 transition-colors">
                                {featuredPost.title}
                            </h2>

                            <p className="mt-4 text-sm sm:text-base text-zinc-400 leading-relaxed">
                                {featuredPost.excerpt}
                            </p>
                        </div>

                        <div className="mt-8 pt-5 border-t border-foreground/10 flex items-center justify-between gap-4">
                            <span className="inline-flex items-center gap-2 text-xs font-mono text-zinc-400">
                                <Terminal size={14} className="text-violet-400" />
                                CANAL OFFICIEL BLUEREFORGE
                            </span>

                            <Button
                                asLink
                                href={`/news/${featuredPost.slug}`}
                                variant="outline"
                                size="md"
                                hasAnimation
                                wipeClassName="bg-foreground"
                                activeTextClassName="text-zinc-950"
                                rightIcon={<ArrowUpRight size={16} />}
                            >
                                Lire l&apos;article
                            </Button>
                        </div>
                    </div>
                </article>
            </section>

            {/* 3x3 Max News Archive Grid + Pagination */}
            <section
                id="news-archive"
                className="relative mx-auto max-w-400 px-4 sm:px-6 lg:px-10 pb-24"
            >
                {/* Filter Bar */}
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-foreground/12 pb-6">
                    <div>
                        <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">
                            Archives &amp; Publications
                        </p>
                        <h2 className="mt-2 text-2xl sm:text-4xl font-semibold tracking-tight">
                            Dernières Nouveautés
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
                                <div>
                                    {/* Card Thumbnail */}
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

                                        {/* Bottom Date & Read Time */}
                                        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[11px] text-zinc-300">
                                            <span className="inline-flex items-center gap-1.5 text-zinc-300">
                                                <Calendar size={12} className="text-cyan-300" />
                                                {item.date}
                                            </span>
                                            <span className="inline-flex items-center gap-1 font-mono text-zinc-400">
                                                <Clock size={12} />
                                                {item.readTime}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Card Content */}
                                    <div className="p-5">
                                        <div className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-zinc-400">
                                            <Sparkles size={12} className="text-cyan-400" />
                                            <span>{item.tag}</span>
                                        </div>

                                        <h3 className="mt-2 text-lg font-medium tracking-tight leading-snug text-foreground group-hover:text-cyan-200 transition-colors">
                                            {item.title}
                                        </h3>

                                        <p className="mt-2.5 text-sm text-zinc-400 leading-relaxed">
                                            {item.excerpt}
                                        </p>
                                    </div>
                                </div>

                                {/* Card Footer */}
                                <div className="border-t border-foreground/10 px-5 py-3.5 flex items-center justify-between">
                                    <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-zinc-500">
                                        {item.category === "devlog" ? (
                                            <Cpu size={12} />
                                        ) : (
                                            <Newspaper size={12} />
                                        )}
                                        {item.tag}
                                    </span>

                                    <Link
                                        href={`/news/${item.slug}`}
                                        pageLabel={item.title}
                                        className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-widest text-foreground hover:text-cyan-300 transition-colors"
                                    >
                                        Lire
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