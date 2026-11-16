// Shared Verso types used by the admin UI and every module.

export type VersoNavItem = {
    key: string;
    label: string;
    href: string;
    icon: string;
};

export type DashboardStat = {
    key: string;
    label: string;
    value: number;
    href: string | null;
};

// One block of entry content. See "Blocks" in docs/ARCHITECTURE.md.
export type Block = {
    id: string;
    type: string;
    attrs: Record<string, unknown>;
    content?: string;
    children?: Block[];
};

export type MediaItem = {
    id: number;
    url: string;
    filename: string;
    mime_type: string;
    size: number;
    width: number | null;
    height: number | null;
    alt: string | null;
    caption: string | null;
};

export type EntryStatus = 'draft' | 'scheduled' | 'published' | 'trash';

export type ContentTypeInfo = {
    name: string;
    label: string;
    pluralLabel: string;
    hierarchical: boolean;
    hasArchive: boolean;
    taxonomies: string[];
};

export type TaxonomyInfo = {
    name: string;
    label: string;
    pluralLabel: string;
    hierarchical: boolean;
};

export type Term = {
    id: number;
    taxonomy: string;
    name: string;
    slug: string;
    parent_id: number | null;
    description: string | null;
    entries_count?: number;
    url?: string;
};

export type EntryAuthor = {
    id: number;
    name: string;
};

export type Entry = {
    id: number;
    type: string;
    title: string;
    slug: string;
    status: EntryStatus;
    blocks: Block[];
    excerpt: string | null;
    author: EntryAuthor | null;
    parent_id: number | null;
    menu_order: number;
    published_at: string | null;
    meta: Record<string, unknown>;
    url: string;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
    terms?: Record<string, number[]>;
};

export type RevisionSummary = {
    id: number;
    title: string;
    author: string | null;
    created_at: string;
};

export type Paginated<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: { url: string | null; label: string; active: boolean }[];
};

export type ImportStatus = 'pending' | 'running' | 'completed' | 'failed';

// One import run, as listed on the import page.
export type ImportSummary = {
    id: number;
    status: ImportStatus;
    status_label: string;
    original_name: string;
    processed: number;
    total: number | null;
    percent: number | null;
    user: string | null;
    created_at: string | null;
    finished_at: string | null;
};

// Counts for one kind of content in an import report.
export type ImportReportRow = {
    kind: string;
    created: number;
    updated: number;
    skipped: number;
    failed: number;
};

export type ImportReport = {
    rows: ImportReportRow[];
    messages: string[];
    dropped_messages: number;
};

export type ImportDetail = ImportSummary & {
    report: ImportReport | null;
    error: string | null;
    started_at: string | null;
    duration: number | null;
};
