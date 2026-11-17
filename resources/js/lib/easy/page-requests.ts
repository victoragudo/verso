import { xsrfToken } from '@/lib/json-request';
import type { Block } from '@/types';

// Requests of the visual page editor: draw the page from blocks and build a ready section.

export class PageEditorError extends Error {}

const DRAW_FAILED =
    'The page could not be drawn. Check your connection and try again.';
const BUILD_FAILED = 'This section could not be added. Try again in a moment.';

const headers = (json: boolean): HeadersInit => ({
    Accept: 'application/json',
    ...(json ? { 'Content-Type': 'application/json' } : {}),
    'X-Requested-With': 'XMLHttpRequest',
    'X-XSRF-TOKEN': xsrfToken(),
});

// The first plain message of a Laravel error answer, or the fallback.
async function errorMessage(
    response: Response,
    fallback: string,
): Promise<string> {
    const body = (await response.json().catch(() => ({}))) as {
        message?: string;
        errors?: Record<string, string[]>;
    };
    const first = body.errors ? Object.values(body.errors)[0]?.[0] : undefined;

    return (
        first ??
        (response.status === 422 && body.message ? body.message : fallback)
    );
}

// fetch() that turns a lost connection into a plain message. A cancelled request still throws AbortError.
async function send(
    url: string,
    init: RequestInit,
    fallback: string,
): Promise<Response> {
    let response: Response;

    try {
        response = await fetch(url, { credentials: 'same-origin', ...init });
    } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
            throw error;
        }

        throw new PageEditorError(fallback);
    }

    if (!response.ok) {
        throw new PageEditorError(await errorMessage(response, fallback));
    }

    return response;
}

// The page HTML drawn by the theme from unsaved blocks.
export async function drawPage(
    url: string,
    blocks: Block[],
    signal?: AbortSignal,
): Promise<string> {
    const response = await send(
        url,
        {
            method: 'POST',
            headers: headers(true),
            body: JSON.stringify({ blocks }),
            signal,
        },
        DRAW_FAILED,
    );

    return response.text();
}

// The blocks of a ready section, with ids made by the server.
export async function buildSection(
    url: string,
    signal?: AbortSignal,
): Promise<Block[]> {
    const response = await send(
        url,
        { headers: headers(false), signal },
        BUILD_FAILED,
    );
    const body = (await response.json()) as { blocks?: Block[] };

    return Array.isArray(body.blocks) ? body.blocks : [];
}
