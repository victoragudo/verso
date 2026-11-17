import type { PageHelperProps, PageHelperRequest } from './types';

// Shared state of the page editor helper: the server props (set by the slot component)
// and the dialog that is open. The builder module and the dialogs both read it.
export type PageHelperState = {
    config: PageHelperProps | null;
    request: PageHelperRequest | null;
};

const empty: PageHelperState = { config: null, request: null };

let state: PageHelperState = empty;
const listeners = new Set<() => void>();

function update(next: Partial<PageHelperState>): void {
    state = { ...state, ...next };
    listeners.forEach((listener) => listener());
}

export const pageHelper = {
    get: (): PageHelperState => state,
    subscribe(listener: () => void): () => void {
        listeners.add(listener);

        return () => listeners.delete(listener);
    },
    setConfig: (config: PageHelperProps | null) =>
        update(config ? { config } : { config: null, request: null }),
    // Keeps a new business description, so the next dialog starts with it.
    setBusiness(business: string): void {
        if (state.config) {
            update({ config: { ...state.config, business } });
        }
    },
    open: (request: PageHelperRequest) => update({ request }),
    close: () => update({ request: null }),
    reset: () => update(empty),
};
