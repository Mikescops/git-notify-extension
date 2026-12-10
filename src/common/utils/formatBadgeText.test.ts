import { describe, expect, it } from 'vitest';
import { formatBadgeText } from './formatBadgeText';

describe('formatBadgeText', () => {
    it('joins selected counters with a dot', () => {
        expect(formatBadgeText([0, 4, 2], false)).toBe('0⋅4⋅2');
    });

    it('sums selected counters into one number', () => {
        expect(formatBadgeText([0, 4, 2], true)).toBe('6');
    });

    it('clears an empty badge', () => {
        expect(formatBadgeText([], false)).toBe('');
        expect(formatBadgeText([], true)).toBe('');
    });

    it('clears a summed total of zero', () => {
        expect(formatBadgeText([0, 0], true)).toBe('');
    });
});
