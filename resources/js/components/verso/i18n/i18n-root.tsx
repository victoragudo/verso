import { usePage } from '@inertiajs/react';
import { DirectionProvider } from '@radix-ui/react-direction';
import { Fragment, useEffect, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { currentLocale, loadLocale, snapshot, subscribe } from '@/lib/i18n';

// Keeps the loaded strings in step with the page language. When the language
// changes (after login or a switch), the new strings load and the app renders
// again from the top, so no component keeps old text.
export function I18nRoot({ children }: { children: ReactNode }) {
    const i18n = usePage().props.i18n;
    const state = useSyncExternalStore(subscribe, snapshot, snapshot);
    const [loading, setLoading] = useState(false);
    const wanted = i18n?.locale ?? state.locale;

    useEffect(() => {
        if (!i18n || i18n.locale === currentLocale()) {
            return;
        }

        let active = true;
        setLoading(true);
        void loadLocale(i18n.locale, i18n.bundle, i18n.dir).then(() => {
            if (active) {
                setLoading(false);
            }
        });

        return () => {
            active = false;
        };
    }, [i18n]);

    if (loading && wanted !== state.locale) {
        return null;
    }

    return (
        <DirectionProvider dir={state.dir}>
            <Fragment key={state.locale}>{children}</Fragment>
        </DirectionProvider>
    );
}
