import { render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import EntryEdit from '@/pages/admin/content/entries/edit';
import type { Entry } from '@/types';

vi.mock('@inertiajs/react', async () => {
    const { inertiaMock } = await import('@/tests/mocks/inertia');

    // A small useForm stand-in that keeps its first values, like Inertia.
    function useForm<T extends Record<string, unknown>>(initial: T) {
        const [data, setValues] = useState(initial);

        return {
            data,
            setData: (key: keyof T, value: unknown) =>
                setValues((current) => ({ ...current, [key]: value })),
            errors: {},
            processing: false,
            transform: () => undefined,
            put: () => undefined,
            post: () => undefined,
        };
    }

    return { ...inertiaMock, useForm };
});

const contentType = {
    name: 'post',
    label: 'Post',
    pluralLabel: 'Posts',
    hierarchical: false,
    hasArchive: true,
    taxonomies: [],
    icon: 'entries',
};

const savedPost: Entry = {
    id: 42,
    type: 'post',
    title: 'Market Day in Braga',
    slug: 'market-day-in-braga',
    status: 'published',
    blocks: [],
    excerpt: 'Notes and photos from the Saturday market.',
    author: null,
    parent_id: null,
    menu_order: 0,
    published_at: '2026-11-17T08:24:00Z',
    meta: {},
    url: 'https://harborlane.pt/blog/market-day-in-braga',
    created_at: '2026-11-17T08:24:00Z',
    updated_at: '2026-11-17T08:24:00Z',
    deleted_at: null,
};

function props(entry: Entry | null) {
    return {
        contentType,
        entry,
        taxonomies: [],
        parents: [],
        statuses: [
            { value: 'draft' as const, label: 'Draft' },
            { value: 'published' as const, label: 'Published' },
        ],
        revisions: [],
        commentsOpen: true,
        pluginBlocks: [],
        can: { publish: true, delete: true },
    };
}

describe('EntryEdit after create redirects to edit', () => {
    it('shows the saved entry instead of the empty create form', () => {
        const { rerender } = render(<EntryEdit {...props(null)} />);

        expect(screen.getByLabelText('Title')).toHaveValue('');
        expect(
            screen.getByRole('button', { name: 'Publish date' }),
        ).toHaveTextContent('Not set');

        rerender(<EntryEdit {...props(savedPost)} />);

        expect(screen.getByLabelText('Title')).toHaveValue(
            'Market Day in Braga',
        );
        expect(screen.getByLabelText('Excerpt')).toHaveValue(
            'Notes and photos from the Saturday market.',
        );
        expect(
            screen.getByRole('button', { name: 'Publish date' }),
        ).not.toHaveTextContent('Not set');
    });
});
