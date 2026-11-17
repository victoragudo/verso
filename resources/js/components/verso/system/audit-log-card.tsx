import { SectionCard, SiteDate } from '@/components/verso/ui';
import type { AuditEntry } from './types';

const ACTIONS: Record<AuditEntry['action'], string> = {
    update: 'changed',
    reset: 'reset',
    ini_write: 'wrote PHP limits to',
    permissions_fix: 'fixed permissions',
};

function show(value: unknown): string {
    if (value === null || value === undefined) {
        return 'empty';
    }

    if (typeof value === 'object') {
        return Array.isArray(value)
            ? value.join(', ')
            : Object.entries(value as Record<string, unknown>)
                  .map(([key, item]) => `${key} ${JSON.stringify(item)}`)
                  .join(', ');
    }

    return typeof value === 'string' ? value : JSON.stringify(value);
}

// The last changes made in System settings and on the Server health page.
export function AuditLogCard({ entries }: { entries: AuditEntry[] }) {
    return (
        <SectionCard
            icon="clock"
            title="Recent changes"
            description="Who changed what, newest first."
        >
            {entries.length === 0 ? (
                <p className="text-sm text-muted-foreground">No change yet.</p>
            ) : (
                <ol className="grid gap-3 text-sm">
                    {entries.map((entry) => (
                        <li
                            key={entry.id}
                            className="grid min-w-0 gap-0.5 border-b pb-3 last:border-b-0 last:pb-0"
                        >
                            <p className="min-w-0 break-words">
                                <span className="font-medium">
                                    {entry.user ?? 'Someone'}
                                </span>{' '}
                                {ACTIONS[entry.action]}{' '}
                                {entry.action === 'ini_write' ? (
                                    <span className="font-mono text-xs">
                                        {show(entry.details?.file)}
                                    </span>
                                ) : (
                                    entry.key && (
                                        <span className="font-medium">
                                            {entry.label ?? entry.key}
                                        </span>
                                    )
                                )}
                            </p>
                            {(entry.action === 'update' ||
                                entry.action === 'reset') && (
                                <p className="break-words text-muted-foreground tabular-nums">
                                    {show(entry.old)} → {show(entry.new)}
                                </p>
                            )}
                            {entry.action === 'ini_write' && (
                                <p className="break-words text-muted-foreground">
                                    {show(entry.new)}
                                </p>
                            )}
                            <SiteDate
                                iso={entry.at}
                                className="text-xs text-muted-foreground"
                            />
                        </li>
                    ))}
                </ol>
            )}
        </SectionCard>
    );
}
