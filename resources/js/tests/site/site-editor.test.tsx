import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SiteEditorEdit from '@/pages/admin/site-editor/edit';
import SiteEditorIndex from '@/pages/admin/site-editor/index';
import { resetPageProps, router, setPageProps } from '@/tests/mocks/inertia';
import type { Block, PluginBlockDefinition, SitePartSummary } from '@/types';

vi.mock('@inertiajs/react', async () => {
    const { inertiaMock } = await import('@/tests/mocks/inertia');

    return inertiaMock;
});

const header: SitePartSummary = {
    key: 'header',
    label: 'Header',
    status: 'original',
    editedAt: null,
    revisions: 0,
};

const blocks: Block[] = [
    {
        id: 'bar',
        type: 'announcement-bar',
        attrs: { text: 'Saffron buns are back for Lucia' },
    },
];

const siteBlocks: PluginBlockDefinition[] = [
    {
        name: 'announcement-bar',
        label: 'Announcement bar',
        description: 'A short message across the top of the page.',
        fields: [
            {
                name: 'text',
                label: 'Message',
                type: 'text',
                default: '',
                options: [],
                help: 'Keep it short, one line on phones.',
                required: true,
                min: null,
                max: 200,
            },
        ],
        children: false,
    },
];

function renderEditor(part: SitePartSummary = header) {
    return render(
        <SiteEditorEdit
            theme={{ name: 'Ashgrove', slug: 'ashgrove' }}
            part={part}
            blocks={blocks}
            siteBlocks={siteBlocks}
            patterns={[]}
            previewUrl="/admin/site-editor/preview"
            previewWidths={{ desktop: null, tablet: 768, phone: 390 }}
            autosaveDelay={1200}
            undoSteps={50}
        />,
    );
}

beforeEach(() => {
    setPageProps({ auth: { user: { id: 3, name: 'Ingrid Solberg' } } });
    vi.mocked(router.put).mockClear();
    vi.mocked(router.post).mockClear();
    vi.mocked(router.delete).mockClear();
});

afterEach(() => {
    resetPageProps();
    vi.useRealTimers();
});

describe('Site Editor list', () => {
    it('shows each part with its state in plain words', () => {
        render(
            <SiteEditorIndex
                theme={{ name: 'Ashgrove', slug: 'ashgrove' }}
                parts={[
                    header,
                    {
                        key: 'footer',
                        label: 'Footer',
                        status: 'unpublished',
                        editedAt: '2026-11-17T09:30:00+00:00',
                        revisions: 2,
                    },
                ]}
                styles={[]}
                previewUrl="/admin/site-editor/preview"
            />,
        );

        expect(
            screen.getByRole('heading', { name: 'Header' }),
        ).toBeInTheDocument();
        expect(screen.getByText('Theme original')).toBeInTheDocument();
        expect(screen.getByText('Changes not published')).toBeInTheDocument();
        expect(
            screen.getByRole('link', { name: 'Edit footer' }),
        ).toHaveAttribute('href', '/admin/site-editor/footer');
        expect(screen.getByText(/The top of every page/)).toBeInTheDocument();
    });

    it('explains what to do when the theme has no parts', () => {
        render(
            <SiteEditorIndex
                theme={{ name: 'Plain', slug: 'plain' }}
                parts={[]}
                styles={[]}
                previewUrl="/admin/site-editor/preview"
            />,
        );

        expect(
            screen.getByText('This theme has no parts to edit'),
        ).toBeInTheDocument();
    });
});

describe('Header and footer styles', () => {
    const styles = [
        {
            name: 'header',
            label: 'Header',
            chosen: 'classic',
            variants: [
                {
                    key: 'classic',
                    label: 'Classic',
                    description: 'Logo on the left.',
                    part: 'header',
                },
                {
                    key: 'centered',
                    label: 'Centered',
                    description: 'Logo in the middle.',
                    part: 'header-centered',
                },
            ],
        },
    ];

    function renderStyles() {
        render(
            <SiteEditorIndex
                theme={{ name: 'Ashgrove', slug: 'ashgrove' }}
                parts={[header]}
                styles={styles}
                previewUrl="/admin/site-editor/preview"
            />,
        );
    }

    it('previews a picked style before using it', async () => {
        renderStyles();
        const frame = screen.getByTitle(
            'Preview of the picked styles on your home page',
        );
        const use = screen.getByRole('button', { name: 'Use these styles' });

        expect(
            screen.getByRole('radio', { name: /Classic \(in use\)/ }),
        ).toBeChecked();
        expect(use).toBeDisabled();
        expect(frame.getAttribute('src')).toContain(
            'styles%5Bheader%5D=classic',
        );

        await userEvent.click(screen.getByRole('radio', { name: /Centered/ }));

        expect(frame.getAttribute('src')).toContain(
            'styles%5Bheader%5D=centered',
        );
        expect(router.put).not.toHaveBeenCalled();

        await userEvent.click(use);
        expect(router.put).toHaveBeenCalledWith(
            '/admin/site-editor/styles',
            { part: 'header', style: 'centered' },
            expect.objectContaining({ preserveScroll: true }),
        );
    });
});

describe('Site Editor part editor', () => {
    it('previews the home page and switches between device sizes', async () => {
        renderEditor();
        const frame = screen.getByTitle(
            'Preview of the header on your home page',
        );

        expect(frame).toHaveAttribute('src', '/admin/site-editor/preview?v=0');
        expect(frame).toHaveStyle({ width: '100%' });

        await userEvent.click(screen.getByRole('radio', { name: 'Phone' }));
        expect(frame).toHaveStyle({ width: '390px' });

        await userEvent.click(screen.getByRole('radio', { name: 'Tablet' }));
        expect(frame).toHaveStyle({ width: '768px' });
    });

    it('publishes the current blocks', async () => {
        renderEditor();

        await userEvent.click(
            screen.getByRole('button', { name: 'Publish changes' }),
        );

        expect(router.post).toHaveBeenCalledWith(
            '/admin/site-editor/header/publish',
            { blocks },
            expect.objectContaining({ preserveState: true }),
        );
    });

    it('saves a draft on request', async () => {
        renderEditor();

        await userEvent.click(
            screen.getByRole('button', { name: 'Save draft' }),
        );

        expect(router.put).toHaveBeenCalledWith(
            '/admin/site-editor/header',
            { blocks },
            expect.objectContaining({ preserveScroll: true }),
        );
    });

    it('saves a draft by itself after a change and can undo it', () => {
        vi.useFakeTimers();
        renderEditor();
        const undo = screen.getByRole('button', { name: 'Undo' });

        expect(undo).toBeDisabled();

        fireEvent.change(
            screen.getByDisplayValue('Saffron buns are back for Lucia'),
            {
                target: { value: 'Closed on 24 December' },
            },
        );

        expect(router.put).not.toHaveBeenCalled();
        act(() => vi.advanceTimersByTime(1200));

        const [, payload] = vi.mocked(router.put).mock.calls[0];
        expect(JSON.stringify(payload)).toContain('Closed on 24 December');
        expect(undo).toBeEnabled();

        fireEvent.click(undo);
        expect(
            screen.getByDisplayValue('Saffron buns are back for Lucia'),
        ).toBeInTheDocument();
    });

    it('asks before restoring the original', async () => {
        renderEditor({ ...header, status: 'published', revisions: 3 });

        await userEvent.click(
            screen.getByRole('button', { name: 'More actions' }),
        );
        await userEvent.click(
            await screen.findByRole('menuitem', { name: 'Restore original' }),
        );

        expect(router.delete).not.toHaveBeenCalled();
        await userEvent.click(
            screen.getByRole('button', { name: 'Restore original' }),
        );
        expect(router.delete).toHaveBeenCalledWith(
            '/admin/site-editor/header',
            expect.any(Object),
        );
    });

    it('cannot restore a part that was never changed', async () => {
        renderEditor();

        await userEvent.click(
            screen.getByRole('button', { name: 'More actions' }),
        );

        expect(
            await screen.findByRole('menuitem', { name: 'Restore original' }),
        ).toHaveAttribute('data-disabled');
    });
});
