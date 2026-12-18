import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ACCOUNT_UUID, testAccount } from '../../test/fixtures';
import { resetStorage, seedConfiguration } from '../../test/storage';
import { getProjectsList } from './getProjectsList';

const gitlabMocks = vi.hoisted(() => ({
    groupsAll: vi.fn()
}));

vi.mock('../utils/initGitlabApi', () => ({
    initGitlabApi: ({ account }: { account: { uuid: string } }) => {
        if (account.uuid === 'broken') {
            throw new Error('missing token');
        }
        return {
            Groups: { all: gitlabMocks.groupsAll }
        };
    }
}));

describe('getProjectsList', () => {
    beforeEach(async () => {
        gitlabMocks.groupsAll.mockReset();
        await resetStorage();
    });

    it('returns groups tagged with each account', async () => {
        const otherAccount = {
            ...testAccount,
            uuid: 'other-account',
            address: 'https://gitlab.company.com'
        };
        await seedConfiguration({ accounts: [testAccount, otherAccount] });
        gitlabMocks.groupsAll
            .mockResolvedValueOnce([{ id: 1, name: 'Frontend' }])
            .mockResolvedValueOnce([{ id: 1, name: 'Backend' }]);

        const groups = await getProjectsList();

        expect(groups).toEqual([
            {
                id: 1,
                name: 'Frontend',
                accountUuid: ACCOUNT_UUID,
                accountHost: 'gitlab.example.com',
                accountOrigin: 'https://gitlab.example.com'
            },
            {
                id: 1,
                name: 'Backend',
                accountUuid: 'other-account',
                accountHost: 'gitlab.company.com',
                accountOrigin: 'https://gitlab.company.com'
            }
        ]);
        expect(gitlabMocks.groupsAll).toHaveBeenCalledWith(
            expect.objectContaining({
                perPage: 100,
                maxPages: 5,
                pagination: 'offset',
                topLevelOnly: true
            })
        );
    });
});
