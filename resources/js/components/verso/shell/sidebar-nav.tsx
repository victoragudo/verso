import { Link, usePage } from '@inertiajs/react';
import { ExternalLink } from 'lucide-react';
import { useMemo } from 'react';
import { VersoLogo } from '@/components/verso/brand/verso-logo';
import { VersoIcon } from '@/components/verso/icons';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn } from '@/lib/utils';
import { home } from '@/routes';
import { dashboard } from '@/routes/admin';
import { activeNavKey, groupNavItems } from './nav-groups';

type Props = {
    onNavigate?: () => void;
};

// The sidebar body: site block, grouped links and a link to the public site.
export function SidebarNav({ onNavigate }: Props) {
    const { versoNav, siteName } = usePage().props;
    const { currentUrl } = useCurrentUrl();
    const sections = useMemo(() => groupNavItems(versoNav), [versoNav]);
    const activeKey = activeNavKey(versoNav, currentUrl);
    const name = siteName || 'Verso';

    return (
        <div className="flex h-full flex-col">
            <div className="flex h-14 shrink-0 items-center border-b border-sidebar-border px-3">
                <Link
                    href={dashboard()}
                    onClick={onNavigate}
                    className="flex min-h-10 min-w-0 flex-1 items-center gap-2.5 rounded-md px-2 transition-colors hover:bg-sidebar-accent"
                >
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
                        <VersoLogo className="size-[18px]" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-foreground">
                            {name}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                            Site admin
                        </span>
                    </span>
                </Link>
            </div>

            <nav
                aria-label="Admin"
                className="flex-1 overflow-y-auto overscroll-contain px-3 py-4"
            >
                {sections.map((section) => (
                    <div key={section.group} className="mb-5 last:mb-0">
                        {section.label && (
                            <p className="mb-1 px-2.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                {section.label}
                            </p>
                        )}
                        <ul className="space-y-0.5">
                            {section.items.map((item) => {
                                const isActive = item.key === activeKey;

                                return (
                                    <li key={item.key}>
                                        <Link
                                            href={item.href}
                                            prefetch
                                            onClick={onNavigate}
                                            aria-current={
                                                isActive ? 'page' : undefined
                                            }
                                            className={cn(
                                                'group flex min-h-10 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors lg:min-h-9',
                                                isActive
                                                    ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                                                    : 'text-sidebar-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground',
                                            )}
                                        >
                                            <VersoIcon
                                                name={item.icon}
                                                size={18}
                                                className={cn(
                                                    'shrink-0',
                                                    isActive
                                                        ? 'text-sidebar-primary'
                                                        : 'text-muted-foreground group-hover:text-sidebar-accent-foreground',
                                                )}
                                            />
                                            <span className="truncate">
                                                {item.label}
                                            </span>
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ))}
            </nav>

            <div className="shrink-0 border-t border-sidebar-border p-3">
                <a
                    href={home().url}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex min-h-10 items-center gap-2.5 rounded-md px-2.5 text-sm text-sidebar-foreground transition-colors hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground lg:min-h-9"
                >
                    <VersoIcon
                        name="site"
                        size={18}
                        className="shrink-0 text-muted-foreground group-hover:text-sidebar-accent-foreground"
                    />
                    <span className="flex-1">View site</span>
                    <ExternalLink className="size-3.5 text-muted-foreground" />
                </a>
            </div>
        </div>
    );
}
