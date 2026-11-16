// Date helpers for admin forms and lists.

// ISO string to the value of a datetime-local input, in the browser time zone.
export function toLocalInput(iso: string | null): string {
    if (!iso) {
        return '';
    }

    const date = new Date(iso);
    const offset = date.getTimezoneOffset() * 60000;

    return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

// Value of a datetime-local input to an ISO string with time zone.
export function fromLocalInput(value: string): string | null {
    return value ? new Date(value).toISOString() : null;
}

export function formatDate(iso: string | null): string {
    if (!iso) {
        return '';
    }

    return new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(new Date(iso));
}
