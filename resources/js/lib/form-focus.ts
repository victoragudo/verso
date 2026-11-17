import type { Errors } from '@inertiajs/core';

// Moves focus to the first field with a server error, so screen readers read it.
export function focusFirstError(errors: Errors): void {
    const [firstField] = Object.keys(errors);

    if (!firstField) {
        return;
    }

    document.getElementById(firstField)?.focus();
}
