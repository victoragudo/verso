import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type { MediaItem } from '@/types';

// Simple stand-in for the media picker. The Media module replaces it.
export type MediaPickerProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSelect: (media: MediaItem) => void;
    accept?: 'image' | 'video' | 'any';
};

export function MediaPicker({
    open,
    onOpenChange,
    accept = 'any',
}: MediaPickerProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Media library</DialogTitle>
                    <DialogDescription>
                        {accept === 'any'
                            ? 'Pick a file.'
                            : `Pick a file of type ${accept}.`}
                    </DialogDescription>
                </DialogHeader>
                <p className="py-8 text-center text-sm text-muted-foreground">
                    No media yet.
                </p>
            </DialogContent>
        </Dialog>
    );
}

export default MediaPicker;
