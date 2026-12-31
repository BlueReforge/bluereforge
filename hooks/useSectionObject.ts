import { useEffect, useState } from "react";
import { checkBackendHealth, fetchSection, getWsUrl, type SectionKey } from "../lib/studioApi";

interface WsSectionEvent {
    type?: string;
    section?: string;
    data?: unknown;
}

const MAX_WS_FAILS = 2;
const PROBE_MS = 30000;

export function useSectionObject<T>(section: SectionKey) {
    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        let ws: WebSocket | null = null;
        let timer: number | null = null;
        let hasConnectedOnce = false;
        let failedAttempts = 0;

        const clearTimer = () => {
            if (timer !== null) {
                window.clearTimeout(timer);
                timer = null;
            }
        };

        const syncNow = () => {
            fetchSection<T>(section)
                .then((doc) => {
                    if (!active) return;
                    const next = (doc.data ?? null) as T | null;
                    if (next !== null) setData(next);
                })
                .catch(() => {
                    // Keep existing rendered content if both API and fallback fail
                })
                .finally(() => {
                    if (active) setLoading(false);
                });
        };

        const scheduleProbe = () => {
            clearTimer();
            timer = window.setTimeout(async () => {
                if (!active) return;
                if (await checkBackendHealth(1200)) {
                    failedAttempts = 0;
                    syncNow();
                    connect();
                } else {
                    scheduleProbe();
                }
            }, PROBE_MS);
        };

        const connect = () => {
            if (!active) return;
            try {
                ws = new WebSocket(getWsUrl());
            } catch {
                scheduleProbe();
                return;
            }

            ws.onopen = () => {
                if (!active) return;
                failedAttempts = 0;
                if (hasConnectedOnce) syncNow();
                hasConnectedOnce = true;
            };

            ws.onmessage = (event) => {
                if (!active) return;
                try {
                    const payload = JSON.parse(event.data) as WsSectionEvent;
                    if (payload.type === "section_updated" && payload.section === section) {
                        setData((payload.data ?? null) as T | null);
                    }
                } catch {
                    // ignore malformed frames
                }
            };

            ws.onclose = () => {
                if (!active) return;
                ws = null;
                failedAttempts += 1;
                if (failedAttempts >= MAX_WS_FAILS) {
                    scheduleProbe();
                    return;
                }
                const delay = Math.min(15000, 1500 * Math.pow(1.6, failedAttempts));
                timer = window.setTimeout(connect, delay);
            };
        };

        syncNow();
        void checkBackendHealth(1200).then((online) => {
            if (!active) return;
            if (online) connect();
            else scheduleProbe();
        });

        return () => {
            active = false;
            clearTimer();
            ws?.close();
        };
    }, [section]);

    return { data, loading };
}