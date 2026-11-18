import { Button } from '@/components/ui/button';
import { draftTime } from '@/lib/easy/page-drafts';

type Props = {
    savedAt: string;
    onKeep: () => void;
    onDiscard: () => void;
};

// Asks what to do with unsaved changes from an earlier visit: keep editing them or throw them away.
export function DraftBanner({ savedAt, onKeep, onDiscard }: Props) {
    return (
        <div
            role="region"
            aria-label="Unsaved changes"
            className="flex shrink-0 flex-col gap-3 border-b border-warning-text/20 bg-warning-soft px-4 py-3 text-warning-text sm:flex-row sm:items-center sm:justify-between"
            data-test="draft-banner"
        >
            <p className="text-sm font-medium">
                You have unsaved changes from {draftTime(savedAt)}.
            </p>
            <div className="flex flex-wrap gap-2">
                <Button
                    type="button"
                    className="min-h-11 md:min-h-9"
                    onClick={onKeep}
                >
                    Keep editing them
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    className="min-h-11 md:min-h-9"
                    onClick={onDiscard}
                >
                    Throw them away
                </Button>
            </div>
        </div>
    );
}
