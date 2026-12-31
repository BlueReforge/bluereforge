import React, { useEffect, useRef, useState } from "react";
import { animate, type JSAnimation } from "animejs";
import { Link } from "../lib/navigation";

export type ButtonVariant = "primary" | "outline" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

type WipeDirection = "in" | "out";

type LinkComponentProps = {
    href: string;
    className?: string;
    children: React.ReactNode;
    onClick?: React.MouseEventHandler<HTMLAnchorElement>;
    onMouseEnter?: React.MouseEventHandler<HTMLAnchorElement>;
    onMouseLeave?: React.MouseEventHandler<HTMLAnchorElement>;
    onFocus?: React.FocusEventHandler<HTMLAnchorElement>;
    onBlur?: React.FocusEventHandler<HTMLAnchorElement>;
    "aria-disabled"?: boolean;
    tabIndex?: number;
};

interface BaseButtonProps {
    children?: React.ReactNode;
    variant?: ButtonVariant;
    size?: ButtonSize;
    /** Renders as a compact icon button and disables background wipe animation */
    asIcon?: boolean;
    /** Left-to-right background wipe via Anime.js (disabled automatically on ghost or asIcon) */
    hasAnimation?: boolean;
    /** Optional override for the wipe background utility */
    wipeClassName?: string;
    /** Initial text/icon color before/after wipe */
    textClassName?: string;
    /** Text/icon color while active (used when blendMode is "none") */
    activeTextClassName?: string;
    /** Use mix-blend-difference across enter/exit */
    blendMode?: "none" | "difference";
    disabled?: boolean;
    leftIcon?: React.ReactNode;
    rightIcon?: React.ReactNode;
    className?: string;
}

type ActionButtonProps = BaseButtonProps &
    Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, keyof BaseButtonProps> & {
    asLink?: false;
    href?: never;
    linkComponent?: never;
};

type LinkButtonProps = BaseButtonProps &
    Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, keyof BaseButtonProps> & {
    asLink: true;
    href: string;
    linkComponent?: React.ComponentType<LinkComponentProps>;
};

export type ButtonProps = ActionButtonProps | LinkButtonProps;

function readScaleX(el: HTMLElement): number {
    const raw = getComputedStyle(el).transform;
    if (!raw || raw === "none") return 0;
    try {
        const m = new DOMMatrixReadOnly(raw);
        return Number.isFinite(m.a) ? Math.min(1, Math.max(0, m.a)) : 0;
    } catch {
        return 0;
    }
}

export const Button: React.FC<ButtonProps> = ({
                                                  children,
                                                  variant = "primary",
                                                  size = "md",
                                                  asIcon = false,
                                                  hasAnimation = false,
                                                  wipeClassName,
                                                  textClassName = "text-foreground",
                                                  activeTextClassName = "text-zinc-950",
                                                  blendMode = "difference",
                                                  disabled = false,
                                                  leftIcon,
                                                  rightIcon,
                                                  className = "",
                                                  ...props
                                              }) => {
    const wipeRef = useRef<HTMLSpanElement | null>(null);
    const animRef = useRef<JSAnimation | null>(null);

    const isAnimatingRef = useRef(false);
    const currentStateRef = useRef<WipeDirection>("out");
    const queuedDirectionRef = useRef<WipeDirection | null>(null);
    const runIdRef = useRef(0);
    const isMountedRef = useRef(true);

    const [isFilled, setIsFilled] = useState(false);
    const [isExiting, setIsExiting] = useState(false);

    const canAnimateWipe = hasAnimation && !asIcon && !disabled;

    const variantWipeBg: Record<ButtonVariant, string> = {
        primary: "bg-foreground",
        outline: "bg-foreground",
        ghost: "bg-foreground/15 backdrop-blur-md",
    };

    const variantBaseSurface: Record<ButtonVariant, string> = {
        primary: "bg-background",
        outline: "bg-transparent backdrop-blur-md",
        ghost: "bg-transparent",
    };

    const borderOverlayStyles: Record<ButtonVariant, string> = {
        primary: "border-transparent",
        outline: "border-foreground/80",
        ghost: "border-transparent",
    };

    const sizeStyles: Record<ButtonSize, { box: string; iconBox: string; gap: string }> = {
        sm: { box: "py-1.5 px-3 text-sm", iconBox: "p-1.5 text-sm", gap: "gap-x-1.5" },
        md: { box: "py-2 px-4 text-base", iconBox: "p-2 text-base", gap: "gap-x-2" },
        lg: { box: "py-2 px-10 text-base", iconBox: "p-2.5 text-base", gap: "gap-x-3" },
    };

    const applyInstantState = (direction: WipeDirection) => {
        runIdRef.current += 1;
        animRef.current?.cancel();
        animRef.current = null;
        isAnimatingRef.current = false;
        queuedDirectionRef.current = null;
        currentStateRef.current = direction;
        setIsExiting(direction === "out");
        setIsFilled(direction === "in");

        if (wipeRef.current) {
            wipeRef.current.style.transformOrigin = direction === "in" ? "left center" : "right center";
            wipeRef.current.style.transform = direction === "in" ? "scaleX(1)" : "scaleX(0)";
        }
    };

    const startWipe = (direction: WipeDirection) => {
        if (!canAnimateWipe || !wipeRef.current) return;

        if (!isAnimatingRef.current && currentStateRef.current === direction) {
            queuedDirectionRef.current = null;
            return;
        }

        if (isAnimatingRef.current) {
            queuedDirectionRef.current = direction;
            return;
        }

        const prefersReducedMotion =
            typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        if (prefersReducedMotion) {
            applyInstantState(direction);
            return;
        }

        const wipeEl = wipeRef.current;
        const fromScale = readScaleX(wipeEl);
        const toScale = direction === "in" ? 1 : 0;

        if (Math.abs(fromScale - toScale) < 0.01) {
            applyInstantState(direction);
            return;
        }

        const token = ++runIdRef.current;
        isAnimatingRef.current = true;
        queuedDirectionRef.current = null;

        wipeEl.style.transformOrigin = direction === "in" ? "left center" : "right center";
        wipeEl.style.transform = `scaleX(${fromScale})`;

        if (direction === "in") {
            setIsExiting(false);
            setIsFilled(true);
        } else {
            setIsExiting(true);
            setIsFilled(false);
        }

        animRef.current?.cancel();
        animRef.current = animate(wipeEl, {
            scaleX: [fromScale, toScale],
            duration: direction === "in" ? 340 : 240,
            ease: direction === "in" ? "outCubic" : "inCubic",
            onComplete: () => {
                if (!isMountedRef.current || token !== runIdRef.current) return;

                currentStateRef.current = direction;
                isAnimatingRef.current = false;
                animRef.current = null;

                if (wipeRef.current) {
                    wipeRef.current.style.transform = `scaleX(${toScale})`;
                }

                if (direction === "out") {
                    setIsFilled(false);
                    setIsExiting(false);
                }

                const nextDirection = queuedDirectionRef.current;
                queuedDirectionRef.current = null;

                if (nextDirection && nextDirection !== currentStateRef.current) {
                    startWipe(nextDirection);
                }
            },
        });
    };

    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
            runIdRef.current += 1;
            animRef.current?.cancel();
        };
    }, []);

    useEffect(() => {
        if (disabled || asIcon) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            applyInstantState("out");
        }
    }, [disabled, asIcon]);

    const disabledStyles = disabled ? "opacity-50 pointer-events-none cursor-not-allowed" : "cursor-pointer";

    const rootClasses = [
        "relative overflow-hidden isolate inline-flex items-center justify-center",
        "select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50",
        asIcon ? sizeStyles[size].iconBox : sizeStyles[size].box,
        variantBaseSurface[variant],
        textClassName,
        disabledStyles,
        className,
    ]
        .filter(Boolean)
        .join(" ");

    const resolvedWipeBg = wipeClassName ?? variantWipeBg[variant];

    const textColorClasses =
        blendMode === "difference" && !asIcon
            ? "mix-blend-difference text-white"
            : isFilled && !asIcon
                ? activeTextClassName
                : textClassName;

    const colorTransitionClass =
        blendMode === "difference" || asIcon || isExiting ? "transition-none" : "transition-colors duration-150";

    const layers = (
        <>
            {canAnimateWipe && (
                <span
                    ref={wipeRef}
                    aria-hidden="true"
                    style={{ transform: "scaleX(0)", transformOrigin: "left center" }}
                    className={`pointer-events-none absolute inset-0 z-1 will-change-transform ${resolvedWipeBg}`}
                />
            )}

            <span
                className={`relative z-2 inline-flex items-center justify-center ${
                    asIcon ? "" : sizeStyles[size].gap
                } ${textColorClasses} ${colorTransitionClass}`}
            >
                {leftIcon && <span className="shrink-0">{leftIcon}</span>}
                {children !== undefined && children !== null && <span className="leading-relaxed">{children}</span>}
                {rightIcon && <span className="shrink-0">{rightIcon}</span>}
            </span>
            <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 z-3 border ${borderOverlayStyles[variant]}`}
            />
        </>
    );

    if (props.asLink) {
        const {
            asLink: _asLink,
            href,
            linkComponent,
            onClick,
            onMouseEnter,
            onMouseLeave,
            onFocus,
            onBlur,
            ...anchorProps
        } = props;

        const LinkTag = (linkComponent ?? Link) as React.ComponentType<LinkComponentProps>;

        return (
            <LinkTag
                href={disabled ? "" : href}
                aria-disabled={disabled ? true : undefined}
                tabIndex={disabled ? -1 : undefined}
                onClick={(e) => {
                    if (disabled) {
                        e.preventDefault();
                        return;
                    }
                    applyInstantState("out");
                    onClick?.(e);
                }}
                onMouseEnter={(e) => {
                    onMouseEnter?.(e);
                    startWipe("in");
                }}
                onMouseLeave={(e) => {
                    onMouseLeave?.(e);
                    startWipe("out");
                }}
                onFocus={(e) => {
                    onFocus?.(e);
                    startWipe("in");
                }}
                onBlur={(e) => {
                    onBlur?.(e);
                    startWipe("out");
                }}
                className={rootClasses}
                {...(anchorProps as Partial<LinkComponentProps>)}
            >
                {layers}
            </LinkTag>
        );
    }

    const { asLink: _asLink, type = "button", onMouseEnter, onMouseLeave, onFocus, onBlur, ...buttonProps } = props;

    return (
        <button
            type={type}
            disabled={disabled}
            onMouseEnter={(e) => {
                onMouseEnter?.(e);
                startWipe("in");
            }}
            onMouseLeave={(e) => {
                onMouseLeave?.(e);
                startWipe("out");
            }}
            onFocus={(e) => {
                onFocus?.(e);
                startWipe("in");
            }}
            onBlur={(e) => {
                onBlur?.(e);
                startWipe("out");
            }}
            className={rootClasses}
            {...buttonProps}
        >
            {layers}
        </button>
    );
};