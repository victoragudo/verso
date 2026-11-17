import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { vi } from 'vitest';

// A light stand-in for @inertiajs/react, so components render without a server.
type PageProps = Record<string, unknown>;

const defaultProps: PageProps = {
    name: 'Verso',
    siteName: 'Harbor Lane Bakery',
    siteTimezone: 'UTC',
    auth: { user: null },
    sidebarOpen: true,
    versoNav: [],
};

let pageProps: PageProps = { ...defaultProps };

// Changes the props that usePage() returns in the next render.
export function setPageProps(props: PageProps): void {
    pageProps = { ...defaultProps, ...props };
}

export function resetPageProps(): void {
    pageProps = { ...defaultProps };
}

export const router = {
    visit: vi.fn(),
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    reload: vi.fn(),
};

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
    children?: ReactNode;
    method?: string;
    as?: string;
    preserveScroll?: boolean;
    preserveState?: boolean;
};

// Renders an Inertia link as a plain anchor and drops Inertia-only props.
export function Link({
    href,
    children,
    method,
    as,
    preserveScroll,
    preserveState,
    ...rest
}: LinkProps) {
    void as;
    void preserveScroll;
    void preserveState;

    return (
        <a href={href} data-method={method} {...rest}>
            {children}
        </a>
    );
}

export function usePage() {
    return { props: pageProps, url: '/admin', component: 'admin/dashboard' };
}

export function Head({ title }: { title?: string }) {
    return title ? <title>{title}</title> : null;
}

export const inertiaMock = { Link, usePage, router, Head };
