import { StatusBadge } from '@/components/verso/ui/status-badge';
import type { StatusTone } from '@/components/verso/ui/status-badge';
import type { EntryStatus } from '@/types';

const TONES: Record<EntryStatus, StatusTone> = {
    published: 'success',
    scheduled: 'info',
    draft: 'neutral',
    trash: 'danger',
};

// Soft colored label for an entry status.
export function EntryStatusBadge({ status }: { status: EntryStatus }) {
    return (
        <StatusBadge tone={TONES[status]} className="capitalize">
            {status}
        </StatusBadge>
    );
}
