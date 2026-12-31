"use client";

import type { SectionKey } from "../../lib/studioApi";

// Shared metadata returned by the Rust backend for every section JSON file
export interface SectionMeta {
    updatedAt: string | null;
    updatedBy: string | null;
}

// Common contract passed from admin.tsx into every section editor component
export interface SectionEditorProps {
    section: SectionKey;
    initialData: unknown;
    meta: SectionMeta;
    onMetaChange: (meta: SectionMeta) => void;
    onBackendOffline: () => void;
    onSessionExpired: () => void;
    onError: (message: string | null) => void;
}