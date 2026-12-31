import { useEffect, useState } from "react";
import { fetchSection, type ContentCardItem, type SectionKey } from "../lib/studioApi";

export function useSectionData<T = ContentCardItem>(section: SectionKey, fallback: T[]) {
    const [items, setItems] = useState<T[]>(fallback);
    const [loading, setLoading] = useState(true);
    const [updatedAt, setUpdatedAt] = useState<string | null>(null);

    useEffect(() => {
        let active = true;
        fetchSection<T[]>(section)
            .then((doc) => {
                if (!active) return;
                const remote = Array.isArray(doc.data)
                    ? doc.data
                    : Array.isArray(doc.items)
                        ? doc.items
                        : [];

                if (remote.length > 0) {
                    setItems(remote);
                }
                setUpdatedAt(doc.updatedAt ?? null);
            })
            .catch(() => {
                // Keep static fallback if backend is offline or section not yet published
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [section]);

    return { items, loading, updatedAt };
}