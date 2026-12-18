import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Account } from '../../common/types';
import { testAccount, testUser } from '../../test/fixtures';
import { getLatestDataFromGitLab } from './getLatestDataFromGitLab';

const gitlabMocks = vi.hoisted(() => ({
    mergeRequestsAll: vi.fn(),
    showCurrentUser: vi.fn(),
    issuesAll: vi.fn(),
    todosAll: vi.fn()
}));

vi.mock('../utils/initGitlabApi', () => ({
    initGitlabApi: () => ({
        Users: { showCurrentUser: gitlabMocks.showCurrentUser },
        MergeRequests: { all: gitlabMocks.mergeRequestsAll },
        Issues: { all: gitlabMocks.issuesAll },
        TodoLists: { all: gitlabMocks.todosAll }
    })
}));

vi.mock('../utils/fetchMRExtraInfo', () => ({
    fetchMRExtraInfo: vi.fn(async ({ mrList }) => mrList)
}));

const mergeRequestCalls = () => gitlabMocks.mergeRequestsAll.mock.calls.map(([options]) => options);

describe('getLatestDataFromGitLab', () => {
    beforeEach(() => {
        gitlabMocks.mergeRequestsAll.mockReset();
        gitlabMocks.showCurrentUser.mockReset();
        gitlabMocks.issuesAll.mockReset();
        gitlabMocks.todosAll.mockReset();

        gitlabMocks.showCurrentUser.mockResolvedValue(testUser);
        gitlabMocks.mergeRequestsAll.mockResolvedValue([]);
        gitlabMocks.issuesAll.mockResolvedValue([]);
        gitlabMocks.todosAll.mockResolvedValue([]);
    });

    it('omits nonArchived when the account setting is off', async () => {
        await getLatestDataFromGitLab({ account: testAccount });

        expect(mergeRequestCalls()).toHaveLength(3);
        for (const options of mergeRequestCalls()) {
            expect(options).not.toHaveProperty('nonArchived');
        }
    });

    it('returns the current user username', async () => {
        const result = await getLatestDataFromGitLab({ account: testAccount });
        expect(result.username).toBe('ada');
    });

    it('passes nonArchived: true on every MR list fetch when the account setting is on', async () => {
        const account: Account = {
            ...testAccount,
            hideArchivedProjectMergeRequests: true
        };

        await getLatestDataFromGitLab({ account });

        expect(mergeRequestCalls()).toEqual([
            expect.objectContaining({
                scope: 'assigned_to_me',
                nonArchived: true
            }),
            expect.objectContaining({
                scope: 'all',
                nonArchived: true
            }),
            expect.objectContaining({
                scope: 'created_by_me',
                nonArchived: true
            })
        ]);
    });
});
