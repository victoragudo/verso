// Unit helpers for System settings. Values are stored in a base unit (like KB)
// and people can type them in a bigger one (like MB).

const FACTORS: Record<string, number> = {
    bytes: 1,
    kb: 1024,
    mb: 1024 ** 2,
    gb: 1024 ** 3,
    ms: 1,
    seconds: 1000,
    minutes: 60_000,
    hours: 3_600_000,
    days: 86_400_000,
};

const LABELS: Record<string, string> = {
    bytes: 'bytes',
    kb: 'KB',
    mb: 'MB',
    gb: 'GB',
    ms: 'ms',
    seconds: 'seconds',
    minutes: 'minutes',
    hours: 'hours',
    days: 'days',
    items: 'items',
    characters: 'characters',
    pixels: 'pixels',
    percent: '%',
    requests: 'requests',
    none: '',
};

const SIZE_UNITS = ['bytes', 'kb', 'mb', 'gb'];
const TIME_UNITS = ['ms', 'seconds', 'minutes', 'hours', 'days'];

// Short name of a unit, like "MB".
export function unitLabel(unit: string): string {
    return LABELS[unit] ?? unit;
}

// Units a value can be typed in: the stored unit and the bigger ones of the same kind.
export function unitChoices(unit: string): string[] {
    const list = SIZE_UNITS.includes(unit)
        ? SIZE_UNITS
        : TIME_UNITS.includes(unit)
          ? TIME_UNITS
          : [unit];
    const start = list.indexOf(unit);

    return list.slice(start, start + 4);
}

function factor(unit: string): number {
    return FACTORS[unit] ?? 1;
}

// A stored value shown in another unit, with at most two decimals.
export function toDisplay(
    value: number,
    unit: string,
    display: string,
): number {
    return Math.round((value * factor(unit) * 100) / factor(display)) / 100;
}

// A typed value turned back into the stored unit (whole numbers only).
export function fromDisplay(
    value: number,
    unit: string,
    display: string,
): number {
    return Math.round((value * factor(display)) / factor(unit));
}

// The biggest unit that shows the value as a whole number, like 10240 KB as 10 MB.
export function bestUnit(value: number, unit: string): string {
    const choices = unitChoices(unit);

    for (let index = choices.length - 1; index > 0; index--) {
        const shown = (value * factor(unit)) / factor(choices[index]);

        if (value !== 0 && Number.isInteger(shown)) {
            return choices[index];
        }
    }

    return unit;
}

// A value with its unit for people, like "10 MB" or "2 hours".
export function formatValue(value: number, unit: string): string {
    const shown = bestUnit(value, unit);
    const label = unitLabel(shown);
    const number = toDisplay(value, unit, shown).toLocaleString('en');

    return label === ''
        ? number
        : label === '%'
          ? `${number}%`
          : `${number} ${label}`;
}

// Bytes for people, like "7.5 MB".
export function formatBytes(bytes: number): string {
    if (bytes >= 1024 ** 3) {
        return `${Math.round((bytes / 1024 ** 3) * 10) / 10} GB`;
    }

    if (bytes >= 1024 ** 2) {
        return `${Math.round((bytes / 1024 ** 2) * 10) / 10} MB`;
    }

    if (bytes >= 1024) {
        return `${Math.floor(bytes / 1024)} KB`;
    }

    return `${bytes} bytes`;
}

// The lowest PHP or web server limit for an upload, or null when none is known.
export function serverUploadLimit(
    parts: { key: string; bytes: number | null }[],
): { key: string; bytes: number } | null {
    let lowest: { key: string; bytes: number } | null = null;

    for (const part of parts) {
        if (part.key === 'verso' || part.bytes === null) {
            continue;
        }

        if (lowest === null || part.bytes < lowest.bytes) {
            lowest = { key: part.key, bytes: part.bytes };
        }
    }

    return lowest;
}

// Why a typed number cannot be saved, or null. Same wording as the server.
export function rangeProblem(
    value: number,
    min: number | null,
    max: number | null,
    unit: string,
): string | null {
    if (Number.isNaN(value)) {
        return 'Enter a number.';
    }

    if (min !== null && value < min) {
        return `Use ${formatValue(min, unit)} or more.`;
    }

    if (max !== null && value > max) {
        return `Use ${formatValue(max, unit)} or less.`;
    }

    return null;
}
