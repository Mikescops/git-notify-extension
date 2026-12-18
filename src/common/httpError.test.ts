import { beforeEach, describe, expect, it } from 'vitest';
import { GitLabHostPermissionDenied } from './errors';
import { permissionsContains, resetBrowserMocks } from '../test/browser';
import { httpStatusFromError, isRetryableGitLabError, wrapGitlabFetchError } from './httpError';

describe('httpStatusFromError', () => {
    it('reads nested gitbeaker statuses', () => {
        expect(httpStatusFromError({ cause: { response: { status: 429 } } })).toBe(429);
        expect(httpStatusFromError(new Error('Request failed with 502'))).toBe(502);
    });
});

describe('isRetryableGitLabError', () => {
    it('retries 429 and 5xx', () => {
        expect(isRetryableGitLabError({ status: 429 })).toBe(true);
        expect(isRetryableGitLabError({ status: 500 })).toBe(true);
        expect(isRetryableGitLabError({ status: 401 })).toBe(false);
    });
});

describe('wrapGitlabFetchError', () => {
    beforeEach(() => {
        resetBrowserMocks();
    });

    it('maps CORS-style failures to a host permission error only when the origin is not granted', async () => {
        const wrapped = await wrapGitlabFetchError(
            new TypeError('Failed to fetch'),
            new Error('fallback'),
            'https://gitlab.example.com'
        );
        expect(wrapped).toBeInstanceOf(GitLabHostPermissionDenied);
        expect(permissionsContains).toHaveBeenCalled();
    });

    it('keeps network errors when the host permission is already granted', async () => {
        permissionsContains.mockResolvedValue(true);
        const error = new TypeError('Failed to fetch');
        const wrapped = await wrapGitlabFetchError(error, new Error('fallback'), 'https://gitlab.example.com');
        expect(wrapped).toBe(error);
    });

    it('does not assume a missing host grant without an address', async () => {
        const error = new TypeError('Failed to fetch');
        const wrapped = await wrapGitlabFetchError(error, new Error('fallback'));
        expect(wrapped).toBe(error);
    });
});
