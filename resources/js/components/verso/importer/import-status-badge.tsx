import { cn } from '@/lib/utils';
import type { ImportStatus } from '@/types';

const COLORS: Record<ImportStatus, string> = {
    pending: 'bg-zinc-100 text-zinc-700',
    running: 'bg-amber-50 text-amber-700',
    completed: 'bg-green-50 text-green-700',
    failed: 'bg-red-50 text-red-700',
};

// Soft colored label for the status of an import run.
export function ImportStatusBadge({
    status,
    label,
}: {
    status: ImportStatus;
    label: string;
}) {
    return (
        <span
            className={cn(
                'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium',
                COLORS[status],
            )}
        >
            {label}
        </span>
    );
}

// Thin bar that shows how much of an import is done.
export function ImportProgress({ percent }: { percent: number | null }) {
    const value = percent ?? 0;

    return (
        <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent ?? undefined}
            className="h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
        >
            <div
                className={cn(
                    'h-full rounded-full bg-blue-600 transition-[width] duration-500',
                    percent === null && 'animate-pulse',
                )}
                style={{ width: `${percent === null ? 100 : value}%` }}
            />
        </div>
    );
}
