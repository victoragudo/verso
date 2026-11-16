import { StatusBadge } from '@/components/verso/ui/status-badge';
import type { StatusTone } from '@/components/verso/ui/status-badge';
import type { CommentStatus } from '@/types';

const TONES: Record<CommentStatus, StatusTone> = {
    approved: 'success',
    pending: 'warning',
    spam: 'danger',
    trash: 'neutral',
};

// Soft colored label for a comment status.
export function CommentStatusBadge({ status }: { status: CommentStatus }) {
    return (
        <StatusBadge tone={TONES[status]} className="capitalize">
            {status}
        </StatusBadge>
    );
}
