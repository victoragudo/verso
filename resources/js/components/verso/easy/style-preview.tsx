import { Monitor, Smartphone, Tablet } from 'lucide-react';
import { useState } from 'react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { SitePreviewWidths } from '@/types';

type Device = keyof SitePreviewWidths;

const DEVICES: { value: Device; label: string; Icon: typeof Monitor }[] = [
    { value: 'desktop', label: 'Computer', Icon: Monitor },
    { value: 'tablet', label: 'Tablet', Icon: Tablet },
    { value: 'phone', label: 'Phone', Icon: Smartphone },
];

type Props = {
    src: string;
    widths: SitePreviewWidths;
};

// The real home page in a frame, at computer, tablet or phone width.
export function StylePreview({ src, widths }: Props) {
    const [device, setDevice] = useState<Device>('desktop');
    const width = widths[device];

    return (
        <section
            aria-label="Preview"
            className="flex min-w-0 flex-col gap-3 rounded-lg border bg-muted/40 p-3 sm:p-4"
        >
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold">
                    Your site with these picks
                </h2>
                <ToggleGroup
                    type="single"
                    variant="outline"
                    value={device}
                    onValueChange={(value) =>
                        value && setDevice(value as Device)
                    }
                    aria-label="Preview size"
                >
                    {DEVICES.map(({ value, label, Icon }) => (
                        <ToggleGroupItem
                            key={value}
                            value={value}
                            aria-label={label}
                            title={label}
                            className="min-h-10 px-3 md:min-h-9"
                        >
                            <Icon aria-hidden="true" />
                            <span className="hidden sm:inline">{label}</span>
                        </ToggleGroupItem>
                    ))}
                </ToggleGroup>
            </div>
            <div className="flex justify-center overflow-x-auto">
                <iframe
                    title="Preview of your home page with the colors, fonts and style you picked"
                    src={src}
                    className="h-[75vh] min-h-[28rem] max-w-full rounded-md border bg-white shadow-xs transition-[width] duration-200 motion-reduce:transition-none"
                    style={{ width: width ? `${width}px` : '100%' }}
                    data-test="style-preview"
                />
            </div>
        </section>
    );
}
