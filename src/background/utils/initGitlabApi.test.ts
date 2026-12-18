import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GitLabAddressNotSet, GitLabTokenNotSet } from '../../common/errors';
import { testAccount } from '../../test/fixtures';

const gitlabConstructor = vi.hoisted(() => vi.fn());

vi.mock('@gitbeaker/rest', () => ({
    Gitlab: class {
        host: string;
        constructor(options: { host: string; token: string }) {
            gitlabConstructor(options);
            this.host = options.host;
        }
    }
}));

import { initGitlabApi } from './initGitlabApi';

describe('initGitlabApi', () => {
    beforeEach(() => {
        gitlabConstructor.mockClear();
    });

    it('normalizes the host without mutating the account', () => {
        const account = { ...testAccount, address: 'gitlab.example.com/' };
        initGitlabApi({ account });

        expect(account.address).toBe('gitlab.example.com/');
        expect(gitlabConstructor).toHaveBeenCalledWith(
            expect.objectContaining({
                host: 'https://gitlab.example.com',
                token: account.token
            })
        );
    });

    it('requires a token and host', () => {
        expect(() => initGitlabApi({ account: { ...testAccount, token: '' } })).toThrow(GitLabTokenNotSet);
        expect(() => initGitlabApi({ account: { ...testAccount, address: '' } })).toThrow(GitLabAddressNotSet);
    });
});
