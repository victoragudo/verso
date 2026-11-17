import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// Browser APIs that jsdom does not have but Radix and ProseMirror call.
class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
}

const emptyRect = {
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: 0,
    height: 0,
    toJSON: () => ({}),
};

globalThis.ResizeObserver ??= ResizeObserverStub;

window.matchMedia ??= (query: string) =>
    ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
    }) as MediaQueryList;

Element.prototype.scrollIntoView ??= function scrollIntoView() {};
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};
Element.prototype.setPointerCapture ??= () => {};

Range.prototype.getClientRects ??= () =>
    ({
        length: 0,
        item: () => null,
        [Symbol.iterator]: function* iterator() {},
    }) as unknown as DOMRectList;
Range.prototype.getBoundingClientRect ??= () => emptyRect as DOMRect;
document.elementFromPoint ??= () => null;

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});
