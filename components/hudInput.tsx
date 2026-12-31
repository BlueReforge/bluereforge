"use client";

import React from "react";
import { AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react";

export type HudFieldState = "normal" | "success" | "warning" | "danger";

interface BaseHudFieldProps {
    label: string;
    state?: HudFieldState;
    message?: string;
    required?: boolean;
    dirty?: boolean;
    action?: React.ReactNode;
    containerClassName?: string;
}

export interface HudInputProps
    extends BaseHudFieldProps,
        Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
    multiline?: false;
}

export interface HudTextareaProps
    extends BaseHudFieldProps,
        React.TextareaHTMLAttributes<HTMLTextAreaElement> {
    multiline: true;
}

const BORDER_BY_STATE: Record<HudFieldState, string> = {
    normal: "border-cyan-400/25 focus:border-cyan-400",
    success: "border-emerald-400/60 focus:border-emerald-400",
    warning: "border-amber-400/60 focus:border-amber-400",
    danger: "border-rose-500/70 focus:border-rose-400",
};

const MESSAGE_BY_STATE: Record<HudFieldState, string> = {
    normal: "text-slate-400",
    success: "text-emerald-300",
    warning: "text-amber-300",
    danger: "text-rose-300",
};

export const HudInput: React.FC<HudInputProps | HudTextareaProps> = (props) => {
    const {
        label,
        state = "normal",
        message,
        required,
        dirty,
        action,
        containerClassName = "",
        multiline,
        className = "",
        ...rest
    } = props;

    return (
        <div className={`space-y-1.5 ${containerClassName}`}>
            <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-mono uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                    <span>{label}</span>
                    {required && <span className="text-rose-400">*</span>}
                    {dirty && (
                        <span className="text-[10px] text-amber-300 bg-amber-400/10 border border-amber-400/30 px-1.5 py-0.5">
                            Modifié
                        </span>
                    )}
                </label>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-start gap-2">
                {multiline ? (
                    <textarea
                        required={required}
                        className={`w-full flex-1 border bg-[#040b12] px-3.5 py-2.5 text-sm text-slate-100 outline-none transition-colors ${BORDER_BY_STATE[state]} ${className}`}
                        {...(rest as React.TextareaHTMLAttributes<HTMLTextAreaElement>)}
                    />
                ) : (
                    <input
                        required={required}
                        className={`w-full flex-1 border bg-[#040b12] px-3.5 py-2.5 text-sm text-slate-100 outline-none transition-colors ${BORDER_BY_STATE[state]} ${className}`}
                        {...(rest as React.InputHTMLAttributes<HTMLInputElement>)}
                    />
                )}

                {action && <div className="shrink-0 flex sm:block">{action}</div>}
            </div>

            {message && (
                <p className={`flex items-center gap-1.5 text-xs font-mono ${MESSAGE_BY_STATE[state]}`}>
                    {state === "danger" && <AlertCircle size={13} className="shrink-0" />}
                    {state === "warning" && <AlertTriangle size={13} className="shrink-0" />}
                    {state === "success" && <CheckCircle2 size={13} className="shrink-0" />}
                    <span>{message}</span>
                </p>
            )}
        </div>
    );
};