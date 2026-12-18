import { describe, expect, it } from 'vitest';
import {
    isBackgroundRequest,
    isGitlabDataUpdatedEvent,
    unknownBackgroundMessageError
} from './messages';

describe('background messages', () => {
    it('accepts known request types', () => {
        expect(isBackgroundRequest({ type: 'ping' })).toBe(true);
        expect(isBackgroundRequest({ type: 'testAccount', accountUuid: 'abc' })).toBe(true);
        expect(isBackgroundRequest({ type: 'gitlabDataUpdated' })).toBe(false);
        expect(isBackgroundRequest({ type: 'not-a-message' })).toBe(false);
        expect(isBackgroundRequest(null)).toBe(false);
    });

    it('recognizes data-updated events', () => {
        expect(isGitlabDataUpdatedEvent({ type: 'gitlabDataUpdated' })).toBe(true);
        expect(isGitlabDataUpdatedEvent({ type: 'ping' })).toBe(false);
    });

    it('rejects unknown types with an error response', () => {
        expect(unknownBackgroundMessageError({ type: 'not-a-message' }).message).toBe(
            'Unknown background message: not-a-message'
        );
        expect(unknownBackgroundMessageError('nope').message).toBe('Unknown background message: string');
    });
});
