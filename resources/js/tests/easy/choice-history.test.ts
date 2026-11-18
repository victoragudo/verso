import { describe, expect, it } from 'vitest';
import {
    canUndoChoice,
    pickChoice,
    startChoices,
    undoChoice,
} from '@/lib/easy/choice-history';

describe('choice history', () => {
    it('goes back one pick at a time', () => {
        let history = startChoices({ accent: '#2e5e4e' });
        history = pickChoice(history, { accent: '#c2410c' }, 10);
        history = pickChoice(history, { accent: '#1d4ed8' }, 10);

        expect(canUndoChoice(history)).toBe(true);
        history = undoChoice(history);
        expect(history.current).toEqual({ accent: '#c2410c' });
        history = undoChoice(history);
        expect(history.current).toEqual({ accent: '#2e5e4e' });
        expect(canUndoChoice(history)).toBe(false);
        expect(undoChoice(history)).toBe(history);
    });

    it('adds no step for the same pick and keeps only the last steps', () => {
        let history = startChoices({ preset: 'calm' });
        expect(pickChoice(history, { preset: 'calm' }, 2)).toBe(history);

        for (const preset of ['bold', 'playful', 'elegant']) {
            history = pickChoice(history, { preset }, 2);
        }

        expect(history.past).toEqual([
            { preset: 'bold' },
            { preset: 'playful' },
        ]);
    });
});
