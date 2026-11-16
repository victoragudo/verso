import { cn } from '@/lib/utils';
import type { CommentStatus } from '@/types';

const STYLES: Record<CommentStatus, string> = {
    approved: 'bg-green-50 text-green-700',
    pending: 'bg-amber-50 text-amber-700',
    spam: 'bg-red-50 text-red-700',
    trash: 'bg-zinc-100 text-zinc-700',
};

// Soft colored label for a comment status.
export function CommentStatusBadge({ status }: { status: CommentStatus }) {
    return (
        <span
            className={cn(
                'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium capitalize',
                STYLES[status],
            )}
        >
            {status}
        </span>
    );
}
