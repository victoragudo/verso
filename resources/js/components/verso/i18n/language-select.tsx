import { Languages } from 'lucide-react';
import { useId } from 'react';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { SITE_LANGUAGE, useAdminLanguage } from './use-admin-language';

// A native select with every admin language, for the login screens, the
// installer and the profile page. With withSiteChoice it also offers "Same as
// the site". Each language shows its own name, marked with its lang.
export function LanguageSelect({
    withSiteChoice = false,
    showLabel = false,
    className,
    onChange,
}: {
    withSiteChoice?: boolean;
    showLabel?: boolean;
    className?: string;
    onChange?: (locale: string) => void;
}) {
    const id = useId();
    const { locales, current, chosen, siteName, saving, choose } =
        useAdminLanguage();
    const value = withSiteChoice ? chosen : current;

    if (locales.length < 2) {
        return null;
    }

    return (
        <div className={cn('flex items-center gap-2', className)}>
            <Languages
                className="size-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
            />
            <label
                htmlFor={id}
                className={cn(
                    'text-sm text-muted-foreground',
                    !showLabel && 'sr-only',
                )}
            >
                {t('Language')}
            </label>
            <select
                id={id}
                value={value}
                disabled={saving}
                onChange={(event) => {
                    onChange?.(event.target.value);
                    choose(event.target.value);
                }}
                className="h-10 min-w-0 rounded-md border border-input bg-card ps-2 pe-8 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50 md:h-9"
            >
                {withSiteChoice && (
                    <option value={SITE_LANGUAGE}>
                        {t('Same as the site ({language})', {
                            language: siteName,
                        })}
                    </option>
                )}
                {locales.map((locale) => (
                    <option
                        key={locale.code}
                        value={locale.code}
                        lang={locale.code}
                    >
                        {locale.name}
                    </option>
                ))}
            </select>
        </div>
    );
}
