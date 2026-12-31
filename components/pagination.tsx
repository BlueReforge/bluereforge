"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface PaginationProps {
    currentPage: number;
    totalPages: number;
    totalItems?: number;
    itemsPerPage?: number;
    onPageChange: (page: number) => void;
    className?: string;
}

function getVisiblePages(current: number, total: number): (number | "ellipsis")[] {
    if (total <= 7) {
        return Array.from({ length: total }, (_, i) => i + 1);
    }

    if (current <= 3) {
        return [1, 2, 3, 4, "ellipsis", total];
    }

    if (current >= total - 2) {
        return [1, "ellipsis", total - 3, total - 2, total - 1, total];
    }

    return [1, "ellipsis", current - 1, current, current + 1, "ellipsis", total];
}

export const Pagination: React.FC<PaginationProps> = ({
                                                          currentPage,
                                                          totalPages,
                                                          totalItems,
                                                          itemsPerPage,
                                                          onPageChange,
                                                          className = "",
                                                      }) => {
    if (totalPages <= 1) return null;

    const safePage = Math.min(Math.max(1, currentPage), totalPages);
    const pages = getVisiblePages(safePage, totalPages);

    const startItem =
        totalItems !== undefined && itemsPerPage !== undefined
            ? (safePage - 1) * itemsPerPage + 1
            : null;
    const endItem =
        totalItems !== undefined && itemsPerPage !== undefined
            ? Math.min(safePage * itemsPerPage, totalItems)
            : null;

    return (
        <nav
            aria-label="Pagination du catalogue"
            className={`flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-foreground/12 pt-6 ${className}`}
        >
            {/* Telemetry counter */}
            <div className="text-xs uppercase tracking-[0.22em] text-zinc-400">
                {startItem !== null && endItem !== null && totalItems !== undefined ? (
                    <span>
                        Affichage <span className="text-foreground font-medium">{startItem}–{endItem}</span> sur{" "}
                        <span className="text-foreground font-medium">{totalItems}</span> modules
                    </span>
                ) : (
                    <span>
                        Page <span className="text-foreground font-medium">{safePage}</span> / {totalPages}
                    </span>
                )}
            </div>

            {/* Page Controls */}
            <div className="flex items-center gap-1.5">
                <button
                    type="button"
                    disabled={safePage === 1}
                    onClick={() => onPageChange(safePage - 1)}
                    aria-label="Page précédente"
                    className="inline-flex h-9 w-9 items-center justify-center border border-foreground/15 bg-zinc-950 text-foreground transition-colors hover:border-cyan-400/60 hover:text-cyan-300 disabled:pointer-events-none disabled:opacity-35 cursor-pointer"
                >
                    <ChevronLeft size={16} />
                </button>

                {pages.map((entry, idx) =>
                    entry === "ellipsis" ? (
                        <span
                            key={`ellipsis-${idx}`}
                            className="inline-flex h-9 w-8 items-center justify-center text-xs text-zinc-500 select-none"
                        >
                            •••
                        </span>
                    ) : (
                        <button
                            key={entry}
                            type="button"
                            onClick={() => onPageChange(entry)}
                            aria-current={entry === safePage ? "page" : undefined}
                            className={`inline-flex h-9 min-w-9 px-2.5 items-center justify-center border text-xs font-medium tracking-wider transition-all duration-150 cursor-pointer ${
                                entry === safePage
                                    ? "border-cyan-400 bg-cyan-400/15 text-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.22)]"
                                    : "border-foreground/15 bg-zinc-950 text-zinc-400 hover:border-foreground/40 hover:text-foreground"
                            }`}
                        >
                            {String(entry).padStart(2, "0")}
                        </button>
                    )
                )}

                <button
                    type="button"
                    disabled={safePage === totalPages}
                    onClick={() => onPageChange(safePage + 1)}
                    aria-label="Page suivante"
                    className="inline-flex h-9 w-9 items-center justify-center border border-foreground/15 bg-zinc-950 text-foreground transition-colors hover:border-cyan-400/60 hover:text-cyan-300 disabled:pointer-events-none disabled:opacity-35 cursor-pointer"
                >
                    <ChevronRight size={16} />
                </button>
            </div>
        </nav>
    );
};