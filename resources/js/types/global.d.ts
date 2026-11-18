import type { SharedSlots } from '@/components/verso/slots/types';
import type { ViewAsState } from '@/types/access';
import type { Auth } from '@/types/auth';
import type { I18nProps } from '@/types/i18n';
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
            can: Record<string, boolean>;
            viewAs: ViewAsState | null;
            i18n?: I18nProps;
            [key: string]: unknown;
        };
    }
}
