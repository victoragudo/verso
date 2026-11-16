import { Head } from '@inertiajs/react';
import AppearanceTabs from '@/components/appearance-tabs';
import { SectionCard } from '@/components/verso/ui';
import { edit as editAppearance } from '@/routes/appearance';

// Account page to pick light, dark or system theme.
export default function Appearance() {
    return (
        <>
            <Head title="Appearance settings" />

            <SectionCard
                title="Appearance"
                description="Choose how the admin looks on this device."
            >
                <AppearanceTabs />
            </SectionCard>
        </>
    );
}

Appearance.layout = {
    breadcrumbs: [
        {
            title: 'Appearance settings',
            href: editAppearance(),
        },
    ],
};
