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

// Block types that ship with Verso. Plugins can register more.
export type CoreBlockType =
    | 'paragraph'
    | 'heading'
    | 'list'
    | 'quote'
    | 'code'
    | 'image'
    | 'gallery'
    | 'embed'
    | 'columns'
    | 'column'
    | 'separator'
    | 'button'
    | 'html'
    | 'table'
    | 'video';

// One image stored inside a gallery block.
export type GalleryImage = {
    mediaId: number | null;
    src: string;
    alt: string;
    caption?: string;
    width?: number | null;
    height?: number | null;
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

export type MediaKind = 'image' | 'video' | 'audio' | 'document';

// A media item as the media library and the picker send it.
export type MediaLibraryItem = MediaItem & {
    path: string;
    type: MediaKind;
    thumbnail_url: string | null;
    uploaded_by: string | null;
    created_at: string | null;
    can: { update: boolean; delete: boolean };
};

// An entry that uses a media file.
export type MediaUsageEntry = {
    id: number;
    title: string;
    type: string;
    trashed: boolean;
    edit_url: string;
};

export type MediaDetail = MediaLibraryItem & {
    usage: MediaUsageEntry[];
};

export type MediaLibraryPage = {
    data: MediaLibraryItem[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    next_page_url: string | null;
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
