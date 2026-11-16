import { Badge } from '@/components/ui/badge';
import type { EntryStatus } from '@/types';

const VARIANTS: Record<
    EntryStatus,
    'default' | 'secondary' | 'outline' | 'destructive'
> = {
    published: 'default',
    scheduled: 'secondary',
    draft: 'outline',
    trash: 'destructive',
};

// Small colored label for an entry status.
export function StatusBadge({ status }: { status: EntryStatus }) {
    return (
        <Badge variant={VARIANTS[status]} className="capitalize">
            {status}
        </Badge>
    );
}
