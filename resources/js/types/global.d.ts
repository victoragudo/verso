import type { SharedSlots } from '@/components/verso/slots/types';
import type { Auth } from '@/types/auth';
import type { VersoNavItem } from '@/types/verso';

declare module 'react' {
    interface InputHTMLAttributes<T> {
        passwordrules?: string;
    }
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            siteName: string;
            siteTimezone: string;
            versoVersion: string;
            auth: Auth;
            sidebarOpen: boolean;
            versoNav: VersoNavItem[];
            versoSlots?: SharedSlots;
            [key: string]: unknown;
        };
    }
}
