import type { StatusTone } from '@/components/verso/ui';
import type { SitePartStatus } from '@/types';

// Plain words and a color for each state of a header, footer or other part.
export const PART_STATUS: Record<
    SitePartStatus,
    { label: string; tone: StatusTone }
> = {
    original: { label: 'Theme original', tone: 'neutral' },
    unpublished: { label: 'Changes not published', tone: 'warning' },
    published: { label: 'Published', tone: 'success' },
};
