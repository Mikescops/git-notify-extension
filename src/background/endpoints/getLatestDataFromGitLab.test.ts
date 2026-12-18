import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Account } from '../../common/types';
import { testAccount, testUser } from '../../test/fixtures';
import { resetStorage } from '../../test/storage';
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
    beforeEach(async () => {
        gitlabMocks.mergeRequestsAll.mockReset();
        gitlabMocks.showCurrentUser.mockReset();
        gitlabMocks.issuesAll.mockReset();
        gitlabMocks.todosAll.mockReset();
        await resetStorage();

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
        expect(gitlabMocks.issuesAll).toHaveBeenCalledWith(
            expect.objectContaining({
                nonArchived: true
            })
        );
    });

    it('asks issues to include archived projects when the setting is off', async () => {
        await getLatestDataFromGitLab({ account: testAccount });

        expect(gitlabMocks.issuesAll).toHaveBeenCalledWith(
            expect.objectContaining({
                nonArchived: false
            })
        );
    });

    it('keeps merge requests that share an iid across projects', async () => {
        const assigned = {
            id: 101,
            iid: 7,
            project_id: 1,
            author: { id: 2 },
            title: 'Frontend',
            approvals: { user_has_approved: false, approved: false, approved_by: [] }
        };
        const received = {
            id: 202,
            iid: 7,
            project_id: 2,
            author: { id: 2 },
            title: 'Backend',
            approvals: { user_has_approved: false, approved: false, approved_by: [] }
        };
        gitlabMocks.mergeRequestsAll.mockImplementation(async (options: { scope?: string }) => {
            if (options.scope === 'assigned_to_me') {
                return [assigned];
            }
            if (options.scope === 'all') {
                return [received];
            }
            return [];
        });

        const result = await getLatestDataFromGitLab({ account: testAccount });

        expect(result.mrReceivedDetails).toEqual([assigned, received]);
    });

    it('returns a todos error without failing the other lists', async () => {
        gitlabMocks.todosAll.mockRejectedValue(new Error('500'));

        const result = await getLatestDataFromGitLab({ account: testAccount });

        expect(result.todos).toBeInstanceOf(Error);
        expect(result.issues).toEqual([]);
        expect(result.error).toBeUndefined();
        expect(result.username).toBe('ada');
    });

    it('returns an issues error without failing the other lists', async () => {
        gitlabMocks.issuesAll.mockRejectedValue(new Error('500'));

        const result = await getLatestDataFromGitLab({ account: testAccount });

        expect(result.issues).toBeInstanceOf(Error);
        expect(result.todos).toEqual([]);
        expect(result.error).toBeUndefined();
        expect(result.username).toBe('ada');
    });
});
