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

export type UserRole =
    | 'admin'
    | 'editor'
    | 'author'
    | 'contributor'
    | 'subscriber';

export type RoleOption = {
    value: UserRole;
    label: string;
};

// One row of the users admin list.
export type AdminUser = {
    id: number;
    name: string;
    email: string;
    role: UserRole;
    role_label: string;
    invited: boolean;
    entries_count: number;
    created_at: string | null;
    is_self: boolean;
};

export type CommentStatus = 'pending' | 'approved' | 'spam' | 'trash';

// One row of the comments moderation list.
export type AdminComment = {
    id: number;
    status: CommentStatus;
    author_name: string;
    author_email: string | null;
    author_url: string | null;
    is_member: boolean;
    body: string;
    excerpt: string;
    parent_id: number | null;
    entry: { id: number; title: string; url: string | null } | null;
    created_at: string | null;
};
