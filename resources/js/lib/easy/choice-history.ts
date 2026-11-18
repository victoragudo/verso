// A short list of earlier picks on "Make it yours", so "Undo" goes back one pick at a time.

export type ChoiceHistory<T> = { past: T[]; current: T };

export function startChoices<T>(current: T): ChoiceHistory<T> {
    return { past: [], current };
}

// Records a new pick. The same pick again adds no step. Only the last `limit` steps are kept.
export function pickChoice<T>(
    history: ChoiceHistory<T>,
    next: T,
    limit: number,
): ChoiceHistory<T> {
    if (JSON.stringify(next) === JSON.stringify(history.current)) {
        return history;
    }

    return {
        past: [...history.past, history.current].slice(-Math.max(1, limit)),
        current: next,
    };
}

// Goes back to the pick before the last one.
export function undoChoice<T>(history: ChoiceHistory<T>): ChoiceHistory<T> {
    const previous = history.past.at(-1);

    return previous === undefined
        ? history
        : { past: history.past.slice(0, -1), current: previous };
}

export function canUndoChoice<T>(history: ChoiceHistory<T>): boolean {
    return history.past.length > 0;
}
