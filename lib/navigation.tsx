"use client";

import React, { useCallback } from "react";
import { Link as RouterLink, type LinkProps as RouterLinkProps } from "react-router";
import { useLenis } from "./smoothScrollProvider";
import { useRouteTransition } from "./routeTransition";

export interface LinkProps extends Omit<RouterLinkProps, "to"> {
    href: string;
    /** Optional callback triggered right before client-side navigation (e.g. closing a drawer) */
    onNavigate?: () => void;
    /** Lenis offset applied when scrolling to `#hash` targets */
    hashOffset?: number;
    /** Optional label shown in the route transition curtain */
    pageLabel?: string;
}

const EXTERNAL_PROTOCOL_RE = /^(https?:\/\/|mailto:|tel:|sms:)/i;

export function isExternalHref(href: string): boolean {
    return EXTERNAL_PROTOCOL_RE.test(href) || href.startsWith("//");
}

function isModifiedClick(e: React.MouseEvent<HTMLAnchorElement>): boolean {
    return e.metaKey || e.altKey || e.ctrlKey || e.shiftKey || e.button !== 0;
}

export const Link = React.forwardRef<HTMLAnchorElement, LinkProps>(
    (
        {
            href,
            target,
            rel,
            onClick,
            onNavigate,
            hashOffset = -80,
            pageLabel,
            replace,
            state,
            preventScrollReset,
            relative,
            viewTransition,
            children,
            ...rest
        },
        ref
    ) => {
        const { lenis, scrollTo } = useLenis();
        const { navigateWithTransition } = useRouteTransition();

        const isEmpty = !href;
        const isExternal = !isEmpty && isExternalHref(href);
        const isHashOnly = !isEmpty && href.startsWith("#");
        const isNewTab = target === "_blank";

        const handleClick = useCallback(
            (e: React.MouseEvent<HTMLAnchorElement>) => {
                onClick?.(e);
                if (e.defaultPrevented) return;

                if (isEmpty) {
                    e.preventDefault();
                    return;
                }

                if (isExternal || isNewTab || isModifiedClick(e)) {
                    return;
                }

                if (isHashOnly) {
                    e.preventDefault();
                    onNavigate?.();
                    if (lenis) {
                        scrollTo(href, { offset: hashOffset });
                    } else {
                        document.querySelector(href)?.scrollIntoView({ behavior: "smooth" });
                    }
                    return;
                }

                e.preventDefault();
                onNavigate?.();
                navigateWithTransition(href, { replace, label: pageLabel });
            },
            [
                onClick,
                isEmpty,
                isExternal,
                isNewTab,
                isHashOnly,
                onNavigate,
                lenis,
                scrollTo,
                href,
                hashOffset,
                navigateWithTransition,
                replace,
                pageLabel,
            ]
        );

        const resolvedRel = isNewTab ? rel ?? "noopener noreferrer" : rel;

        if (isEmpty) {
            return (
                <a
                    ref={ref}
                    href={undefined}
                    aria-disabled="true"
                    tabIndex={-1}
                    onClick={handleClick}
                    {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
                >
                    {children}
                </a>
            );
        }

        if (isExternal || isHashOnly) {
            return (
                <a
                    ref={ref}
                    href={href}
                    target={target}
                    rel={resolvedRel}
                    onClick={handleClick}
                    {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
                >
                    {children}
                </a>
            );
        }

        return (
            <RouterLink
                ref={ref}
                to={href}
                target={target}
                rel={resolvedRel}
                replace={replace}
                state={state}
                preventScrollReset={preventScrollReset}
                relative={relative}
                viewTransition={viewTransition}
                onClick={handleClick}
                {...rest}
            >
                {children}
            </RouterLink>
        );
    }
);

Link.displayName = "Link";