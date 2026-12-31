"use client";

import { useMemo, useState } from "react";
import {ArrowUpRight, Compass, Cpu, Gamepad2, Monitor, Shield, Sparkles, Swords, Users,} from "lucide-react";
import { Button } from "../../components/button.tsx";
import { Link } from "../../lib/navigation.tsx";
import { Pagination } from "../../components/pagination.tsx";
import { useLenis } from "../../lib/smoothScrollProvider.tsx";

type GameCategory = "all" | "action" | "strategy" | "narrative" | "multiplayer";

interface GameEntry {
    id: string;
    slug: string;
    title: string;
    category: Exclude<GameCategory, "all">;
    categoryLabel: string;
    releaseStatus: "Disponible" | "Accès Anticipé" | "En Développement" | "Bêta Fermée";
    platforms: string;
    mode: string;
    accent: "cyan" | "emerald" | "violet";
    description: string;
    image: string;
    featured?: boolean;
}

const ITEMS_PER_PAGE = 9; // Strict 3x3 maximum per page

const GAME_ITEMS: GameEntry[] = [
    {
        id: "BRG-01",
        slug: "ashen-dawn",
        title: "Ashen Dawn",
        category: "action",
        categoryLabel: "Action-RPG",
        releaseStatus: "Disponible",
        platforms: "PC • Consoles",
        mode: "Solo / Coop 1–3",
        accent: "cyan",
        featured: true,
        description: "Explorez un archipel ravagé par une éclipse perpétuelle. Combat exigeant à l'arme blanche, forge d'artefacts et citadelles interconnectées.",
        image: "https://c4.wallpaperflare.com/wallpaper/409/399/588/fantasy-art-dark-fantasy-game-of-thrones-the-night-king-wallpaper-preview.jpg",
    },
    {
        id: "BRG-02",
        slug: "the-lost-archive",
        title: "The Lost Archive",
        category: "narrative",
        categoryLabel: "Narratif",
        releaseStatus: "Disponible",
        platforms: "PC",
        mode: "Solo",
        accent: "violet",
        description: "Enquête atmosphérique au cœur d'un complexe souterrain abandonné où chaque enregistrement audio reconstruit la chute d'une civilisation.",
        image: "https://c4.wallpaperflare.com/wallpaper/757/216/assassin-s-creed-rogue-artwork-featuring-hooded-assassin-and-mountain-fortress-wallpaper-preview.jpg",
    },
    {
        id: "BRG-03",
        slug: "bastion-protocol",
        title: "Bastion Protocol",
        category: "strategy",
        categoryLabel: "Stratégie",
        releaseStatus: "Accès Anticipé",
        platforms: "PC",
        mode: "Solo / JcJ 1v1",
        accent: "emerald",
        description: "Tactique au tour par tour dans une station orbitale en quarantaine. Gérez vos escouades, l'énergie des secteurs et les lignes de tir.",
        image: "https://c4.wallpaperflare.com/wallpaper/409/399/588/fantasy-art-dark-fantasy-game-of-thrones-the-night-king-wallpaper-preview.jpg",
    },
    {
        id: "BRG-04",
        slug: "vellum",
        title: "Vellum",
        category: "narrative",
        categoryLabel: "Exploration",
        releaseStatus: "Disponible",
        platforms: "PC • Mac",
        mode: "Solo",
        accent: "cyan",
        description: "Voyage contemplatif à travers des bibliothèques monolithiques flottant au-dessus d'une mer de brume, porté par une bande-son orchestrale sombre.",
        image: "https://c4.wallpaperflare.com/wallpaper/757/216/assassin-s-creed-rogue-artwork-featuring-hooded-assassin-and-mountain-fortress-wallpaper-preview.jpg",
    },
    {
        id: "BRG-05",
        slug: "iron-vanguard",
        title: "Iron Vanguard",
        category: "multiplayer",
        categoryLabel: "Multijoueur",
        releaseStatus: "Bêta Fermée",
        platforms: "PC",
        mode: "Escouades 5v5",
        accent: "violet",
        description: "Affrontements tactiques nerveux en arène fermée avec classes asymétriques, gadgets d'infiltration et destruction environnementale.",
        image: "https://c4.wallpaperflare.com/wallpaper/409/399/588/fantasy-art-dark-fantasy-game-of-thrones-the-night-king-wallpaper-preview.jpg",
    },
    {
        id: "BRG-06",
        slug: "eclipse-sovereign",
        title: "Eclipse Sovereign",
        category: "strategy",
        categoryLabel: "Stratégie",
        releaseStatus: "En Développement",
        platforms: "PC",
        mode: "4X / Campagne",
        accent: "emerald",
        description: "Grande stratégie dark fantasy : bâtissez votre ordre, forgez des alliances fragiles et défendez vos remparts face aux marées astrales.",
        image: "https://c4.wallpaperflare.com/wallpaper/757/216/assassin-s-creed-rogue-artwork-featuring-hooded-assassin-and-mountain-fortress-wallpaper-preview.jpg",
    },
    {
        id: "BRG-07",
        slug: "obsidian-blade",
        title: "Obsidian Blade",
        category: "action",
        categoryLabel: "Action",
        releaseStatus: "Disponible",
        platforms: "PC • Consoles",
        mode: "Solo",
        accent: "cyan",
        description: "Action-aventure à haute vitesse centrée sur la précision des contres, la verticalité des déplacements et des duels de boss mémorables.",
        image: "https://c4.wallpaperflare.com/wallpaper/409/399/588/fantasy-art-dark-fantasy-game-of-thrones-the-night-king-wallpaper-preview.jpg",
    },
    {
        id: "BRG-08",
        slug: "signal-zero",
        title: "Signal Zero",
        category: "multiplayer",
        categoryLabel: "Multijoueur",
        releaseStatus: "Accès Anticipé",
        platforms: "PC",
        mode: "Extraction 1–4",
        accent: "violet",
        description: "Incursion coopérative en zone hostile à visibilité réduite : récupérez des noyaux de données et extrayez votre équipe avant la tempête.",
        image: "https://c4.wallpaperflare.com/wallpaper/757/216/assassin-s-creed-rogue-artwork-featuring-hooded-assassin-and-mountain-fortress-wallpaper-preview.jpg",
    },
    {
        id: "BRG-09",
        slug: "nocturne-chronicles",
        title: "Nocturne Chronicles",
        category: "narrative",
        categoryLabel: "Narratif",
        releaseStatus: "En Développement",
        platforms: "PC • Consoles",
        mode: "Solo",
        accent: "emerald",
        description: "RPG narratif à embranchements dans une métropole gothique industrielle où chaque décision redéfinit l'équilibre des factions.",
        image: "https://c4.wallpaperflare.com/wallpaper/409/399/588/fantasy-art-dark-fantasy-game-of-thrones-the-night-king-wallpaper-preview.jpg",
    },
    {
        id: "BRG-10",
        slug: "steel-horizon",
        title: "Steel Horizon",
        category: "action",
        categoryLabel: "Action-RPG",
        releaseStatus: "En Développement",
        platforms: "PC",
        mode: "Solo / Coop",
        accent: "cyan",
        description: "Pilotez et personnalisez des armures lourdes modulaires à travers des terres glacées parsemées de reliques technologiques.",
        image: "https://c4.wallpaperflare.com/wallpaper/757/216/assassin-s-creed-rogue-artwork-featuring-hooded-assassin-and-mountain-fortress-wallpaper-preview.jpg",
    },
    {
        id: "BRG-11",
        slug: "aegis-command",
        title: "Aegis Command",
        category: "strategy",
        categoryLabel: "Stratégie",
        releaseStatus: "Disponible",
        platforms: "PC",
        mode: "Temps Réel",
        accent: "violet",
        description: "Commandement tactique en temps réel axé sur la reconnaissance, le positionnement défensif et la logistique de ravitaillement.",
        image: "https://c4.wallpaperflare.com/wallpaper/409/399/588/fantasy-art-dark-fantasy-game-of-thrones-the-night-king-wallpaper-preview.jpg",
    },
    {
        id: "BRG-12",
        slug: "rift-skirmish",
        title: "Rift Skirmish",
        category: "multiplayer",
        categoryLabel: "Multijoueur",
        releaseStatus: "Disponible",
        platforms: "PC",
        mode: "Arène 3v3",
        accent: "emerald",
        description: "Duels compétitifs courts et intenses conçus pour l'esport communautaire avec serveurs dédiés haute fréquence.",
        image: "https://c4.wallpaperflare.com/wallpaper/757/216/assassin-s-creed-rogue-artwork-featuring-hooded-assassin-and-mountain-fortress-wallpaper-preview.jpg",
    },
];

const CATEGORY_TABS: { key: GameCategory; label: string }[] = [
    { key: "all", label: "Tous les jeux" },
    { key: "action", label: "Action & RPG" },
    { key: "strategy", label: "Stratégie" },
    { key: "narrative", label: "Narratif" },
    { key: "multiplayer", label: "Multijoueur" },
];

const ACCENT_STYLES: Record<
    GameEntry["accent"],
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

export default function Games() {
    const { scrollTo } = useLenis();
    const [activeCategory, setActiveCategory] = useState<GameCategory>("all");
    const [currentPage, setCurrentPage] = useState(1);

    const featuredGame = useMemo(
        () => GAME_ITEMS.find((item) => item.featured) ?? GAME_ITEMS[0],
        []
    );

    const filteredItems = useMemo(() => {
        if (activeCategory === "all") return GAME_ITEMS;
        return GAME_ITEMS.filter((item) => item.category === activeCategory);
    }, [activeCategory]);

    const totalPages = Math.max(1, Math.ceil(filteredItems.length / ITEMS_PER_PAGE));
    const safePage = Math.min(currentPage, totalPages);

    // Strictly capped at 9 cards (3x3 grid)
    const paginatedItems = useMemo(() => {
        const start = (safePage - 1) * ITEMS_PER_PAGE;
        return filteredItems.slice(start, start + ITEMS_PER_PAGE);
    }, [filteredItems, safePage]);

    const handleCategoryChange = (category: GameCategory) => {
        setActiveCategory(category);
        setCurrentPage(1);
    };

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
        scrollTo("#games-catalog", { offset: -96 });
    };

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

            {/* Hero + Flagship Title */}
            <section
                id="hero"
                className="relative mx-auto max-w-400 px-4 sm:px-6 lg:px-10 pt-32 pb-16 lg:pt-40 lg:pb-20"
            >
                <div className="grid gap-10 lg:grid-cols-[1.25fr_0.75fr] lg:items-end">
                    <div>
                        <div className="inline-flex items-center gap-2.5 border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs uppercase tracking-[0.26em] text-cyan-300">
                            <Gamepad2 size={13} className="text-cyan-300" />
                            Catalogue Officiel • BlueReforge Studios
                        </div>

                        <h1 className="mt-5 text-4xl sm:text-6xl lg:text-7xl font-semibold tracking-tight leading-[1.04]">
                            Des mondes sombres{" "}
                            <span className="bg-linear-to-r from-cyan-300 via-foreground to-violet-400 bg-clip-text text-transparent">
                                sculptés
                            </span>{" "}
                            pour durer.
                        </h1>

                        <p className="mt-5 max-w-2xl text-sm sm:text-base text-zinc-400 leading-relaxed">
                            Chaque production BlueReforge Studios allie direction artistique atmosphérique,
                            systèmes de jeu exigeants et architecture technique taillée pour la fluidité.
                        </p>

                        <div className="mt-8 flex flex-wrap items-center gap-3">
                            <Button
                                asLink
                                href="#games-catalog"
                                variant="outline"
                                size="lg"
                                hasAnimation
                                wipeClassName="bg-foreground"
                                activeTextClassName="text-zinc-950"
                                rightIcon={<Sparkles size={16} />}
                            >
                                Parcourir les titres
                            </Button>

                            <Button
                                asLink
                                href="/minecraft"
                                variant="ghost"
                                size="lg"
                                className="border border-foreground/15 bg-zinc-900/60 hover:border-cyan-400/50"
                            >
                                Univers Minecraft
                            </Button>
                        </div>
                    </div>

                    {/* Studio Craft Telemetry Panel */}
                    <div className="border border-foreground/15 bg-zinc-900/65 backdrop-blur-md p-6">
                        <div className="flex items-center justify-between border-b border-foreground/10 pb-3 text-xs uppercase tracking-[0.22em] text-zinc-400">
                            <span>Données Studio</span>
                            <span className="text-emerald-400">● {GAME_ITEMS.length} Titres</span>
                        </div>

                        <div className="mt-5 grid grid-cols-2 gap-4">
                            <div className="border border-foreground/10 bg-zinc-950/80 p-3.5">
                                <div className="flex items-center gap-2 text-xs text-zinc-400">
                                    <Cpu size={14} className="text-cyan-400" />
                                    Moteur &amp; Outils
                                </div>
                                <p className="mt-1.5 text-xl font-semibold tracking-tight text-foreground">
                                    Forge <span className="text-xs font-normal text-cyan-300">Pipeline</span>
                                </p>
                            </div>

                            <div className="border border-foreground/10 bg-zinc-950/80 p-3.5">
                                <div className="flex items-center gap-2 text-xs text-zinc-400">
                                    <Swords size={14} className="text-violet-400" />
                                    Direction
                                </div>
                                <p className="mt-1.5 text-xl font-semibold tracking-tight text-foreground">
                                    Dark <span className="text-xs font-normal text-violet-300">Sci-Fi</span>
                                </p>
                            </div>

                            <div className="border border-foreground/10 bg-zinc-950/80 p-3.5">
                                <div className="flex items-center gap-2 text-xs text-zinc-400">
                                    <Monitor size={14} className="text-emerald-400" />
                                    Plateformes
                                </div>
                                <p className="mt-1.5 text-xl font-semibold tracking-tight text-foreground">
                                    PC <span className="text-xs font-normal text-emerald-300">&amp; Consoles</span>
                                </p>
                            </div>

                            <div className="border border-foreground/10 bg-zinc-950/80 p-3.5">
                                <div className="flex items-center gap-2 text-xs text-zinc-400">
                                    <Shield size={14} className="text-cyan-400" />
                                    Netcode
                                </div>
                                <p className="mt-1.5 text-xl font-semibold tracking-tight text-foreground">
                                    Dédié <span className="text-xs font-normal text-cyan-300">Basse Latence</span>
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Flagship Game Spotlight */}
                <article className="mt-12 group grid overflow-hidden border border-foreground/15 bg-zinc-900/65 backdrop-blur-md lg:grid-cols-[1.15fr_0.85fr] transition-colors hover:border-cyan-400/50">
                    <div className="relative min-h-64 sm:min-h-80 overflow-hidden bg-zinc-950">
                        <img
                            src={featuredGame.image}
                            alt={featuredGame.title}
                            className="h-full w-full object-cover opacity-85 transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                        <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-linear-to-t from-zinc-950 via-zinc-950/30 to-transparent lg:bg-linear-to-r lg:from-transparent lg:via-zinc-950/20 lg:to-zinc-900/90"
                        />
                        <div className="absolute top-4 left-4 flex items-center gap-2">
                            <span className="border border-cyan-400/50 bg-zinc-950/85 px-3 py-1 text-[11px] uppercase tracking-widest text-cyan-300 backdrop-blur-sm">
                                Titre Phare
                            </span>
                            <span className="border border-foreground/15 bg-zinc-950/85 px-2.5 py-1 font-mono text-[11px] text-zinc-300">
                                {featuredGame.id}
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-col justify-between p-6 sm:p-8 lg:p-10">
                        <div>
                            <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.2em] text-zinc-400">
                                <span className="text-cyan-300">{featuredGame.categoryLabel}</span>
                                <span>•</span>
                                <span>{featuredGame.platforms}</span>
                                <span>•</span>
                                <span className="text-emerald-400">{featuredGame.releaseStatus}</span>
                            </div>

                            <h2 className="mt-3 text-2xl sm:text-4xl font-semibold tracking-tight text-foreground group-hover:text-cyan-200 transition-colors">
                                {featuredGame.title}
                            </h2>

                            <p className="mt-4 text-sm sm:text-base text-zinc-400 leading-relaxed">
                                {featuredGame.description}
                            </p>
                        </div>

                        <div className="mt-8 pt-5 border-t border-foreground/10 flex items-center justify-between gap-4">
                            <span className="inline-flex items-center gap-2 text-xs font-mono text-zinc-400">
                                <Users size={14} className="text-cyan-300" />
                                {featuredGame.mode}
                            </span>

                            <Button
                                asLink
                                href={`/games/${featuredGame.slug}`}
                                variant="outline"
                                size="md"
                                hasAnimation
                                wipeClassName="bg-foreground"
                                activeTextClassName="text-zinc-950"
                                rightIcon={<ArrowUpRight size={16} />}
                            >
                                Voir le jeu
                            </Button>
                        </div>
                    </div>
                </article>
            </section>

            {/* 3x3 Max Games Catalog + Pagination */}
            <section
                id="games-catalog"
                className="relative mx-auto max-w-400 px-4 sm:px-6 lg:px-10 pb-24"
            >
                {/* Header & Category Filter */}
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-foreground/12 pb-6">
                    <div>
                        <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">
                            Productions Originales
                        </p>
                        <h2 className="mt-2 text-2xl sm:text-4xl font-semibold tracking-tight">
                            Catalogue des Jeux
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
                    {paginatedItems.map((game) => {
                        const accent = ACCENT_STYLES[game.accent];
                        return (
                            <article
                                key={game.id}
                                className={`group relative flex flex-col justify-between overflow-hidden border border-foreground/12 bg-zinc-900/60 transition-colors duration-200 ${accent.borderHover}`}
                            >
                                <div>
                                    {/* Card Cover */}
                                    <div className="relative h-48 w-full overflow-hidden bg-zinc-950">
                                        <img
                                            src={game.image}
                                            alt={game.title}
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
                                                {game.categoryLabel}
                                            </span>
                                            <span className="border border-foreground/15 bg-zinc-950/85 px-2 py-0.5 font-mono text-[11px] text-zinc-300">
                                                {game.id}
                                            </span>
                                        </div>

                                        {/* Bottom Metadata Strip */}
                                        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-zinc-300">
                                            <span className="font-mono text-[11px] text-zinc-400">
                                                {game.platforms}
                                            </span>
                                            <span className="inline-flex items-center gap-1.5 text-[11px] text-foreground/90">
                                                <Users size={12} className="text-cyan-300" />
                                                {game.mode}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Card Body */}
                                    <div className="p-5">
                                        <div className="flex items-center justify-between gap-2">
                                            <h3 className="text-lg font-medium tracking-tight text-foreground group-hover:text-cyan-200 transition-colors">
                                                {game.title}
                                            </h3>
                                            <span className="text-[11px] uppercase tracking-wider text-emerald-400">
                                                {game.releaseStatus}
                                            </span>
                                        </div>

                                        <p className="mt-2.5 text-sm text-zinc-400 leading-relaxed">
                                            {game.description}
                                        </p>
                                    </div>
                                </div>

                                {/* Card Footer */}
                                <div className="border-t border-foreground/10 px-5 py-3.5 flex items-center justify-between">
                                    <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-zinc-500">
                                        <Compass size={12} />
                                        {game.categoryLabel}
                                    </span>

                                    <Link
                                        href={`/games/${game.slug}`}
                                        pageLabel={game.title}
                                        className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-widest text-foreground hover:text-cyan-300 transition-colors"
                                    >
                                        Explorer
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