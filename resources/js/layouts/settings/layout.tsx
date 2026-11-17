import type { PropsWithChildren } from 'react';
import { FilterTabs, PageHeader } from '@/components/verso/ui';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { toUrl } from '@/lib/utils';
import { edit as editAppearance } from '@/routes/appearance';
import { edit } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';

const tabs = [
    { key: 'profile', label: 'Profile', href: toUrl(edit()) },
    { key: 'security', label: 'Security', href: toUrl(editSecurity()) },
    { key: 'appearance', label: 'Appearance', href: toUrl(editAppearance()) },
];

// Account settings frame: page header, tabs and the page below.
export default function SettingsLayout({ children }: PropsWithChildren) {
    const { isCurrentOrParentUrl } = useCurrentUrl();
    const active =
        tabs.find((tab) => isCurrentOrParentUrl(tab.href))?.key ?? 'profile';

    return (
        <>
            <PageHeader
                icon="settings"
                title="Account settings"
                description="Manage your profile, password and how the admin looks."
            />
            <div className="mb-6">
                <FilterTabs tabs={tabs} active={active} label="Settings" />
            </div>
            {/* Cards flow into columns on wide screens; wide cards span the whole row. */}
            <div className="auto-fit-grid items-start gap-6 [--grid-min:36rem]">
                {children}
            </div>
        </>
    );
}
