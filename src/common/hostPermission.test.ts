import { beforeEach, describe, expect, it } from 'vitest';
import { permissionsContains, permissionsRequest, resetBrowserMocks } from '../test/browser';
import { ensureGitlabHostPermission, gitlabOriginPermission } from './hostPermission';

describe('hostPermission', () => {
    beforeEach(() => {
        resetBrowserMocks();
    });

    it('builds an origin pattern from the GitLab address', () => {
        expect(gitlabOriginPermission('https://gitlab.example.com/')).toBe('https://gitlab.example.com/*');
    });

    it('requests the origin when it is not granted yet', async () => {
        const granted = await ensureGitlabHostPermission('https://gitlab.example.com');

        expect(permissionsContains).toHaveBeenCalledWith({ origins: ['https://gitlab.example.com/*'] });
        expect(permissionsRequest).toHaveBeenCalledWith({ origins: ['https://gitlab.example.com/*'] });
        expect(granted).toBe(true);
    });

    it('does not pretend the origin is granted when the permission API fails', async () => {
        permissionsRequest.mockRejectedValue(new Error('user gesture required'));

        const granted = await ensureGitlabHostPermission('https://gitlab.example.com');

        expect(granted).toBe(false);
    });
});
