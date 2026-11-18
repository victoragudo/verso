// Plain sentences with a next step for the errors people meet while building their site.
// Shared by the page editor, "Make it yours" and the guided start.

export type ErrorKind =
    | 'offline'
    | 'session'
    | 'forbidden'
    | 'too-large'
    | 'invalid'
    | 'server'
    | 'unknown';

// What the person was doing, so the next step can name the button to press again.
export type ErrorAction = {
    // Like "save", "publish", "build your site". Used in "then press Save".
    retry: string;
};

const SAVE: ErrorAction = { retry: 'Save' };

// The kind of error for an HTTP status, or for a request that never reached the server.
export function errorKind(status: number | null): ErrorKind {
    if (status === null || status === 0) {
        return 'offline';
    }

    switch (status) {
        case 401:
        case 419:
            return 'session';
        case 403:
            return 'forbidden';
        case 413:
            return 'too-large';
        case 422:
            return 'invalid';
        default:
            return status >= 500 ? 'server' : 'unknown';
    }
}

// The plain sentence for a kind of error. Work is never lost, so every message says what to do next.
export function plainMessage(
    kind: ErrorKind,
    action: ErrorAction = SAVE,
    detail?: string,
): string {
    switch (kind) {
        case 'offline':
            return `You seem to be offline. Check your internet connection, then press ${action.retry}.`;
        case 'session':
            return `Your session ended. Sign in again in a new tab, then come back here and press ${action.retry}.`;
        case 'forbidden':
            return 'You do not have permission to do this. Ask the person who runs the site to give you access.';
        case 'too-large':
            return `This is too big to send in one go. Use a smaller picture or remove a section, then press ${action.retry}.`;
        case 'invalid':
            return detail && detail.trim() !== ''
                ? detail
                : `Something on the page is not right. Undo your last change, then press ${action.retry}.`;
        case 'server':
            return `Something went wrong on our side. Your changes are still here. Wait a moment, then press ${action.retry}.`;
        default:
            return `That did not work. Your changes are still here. Press ${action.retry} to try again.`;
    }
}

// The plain sentence for an HTTP status.
export function messageForStatus(
    status: number | null,
    action: ErrorAction = SAVE,
    detail?: string,
): string {
    return plainMessage(errorKind(status), action, detail);
}

// The first message of Laravel validation errors (Inertia errors bag or a JSON "errors" object).
export function firstValidationMessage(
    errors: Record<string, string | string[] | undefined> | undefined,
    preferred?: string,
): string | undefined {
    if (!errors) {
        return undefined;
    }

    const pick = (value: string | string[] | undefined) =>
        Array.isArray(value) ? value[0] : value;
    const first = preferred ? pick(errors[preferred]) : undefined;

    return first ?? Object.values(errors).map(pick).find(Boolean);
}

// Inertia visit options that turn HTTP and network failures into one plain message instead of the error dialog.
// Validation errors still come through onError of the visit.
export function plainVisitErrors(
    onMessage: (message: string) => void,
    action: ErrorAction = SAVE,
) {
    return {
        onHttpException: (response: { status: number }) => {
            onMessage(messageForStatus(response.status, action));

            return false as const;
        },
        onNetworkError: () => {
            onMessage(plainMessage('offline', action));

            return false as const;
        },
    };
}
