import { createInertiaApp } from '@inertiajs/react';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { registerEasySlots } from '@/components/verso/easy/slots';
import { loadPluginModules, registerCoreSlots } from '@/components/verso/slots';
import { initializeTheme } from '@/hooks/use-appearance';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { pageTitle } from '@/lib/page-title';

// Pages that draw their own full screen frame instead of the admin shell.
const FULL_SCREEN_PAGES = [
    'admin/content/entries/edit',
    'admin/easy/page-editor',
    'admin/site-editor/edit',
];

// Admin slot components: core ones first, then plugins/*/resources/js/index.tsx.
registerCoreSlots();
registerEasySlots();
loadPluginModules();

void createInertiaApp({
    title: pageTitle,
    layout: (name) => {
        switch (true) {
            case name.startsWith('install/'):
                return undefined;
            case name.startsWith('auth/'):
                return AuthLayout;
            case FULL_SCREEN_PAGES.includes(name):
                return null;
            case name.startsWith('settings/'):
                return [AppLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                {app}
                <Toaster />
            </TooltipProvider>
        );
    },
    progress: {
        color: '#4B5563',
    },
});

// This will set light / dark mode on load...
initializeTheme();
