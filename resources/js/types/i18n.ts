import type { TextDirection } from '@/lib/i18n';

export type AdminLocale = {
    code: string;
    name: string;
    englishName: string;
    dir: TextDirection;
};

// The language data every page gets from the server.
export type I18nProps = {
    locale: string;
    dir: TextDirection;
    bundle: string | null;
    fallback: string;
    siteLocale: string;
    userLocale: string | null;
    locales: AdminLocale[];
};
