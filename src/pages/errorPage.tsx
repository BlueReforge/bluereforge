"use client";

import React from "react";
import { ArrowLeft, RefreshCw, ServerOff, ShieldAlert } from "lucide-react";
import { Button } from "../../components/button.tsx";
import { HudButton } from "../../components/hudButton.tsx";

export interface ErrorPageProps {
    code: "404" | "503";
    title?: string;
    subtitle?: string;
    detail?: string;
    onRetry?: () => void;
    retrying?: boolean;
}

const PRESETS = {
    "404": {
        badge: "ERREUR SYSTÈME // SECTEUR INTROUVABLE",
        title: "Zone Hors Cartographie",
        subtitle:
            "L'adresse demandée n'existe pas ou l'accès à ce secteur a été verrouillé.",
        detail: "STATUS 404 • ROUTE_NOT_FOUND",
    },
    "503": {
        badge: "NODE INTERNE // BACKEND HORS LIGNE",
        title: "Serveur Interne Désactivé",
        subtitle:
            "Le serveur backend Rust est actuellement arrêté ou en maintenance. Démarrez l'instance locale pour accéder au panneau staff.",
        detail: "STATUS 503 • INTERNAL_API_UNREACHABLE",
    },
} as const;

export const ErrorPage: React.FC<ErrorPageProps> = ({
                                                        code,
                                                        title,
                                                        subtitle,
                                                        detail,
                                                        onRetry,
                                                        retrying = false,
                                                    }) => {
    const preset = PRESETS[code];
    const is503 = code === "503";

    return (
        <section className="relative flex min-h-svh w-full items-center justify-center overflow-hidden bg-[#040b12] px-4 py-28 text-slate-100">
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(34,211,238,0.12),transparent_42%),radial-gradient(circle_at_80%_75%,rgba(244,63,94,0.10),transparent_45%)]"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-size-[64px_64px] mask-[radial-gradient(ellipse_at_center,black_45%,transparent_90%)]"
            />

            <div className="relative z-10 w-full max-w-xl border border-cyan-400/25 bg-[#071521]/90 p-6 sm:p-10 backdrop-blur-md">
                <span className="pointer-events-none absolute top-0 left-0 h-3.5 w-3.5 border-t-2 border-l-2 border-cyan-400" />
                <span className="pointer-events-none absolute top-0 right-0 h-3.5 w-3.5 border-t-2 border-r-2 border-cyan-400/40" />
                <span className="pointer-events-none absolute bottom-0 left-0 h-3.5 w-3.5 border-b-2 border-l-2 border-cyan-400/40" />
                <span className="pointer-events-none absolute bottom-0 right-0 h-3.5 w-3.5 border-b-2 border-r-2 border-cyan-400" />

                <div
                    className={`inline-flex items-center gap-2 border px-3 py-1 font-mono text-[11px] uppercase tracking-[0.2em] ${
                        is503
                            ? "border-amber-400/40 bg-amber-400/10 text-amber-300"
                            : "border-rose-400/40 bg-rose-500/10 text-rose-300"
                    }`}
                >
                    {is503 ? <ServerOff size={14} /> : <ShieldAlert size={14} />}
                    <span>{preset.badge}</span>
                </div>

                <div className="mt-5 flex items-baseline gap-4">
                    <span className="font-mono text-5xl sm:text-7xl font-bold tracking-tighter text-cyan-300">
                        {code}
                    </span>
                    <div className="h-px flex-1 bg-cyan-400/25" />
                </div>

                <h1 className="mt-3 text-2xl sm:text-3xl font-semibold uppercase tracking-wide text-white">
                    {title ?? preset.title}
                </h1>

                <p className="mt-3 text-xs sm:text-sm leading-relaxed text-slate-300">
                    {subtitle ?? preset.subtitle}
                </p>

                <div className="mt-5 border border-cyan-400/15 bg-[#040b12]/90 px-3.5 py-2 font-mono text-[11px] text-slate-400">
                    {detail ?? preset.detail}
                </div>

                <div className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <Button
                        asLink
                        href="/"
                        variant="outline"
                        size="lg"
                        hasAnimation
                        wipeClassName="bg-foreground"
                        activeTextClassName="text-zinc-950 group"
                        blendMode="difference"
                        className="group justify-center px-5 py-3 text-xs uppercase"
                        leftIcon={
                            <ArrowLeft
                                size={15}
                                className="transition-transform duration-300 group-hover:-translate-x-1"
                            />
                        }
                    >
                        Retour à l'accueil
                    </Button>

                    {is503 && onRetry && (
                        <HudButton
                            variant="primary"
                            size="lg"
                            loading={retrying}
                            onClick={onRetry}
                            leftIcon={<RefreshCw size={14} />}
                        >
                            Vérifier le serveur
                        </HudButton>
                    )}
                </div>
            </div>
        </section>
    );
};