"use client";

import React, { useEffect, useState } from "react";
import { fetchGamesList, slugifyGameName, type StudioGameRecord } from "../../../lib/studioApi";
import { ModelDetailPage } from "../models/modelDetailPage";
import { ErrorPage } from "../errorPage";

interface GameSlugRouteProps {
    slug: string;
}

export const GameSlugRoute: React.FC<GameSlugRouteProps> = ({ slug }) => {
    const [game, setGame] = useState<StudioGameRecord | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setLoading(true);
        const target = slugifyGameName(decodeURIComponent(slug));

        void fetchGamesList()
            .then((list) => {
                if (!active) return;
                const found =
                    list.find((g) => slugifyGameName(g.slug || g.title) === target) ?? null;
                setGame(found);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [slug]);

    if (loading) {
        return (
            <div className="min-h-screen bg-zinc-950 pt-32 flex items-center justify-center font-mono text-xs uppercase tracking-[0.25em] text-cyan-300">
                Chargement du jeu...
            </div>
        );
    }

    if (!game) {
        return <ErrorPage code="404" />;
    }

    return <ModelDetailPage game={game} />;
};