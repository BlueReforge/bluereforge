"use client";

import React from "react";
import { Loader2 } from "lucide-react";

export type HudButtonVariant = "normal" | "primary" | "success" | "warning" | "danger" | "ghost";
export type HudButtonSize = "sm" | "md" | "lg";

export interface HudButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: HudButtonVariant;
    size?: HudButtonSize;
    loading?: boolean;
    leftIcon?: React.ReactNode;
    rightIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<HudButtonVariant, string> = {
    normal:
        "border-cyan-400/30 bg-[#040b12] text-slate-100 hover:border-cyan-400 hover:bg-cyan-400/10",
    primary:
        "border-cyan-400 bg-cyan-400 text-[#040b12] font-semibold hover:bg-cyan-300",
    success:
        "border-emerald-400/60 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25 hover:border-emerald-300",
    warning:
        "border-amber-400/60 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 hover:border-amber-300",
    danger:
        "border-rose-500/60 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25 hover:border-rose-400",
    ghost:
        "border-transparent bg-transparent text-slate-300 hover:bg-cyan-400/10 hover:text-white",
};

const SIZE_CLASSES: Record<HudButtonSize, string> = {
    sm: "px-3 py-1.5 text-[11px] gap-1.5",
    md: "px-3.5 py-2 text-xs gap-2",
    lg: "px-4 py-2.5 text-xs sm:text-sm gap-2",
};

export const HudButton: React.FC<HudButtonProps> = ({
                                                        variant = "normal",
                                                        size = "md",
                                                        loading = false,
                                                        disabled,
                                                        leftIcon,
                                                        rightIcon,
                                                        className = "",
                                                        children,
                                                        type = "button",
                                                        ...rest
                                                    }) => {
    const isDisabled = Boolean(disabled || loading);

    return (
        <button
            type={type}
            disabled={isDisabled}
            className={`inline-flex items-center justify-center border font-mono uppercase tracking-wider transition-colors select-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
            {...rest}
        >
            {loading ? <Loader2 size={14} className="animate-spin shrink-0" /> : leftIcon}
            {children && <span>{children}</span>}
            {!loading && rightIcon}
        </button>
    );
};