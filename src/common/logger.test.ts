import { afterEach, describe, expect, it, vi } from 'vitest';
import { logger } from './logger';

describe('logger', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('does not print in production builds', () => {
        const spy = vi.spyOn(console, 'log').mockImplementation(() => undefined);

        logger('token', 'should-not-appear');

        expect(spy).not.toHaveBeenCalled();
    });
});
