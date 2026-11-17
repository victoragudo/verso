import type { ThemeInfo } from '@/types';

// A short line like "2 templates · 3 patterns · 1 part", or an empty string.
export function themeFeatures(theme: ThemeInfo): string {
    const count = (value: number, word: string) =>
        value === 0 ? null : `${value} ${word}${value === 1 ? '' : 's'}`;

    return [
        count(theme.templates, 'template'),
        count(theme.patterns, 'pattern'),
        count(theme.parts, 'part'),
    ]
        .filter((item) => item !== null)
        .join(' · ');
}
