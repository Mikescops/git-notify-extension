import { describe, expect, it } from 'vitest';
import { createRoutineLock } from './routineLock';

describe('createRoutineLock', () => {
    it('runs overlapping callers once, then once more with coalesced params', async () => {
        const calls: Array<{ accountUuids?: string[] }> = [];
        let release: (() => void) | undefined;
        const lock = createRoutineLock(async (params) => {
            calls.push(params);
            await new Promise<void>((resolve) => {
                release = resolve;
            });
            return params.accountUuids?.join(',') ?? 'all';
        });

        const first = lock.enqueue({ accountUuids: ['a'] });
        const second = lock.enqueue({ accountUuids: ['b'] });
        const third = lock.enqueue({});

        expect(calls).toHaveLength(1);
        release?.();
        await expect(first).resolves.toBe('a');

        expect(calls).toHaveLength(2);
        expect(calls[1]).toEqual({});
        release?.();
        await expect(second).resolves.toBe('all');
        await expect(third).resolves.toBe('all');
    });
});
