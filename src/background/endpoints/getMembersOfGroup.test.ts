import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ACCOUNT_UUID, testAccount, testUser } from '../../test/fixtures';
import { resetStorage, seedConfiguration } from '../../test/storage';
import { getMembersOfGroup } from './getMembersOfGroup';

const gitlabMocks = vi.hoisted(() => ({
    groupMembersAll: vi.fn(),
    mergeRequestsAll: vi.fn()
}));

vi.mock('../utils/initGitlabApi', () => ({
    initGitlabApi: ({ account }: { account: { uuid: string } }) => {
        if (account.uuid !== ACCOUNT_UUID) {
            throw new Error(`unexpected account ${account.uuid}`);
        }
        return {
            GroupMembers: { all: gitlabMocks.groupMembersAll },
            MergeRequests: { all: gitlabMocks.mergeRequestsAll }
        };
    }
}));

describe('getMembersOfGroup', () => {
    beforeEach(async () => {
        gitlabMocks.groupMembersAll.mockReset();
        gitlabMocks.mergeRequestsAll.mockReset();
        await resetStorage();
        await seedConfiguration({
            accounts: [
                testAccount,
                { ...testAccount, uuid: 'other-account', address: 'https://gitlab.company.com' }
            ]
        });
        gitlabMocks.groupMembersAll.mockResolvedValue([{ ...testUser, mergeRequestsCount: undefined }]);
        gitlabMocks.mergeRequestsAll.mockResolvedValue([]);
    });

    it('uses the selected account instead of the first one', async () => {
        const members = await getMembersOfGroup(42, ACCOUNT_UUID);
        expect(members[0].id).toBe(testUser.id);
        expect(gitlabMocks.groupMembersAll).toHaveBeenCalledWith(42, {
            perPage: 100,
            maxPages: 5,
            pagination: 'offset'
        });
    });

    it('throws when the account is missing', async () => {
        await expect(getMembersOfGroup(42, 'missing')).rejects.toThrow(
            'Could not find the GitLab account for this group.'
        );
    });

    it('pages group merge requests and hides archived projects when configured', async () => {
        await seedConfiguration({
            accounts: [{ ...testAccount, hideArchivedProjectMergeRequests: true }]
        });

        await getMembersOfGroup(42, ACCOUNT_UUID);

        expect(gitlabMocks.mergeRequestsAll).toHaveBeenCalledWith(
            expect.objectContaining({
                groupId: 42,
                state: 'opened',
                perPage: 100,
                maxPages: 5,
                pagination: 'offset',
                nonArchived: true
            })
        );
    });
});
