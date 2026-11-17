import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Dashboard from '@/pages/admin/core/dashboard';
import { setPageProps } from '@/tests/mocks/inertia';

vi.mock(
    '@inertiajs/react',
    async () => (await import('@/tests/mocks/inertia')).inertiaMock,
);

beforeEach(() => {
    setPageProps({
        auth: { user: { name: 'Ines Navarro' } },
    });
});

describe('Dashboard notices', () => {
    it('shows a notice above the stats', () => {
        render(
            <Dashboard
                stats={[]}
                panels={[]}
                notices={[
                    {
                        key: 'core-update',
                        icon: 'updates',
                        title: 'Verso 1.2.0 is available',
                        description:
                            'You run Verso 1.1.4. Read what is new and update in one click.',
                        href: '/admin/updates',
                        action: 'See the update',
                        tone: 'info',
                    },
                ]}
            />,
        );

        expect(screen.getByRole('status')).toHaveTextContent(
            'Verso 1.2.0 is available',
        );
        expect(
            screen.getByRole('link', { name: 'See the update' }),
        ).toHaveAttribute('href', '/admin/updates');
    });

    it('shows no notice box without notices', () => {
        render(<Dashboard stats={[]} panels={[]} />);

        expect(screen.queryByRole('status')).toBeNull();
        expect(
            screen.getByRole('heading', { name: 'Welcome back, Ines' }),
        ).toBeInTheDocument();
    });
});
