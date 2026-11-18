import { Monitor, Smartphone, Tablet } from 'lucide-react';
import type { SitePreviewWidths } from '@/types';

// The screen sizes of the previews in Easy mode: computer, tablet and phone.

export type Device = keyof SitePreviewWidths;

export const DEVICES: { value: Device; label: string; Icon: typeof Monitor }[] =
    [
        { value: 'desktop', label: 'Computer', Icon: Monitor },
        { value: 'tablet', label: 'Tablet', Icon: Tablet },
        { value: 'phone', label: 'Phone', Icon: Smartphone },
    ];

// "Phone, 390 pixels wide" or "Computer, full width".
export function deviceLabel(device: Device, width: number | null): string {
    const name = DEVICES.find((item) => item.value === device)?.label ?? '';

    return width ? `${name}, ${width} pixels wide` : `${name}, full width`;
}

// The visible label above a preview frame, so people know which screen they look at.
export function DeviceLabel({
    device,
    width,
}: {
    device: Device;
    width: number | null;
}) {
    return (
        <p
            className="shrink-0 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground"
            data-test="device-label"
        >
            {deviceLabel(device, width)}
        </p>
    );
}
