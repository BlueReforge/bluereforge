"use client";

import React, { useMemo, useState } from "react";
import {Check, ChevronDown, Copy, Cpu, HelpCircle, LifeBuoy, Mail, MessageSquare, Send, Server, ShieldCheck, Sparkles,} from "lucide-react";
import { Button } from "../../components/button.tsx";
import { Link } from "../../lib/navigation.tsx";

type FaqCategory = "all" | "minecraft" | "games" | "studio";

interface FaqItem {
    id: string;
    category: Exclude<FaqCategory, "all">;
    categoryLabel: string;
    question: string;
    answer: string;
}

const CONTACT_EMAIL = "support@bluereforge.net";
const SERVER_IP = "play.bluereforge.net";

const FAQ_ITEMS: FaqItem[] = [
    {
        id: "FAQ-01",
        category: "minecraft",
        categoryLabel: "Minecraft",
        question: "Quelles versions de Minecraft sont compatibles avec vos serveurs et créations ?",
        answer: "Notre réseau officiel supporte les versions 1.7.10 à 1.21 selon le mode choisi (arènes PvP classiques en 1.7/1.8 et mini-jeux ou mondes moddés en 1.20.4+). Chaque mod, modpack, map et datapack précise directement sa version exacte sur sa fiche catalogue.",
    },
    {
        id: "FAQ-02",
        category: "minecraft",
        categoryLabel: "Minecraft",
        question: "Comment installer un modpack ou un datapack BlueReforge Studios ?",
        answer: "Nos modpacks sont fournis prêts à importer sous Fabric ou NeoForge (CurseForge, Modrinth ou lanceur manuel). Pour nos datapacks 100% vanilla, glissez simplement l'archive dans le dossier « datapacks » de votre monde puis exécutez /reload.",
    },
    {
        id: "FAQ-03",
        category: "games",
        categoryLabel: "Jeux & Comptes",
        question: "Sur quelles plateformes sortent les jeux originaux du studio ?",
        answer: "Nos titres originaux sortent en priorité sur PC (Windows, et macOS/Linux selon le projet), avec des portages consoles prévus pour nos productions majeures comme Ashen Dawn et Obsidian Blade.",
    },
    {
        id: "FAQ-04",
        category: "games",
        categoryLabel: "Jeux & Comptes",
        question: "Comment signaler un bug ou proposer une amélioration ?",
        answer: "Utilisez le formulaire de contact ci-dessous en sélectionnant le sujet correspondant (Bug technique, Serveur Minecraft ou Suggestion), ou rejoignez notre serveur Discord officiel pour ouvrir un ticket directement auprès de l'équipe.",
    },
    {
        id: "FAQ-05",
        category: "studio",
        categoryLabel: "Studio",
        question: "Acceptez-vous les commandes sur mesure (maps, datapacks, serveurs) ?",
        answer: "Oui. En parallèle de nos jeux et créations publiques, BlueReforge Studios accompagne des créateurs et communautés sur des projets sur mesure : architecture de serveurs, mods dédiés, maps événementielles et datapacks.",
    },
    {
        id: "FAQ-06",
        category: "studio",
        categoryLabel: "Studio",
        question: "Puis-je créer du contenu vidéo ou diffuser vos jeux et modpacks ?",
        answer: "Bien sûr. Vous êtes libre de streamer, filmer et monétiser vos vidéos sur YouTube, Twitch ou toute autre plateforme tant que vous créditez BlueReforge Studios dans la description.",
    },
];

const FAQ_TABS: { key: FaqCategory; label: string }[] = [
    { key: "all", label: "Toutes les questions" },
    { key: "minecraft", label: "Minecraft" },
    { key: "games", label: "Jeux" },
    { key: "studio", label: "Studio & Projets" },
];

export default function Support() {
    const [activeCategory, setActiveCategory] = useState<FaqCategory>("all");
    const [openId, setOpenId] = useState<string | null>("FAQ-01");
    const [copiedField, setCopiedField] = useState<"email" | "ip" | null>(null);

    // Lightweight contact form state
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [topic, setTopic] = useState("Support Minecraft");
    const [message, setMessage] = useState("");
    const [submitted, setSubmitted] = useState(false);

    const filteredFaq = useMemo(() => {
        if (activeCategory === "all") return FAQ_ITEMS;
        return FAQ_ITEMS.filter((item) => item.category === activeCategory);
    }, [activeCategory]);

    const handleCopy = async (value: string, field: "email" | "ip") => {
        try {
            await navigator.clipboard.writeText(value);
            setCopiedField(field);
            window.setTimeout(() => setCopiedField(null), 2000);
        } catch {
            setCopiedField(null);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim() || !email.trim() || !message.trim()) return;
        setSubmitted(true);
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
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_at_center,black_45%,transparent_90%)]"
            />

            {/* Hero + Quick Status / Contact Cards */}
            <section
                id="hero"
                className="relative mx-auto max-w-400 px-4 sm:px-6 lg:px-10 pt-32 pb-16 lg:pt-40 lg:pb-20"
            >
                <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
                    <div>
                        <div className="inline-flex items-center gap-2.5 border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs uppercase tracking-[0.26em] text-cyan-300">
                            <LifeBuoy size={13} className="text-cyan-300" />
                            Assistance &amp; Informations • BlueReforge Studios
                        </div>

                        <h1 className="mt-5 text-4xl sm:text-6xl lg:text-7xl font-semibold tracking-tight leading-[1.04]">
                            Centre d&apos;aide{" "}
                            <span className="bg-gradient-to-r from-cyan-300 via-foreground to-violet-400 bg-clip-text text-transparent">
                                &amp; contact
                            </span>{" "}
                            du studio.
                        </h1>

                        <p className="mt-5 max-w-2xl text-sm sm:text-base text-zinc-400 leading-relaxed">
                            Une question sur nos jeux, nos mods et serveurs Minecraft, ou envie de contacter
                            l&apos;équipe BlueReforge Studios ? Retrouvez les réponses essentielles et nos canaux directs.
                        </p>

                        <div className="mt-8 flex flex-wrap items-center gap-3">
                            <Button
                                asLink
                                href="#faq-section"
                                variant="outline"
                                size="lg"
                                hasAnimation
                                wipeClassName="bg-foreground"
                                activeTextClassName="text-zinc-950"
                                rightIcon={<HelpCircle size={16} />}
                            >
                                Consulter la FAQ
                            </Button>

                            <Button
                                asLink
                                href="#contact-section"
                                variant="ghost"
                                size="lg"
                                className="border border-foreground/15 bg-zinc-900/60 hover:border-cyan-400/50"
                            >
                                Écrire au studio
                            </Button>
                        </div>
                    </div>

                    {/* Quick Channels & Status Panel */}
                    <div className="border border-foreground/15 bg-zinc-900/65 backdrop-blur-md p-6">
                        <div className="flex items-center justify-between border-b border-foreground/10 pb-3 text-xs uppercase tracking-[0.22em] text-zinc-400">
                            <span>Canaux Directs</span>
                            <span className="text-emerald-400">● Réponse &lt; 24h</span>
                        </div>

                        <div className="mt-5 space-y-3">
                            <button
                                type="button"
                                onClick={() => handleCopy(CONTACT_EMAIL, "email")}
                                className="w-full flex items-center justify-between border border-foreground/12 bg-zinc-950/85 px-4 py-3 text-left transition-colors hover:border-cyan-400/50 cursor-pointer"
                            >
                                <div>
                                    <p className="text-[11px] uppercase tracking-widest text-zinc-400">
                                        Email Support &amp; Pro
                                    </p>
                                    <p className="mt-0.5 font-mono text-sm text-cyan-300">{CONTACT_EMAIL}</p>
                                </div>
                                <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-zinc-400">
                                    {copiedField === "email" ? (
                                        <>
                                            <Check size={14} className="text-emerald-400" />
                                            Copié
                                        </>
                                    ) : (
                                        <>
                                            <Copy size={14} />
                                            Copier
                                        </>
                                    )}
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() => handleCopy(SERVER_IP, "ip")}
                                className="w-full flex items-center justify-between border border-foreground/12 bg-zinc-950/85 px-4 py-3 text-left transition-colors hover:border-violet-400/50 cursor-pointer"
                            >
                                <div>
                                    <p className="text-[11px] uppercase tracking-widest text-zinc-400">
                                        Serveur Minecraft Officiel
                                    </p>
                                    <p className="mt-0.5 font-mono text-sm text-violet-300">{SERVER_IP}</p>
                                </div>
                                <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-zinc-400">
                                    {copiedField === "ip" ? (
                                        <>
                                            <Check size={14} className="text-emerald-400" />
                                            Copié
                                        </>
                                    ) : (
                                        <>
                                            <Copy size={14} />
                                            Copier
                                        </>
                                    )}
                                </span>
                            </button>
                        </div>
                    </div>
                </div>
            </section>

            {/* About the Studio Strip */}
            <section className="relative mx-auto max-w-400 px-4 sm:px-6 lg:px-10 pb-20">
                <div className="border border-foreground/12 bg-zinc-900/50 p-6 sm:p-8 lg:p-10">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-b border-foreground/10 pb-6">
                        <div>
                            <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">
                                À Propos
                            </p>
                            <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight">
                                BlueReforge Studios en bref
                            </h2>
                        </div>
                        <p className="max-w-xl text-sm text-zinc-400 leading-relaxed">
                            Studio indépendant passionné par les univers dark sci-fi et médiévaux sombres.
                            Nous concevons aussi bien nos propres jeux vidéo que des expériences Minecraft
                            complètes : mods, modpacks, maps, datapacks et serveurs haute performance.
                        </p>
                    </div>

                    <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-5">
                        <div className="border border-foreground/10 bg-zinc-950/75 p-5">
                            <Cpu size={18} className="text-cyan-400" />
                            <h3 className="mt-3 text-base font-medium text-foreground">
                                Créations &amp; Jeux Originaux
                            </h3>
                            <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                                Des mondes atmosphériques avec un soin particulier porté au gameplay,
                                à la lisibilité et à l&apos;identité visuelle.
                            </p>
                        </div>

                        <div className="border border-foreground/10 bg-zinc-950/75 p-5">
                            <Server size={18} className="text-violet-400" />
                            <h3 className="mt-3 text-base font-medium text-foreground">
                                Écosystème Minecraft Complet
                            </h3>
                            <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                                Développement technique sous Fabric/NeoForge, datapacks vanilla+,
                                architecture de maps et hébergement de serveurs calibrés.
                            </p>
                        </div>

                        <div className="border border-foreground/10 bg-zinc-950/75 p-5">
                            <ShieldCheck size={18} className="text-emerald-400" />
                            <h3 className="mt-3 text-base font-medium text-foreground">
                                Suivi &amp; Communauté
                            </h3>
                            <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                                Mises à jour régulières, notes de patch transparentes et écoute
                                directe des retours joueurs et créateurs.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* FAQ Accordion + Contact Form */}
            <section
                id="faq-section"
                className="relative mx-auto max-w-400 px-4 sm:px-6 lg:px-10 pb-24"
            >
                <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] items-start">
                    {/* Left: FAQ Accordion */}
                    <div>
                        <div className="border-b border-foreground/12 pb-6">
                            <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">
                                Questions Fréquentes
                            </p>
                            <h2 className="mt-2 text-2xl sm:text-4xl font-semibold tracking-tight">
                                FAQ du Studio
                            </h2>

                            <div className="mt-5 flex flex-wrap items-center gap-2">
                                {FAQ_TABS.map((tab) => {
                                    const isActive = activeCategory === tab.key;
                                    return (
                                        <button
                                            key={tab.key}
                                            type="button"
                                            onClick={() => setActiveCategory(tab.key)}
                                            className={`px-3 py-1.5 text-xs uppercase tracking-[0.18em] border transition-colors cursor-pointer ${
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

                        <div className="mt-6 space-y-3">
                            {filteredFaq.map((item) => {
                                const isOpen = openId === item.id;
                                return (
                                    <div
                                        key={item.id}
                                        className={`border transition-colors ${
                                            isOpen
                                                ? "border-cyan-400/50 bg-zinc-900/80"
                                                : "border-foreground/12 bg-zinc-900/45 hover:border-foreground/30"
                                        }`}
                                    >
                                        <button
                                            type="button"
                                            onClick={() => setOpenId(isOpen ? null : item.id)}
                                            aria-expanded={isOpen}
                                            className="w-full flex items-center justify-between gap-4 p-5 text-left cursor-pointer"
                                        >
                                            <div className="flex items-center gap-3">
                                                <span className="font-mono text-xs text-cyan-300">
                                                    {item.id}
                                                </span>
                                                <span className="text-sm sm:text-base font-medium text-foreground">
                                                    {item.question}
                                                </span>
                                            </div>

                                            <ChevronDown
                                                size={18}
                                                className={`shrink-0 text-zinc-400 transition-transform duration-200 ${
                                                    isOpen ? "rotate-180 text-cyan-300" : ""
                                                }`}
                                            />
                                        </button>

                                        {isOpen && (
                                            <div className="border-t border-foreground/10 px-5 pb-5 pt-3.5 text-sm text-zinc-400 leading-relaxed">
                                                {item.answer}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Right: Direct Contact Form */}
                    <div
                        id="contact-section"
                        className="border border-foreground/15 bg-zinc-900/65 backdrop-blur-md p-6 sm:p-8"
                    >
                        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.24em] text-cyan-300">
                            <MessageSquare size={14} />
                            Contact Direct
                        </div>
                        <h3 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
                            Envoyer un message
                        </h3>
                        <p className="mt-2 text-sm text-zinc-400">
                            Besoin d&apos;aide ou d&apos;informations supplémentaires ? Remplissez ce formulaire
                            et notre équipe vous répondra rapidement.
                        </p>

                        {submitted ? (
                            <div className="mt-6 border border-emerald-400/40 bg-emerald-400/10 p-5">
                                <div className="flex items-center gap-2 text-sm font-medium text-emerald-300">
                                    <Sparkles size={16} />
                                    Message transmis au studio
                                </div>
                                <p className="mt-2 text-xs sm:text-sm text-zinc-300 leading-relaxed">
                                    Merci <span className="text-foreground font-medium">{name}</span>. Votre demande
                                    concernant <span className="text-cyan-300">{topic}</span> a bien été enregistrée.
                                    Nous vous répondrons à <span className="font-mono">{email}</span>.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSubmitted(false);
                                        setMessage("");
                                    }}
                                    className="mt-4 inline-flex items-center gap-1.5 border border-foreground/20 bg-zinc-950 px-3.5 py-1.5 text-xs uppercase tracking-widest text-foreground hover:border-cyan-400/60 cursor-pointer"
                                >
                                    Envoyer un autre message
                                </button>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                                <div>
                                    <label className="block text-xs uppercase tracking-widest text-zinc-400">
                                        Pseudo ou Nom
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        placeholder="Ex: Alex_FR"
                                        className="mt-1.5 w-full border border-foreground/15 bg-zinc-950 px-3.5 py-2.5 text-sm text-foreground placeholder:text-zinc-600 focus:border-cyan-400 focus:outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs uppercase tracking-widest text-zinc-400">
                                        Adresse Email
                                    </label>
                                    <input
                                        type="email"
                                        required
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="vous@exemple.com"
                                        className="mt-1.5 w-full border border-foreground/15 bg-zinc-950 px-3.5 py-2.5 text-sm text-foreground placeholder:text-zinc-600 focus:border-cyan-400 focus:outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs uppercase tracking-widest text-zinc-400">
                                        Sujet
                                    </label>
                                    <select
                                        value={topic}
                                        onChange={(e) => setTopic(e.target.value)}
                                        className="mt-1.5 w-full border border-foreground/15 bg-zinc-950 px-3.5 py-2.5 text-sm text-foreground focus:border-cyan-400 focus:outline-none"
                                    >
                                        <option value="Support Minecraft">Support Minecraft (Mods / Serveur)</option>
                                        <option value="Support Jeux">Support Jeux Originaux</option>
                                        <option value="Projet Sur Mesure">Commande / Projet Sur Mesure</option>
                                        <option value="Partenariat & Presse">Partenariat &amp; Presse</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs uppercase tracking-widest text-zinc-400">
                                        Message
                                    </label>
                                    <textarea
                                        rows={4}
                                        required
                                        value={message}
                                        onChange={(e) => setMessage(e.target.value)}
                                        placeholder="Décrivez votre question ou votre projet..."
                                        className="mt-1.5 w-full border border-foreground/15 bg-zinc-950 px-3.5 py-2.5 text-sm text-foreground placeholder:text-zinc-600 focus:border-cyan-400 focus:outline-none resize-none"
                                    />
                                </div>

                                <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                                    <a
                                        href={`mailto:${CONTACT_EMAIL}`}
                                        className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-cyan-300 transition-colors"
                                    >
                                        <Mail size={14} />
                                        Ou via votre client mail
                                    </a>

                                    <button
                                        type="submit"
                                        className="inline-flex items-center gap-2 border border-cyan-400/60 bg-cyan-400/15 px-5 py-2.5 text-xs font-medium uppercase tracking-widest text-cyan-200 transition-colors hover:bg-cyan-400 hover:text-zinc-950 cursor-pointer"
                                    >
                                        Envoyer
                                        <Send size={14} />
                                    </button>
                                </div>
                            </form>
                        )}

                        <div className="mt-6 border-t border-foreground/10 pt-4 flex items-center justify-between text-xs text-zinc-500">
                            <span>Besoin des dernières notes de patch ?</span>
                            <Link
                                href="/news"
                                pageLabel="Nouveautés"
                                className="text-cyan-300 hover:underline"
                            >
                                Voir les nouveautés →
                            </Link>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}