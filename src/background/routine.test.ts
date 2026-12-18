import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACCOUNT_UUID, testAccount, testIssue, testMergeRequest, testTodo } from '../test/fixtures';
import { resetBrowserMocks, setBadgeText } from '../test/browser';
import { getAccountData } from '../common/storage';
import { resetStorage, seedAccountData, seedConfiguration } from '../test/storage';
import { resetFetchBackoff } from './schedule';

const gitlabMocks = vi.hoisted(() => ({
    getLatestDataFromGitLab: vi.fn()
}));

vi.mock('./endpoints/getLatestDataFromGitLab', () => ({
    getLatestDataFromGitLab: gitlabMocks.getLatestDataFromGitLab
}));

import { resetRoutineLock, routine } from './routine';

const OTHER_UUID = 'other-account-uuid';

const successData = {
    mrReceivedDetails: [testMergeRequest],
    mrToReview: 1,
    mrGivenDetailsNoDraft: [],
    mrReviewed: 0,
    myDrafts: [],
    issues: [testIssue],
    todos: [testTodo],
    username: 'ada'
};

describe('routine', () => {
    beforeEach(async () => {
        resetBrowserMocks();
        resetRoutineLock();
        resetFetchBackoff();
        gitlabMocks.getLatestDataFromGitLab.mockReset();
        await resetStorage();
        await seedConfiguration({
            accounts: [testAccount, { ...testAccount, uuid: OTHER_UUID, address: 'https://gitlab.company.com' }],
            alertBadgeCounters: [0, 2, 3]
        });
        await seedAccountData(ACCOUNT_UUID, {
            mrReceived: [testMergeRequest],
            mrToReview: 1,
            issues: [testIssue],
            todos: [testTodo]
        });
        await seedAccountData(OTHER_UUID, {
            mrReceived: [{ ...testMergeRequest, id: 202, title: 'Company MR' }],
            mrToReview: 2
        });
    });

    afterEach(async () => {
        await resetStorage();
        resetBrowserMocks();
        resetRoutineLock();
        resetFetchBackoff();
    });

    it('sums badge counters across accounts', async () => {
        gitlabMocks.getLatestDataFromGitLab.mockResolvedValue(successData);

        await routine({});

        expect(setBadgeText).toHaveBeenCalledWith({ text: '2⋅2⋅2' });
    });

    it('keeps the last good inbox when a slice fails', async () => {
        gitlabMocks.getLatestDataFromGitLab.mockResolvedValue({
            ...successData,
            todos: new Error('Failed to fetch todos'),
            issues: [testIssue]
        });

        await routine({ accountUuids: [ACCOUNT_UUID] });

        const stored = await getAccountData(ACCOUNT_UUID);
        expect(stored.todos).toEqual([testTodo]);
        expect(stored.issues).toEqual([testIssue]);
        expect(stored.errors.todos?.message).toBe('Failed to fetch todos');
        expect(stored.mrReceived).toHaveLength(1);
    });

    it('reports connection per account so a sibling failure does not fail Test connection', async () => {
        gitlabMocks.getLatestDataFromGitLab.mockImplementation(async ({ account }: { account: { uuid: string } }) => {
            if (account.uuid === ACCOUNT_UUID) {
                return { ...successData, error: new Error('Failed to fetch current user') };
            }
            return successData;
        });

        const result = await routine({});

        expect(result.connectedByUuid[ACCOUNT_UUID]).toBe(false);
        expect(result.connectedByUuid[OTHER_UUID]).toBe(true);
    });

    it('keeps every previous list when the account cannot connect', async () => {
        gitlabMocks.getLatestDataFromGitLab.mockResolvedValue({
            mrReceivedDetails: [],
            mrToReview: 0,
            mrGivenDetailsNoDraft: [],
            mrReviewed: 0,
            myDrafts: [],
            issues: [],
            todos: [],
            error: new Error('Failed to fetch current user')
        });

        await routine({ accountUuids: [ACCOUNT_UUID] });

        const stored = await getAccountData(ACCOUNT_UUID);
        expect(stored.mrReceived).toHaveLength(1);
        expect(stored.todos).toEqual([testTodo]);
        expect(stored.mrToReview).toBe(1);
        expect(stored.errors.general?.message).toBe('Failed to fetch current user');
    });
});
