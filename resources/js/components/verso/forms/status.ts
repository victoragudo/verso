import type { StatusTone } from '@/components/verso/ui';
import type { SubmissionStatus } from './types';

// Badge colors of the submission statuses.
export const STATUS_TONES: Record<SubmissionStatus, StatusTone> = {
    new: 'info',
    read: 'neutral',
    archived: 'neutral',
    spam: 'danger',
};

export function statusLabel(status: SubmissionStatus): string {
    return status.charAt(0).toUpperCase() + status.slice(1);
}
