import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MergeRequestsDetails } from '../../common/types';
import { testUser } from '../../test/fixtures';
import {
    fetchMRExtraInfo,
    MR_EXTRA_INFO_CONCURRENCY,
    REVIEWER_STATES_TIMEOUT_MS
} from './fetchMRExtraInfo';

const reviewer = {
    ...testUser,
    id: 2,
    name: 'Grace Hopper',
    username: 'grace'
};

const mergeRequest = (overrides: Record<string, unknown> = {}) => ({
    id: 101,
    iid: 7,
    project_id: 1,
    title: 'Fix the pipeline timeout',
    created_at: '2026-12-18T10:00:00.000Z',
    updated_at: '2026-12-18T11:00:00.000Z',
    assignees: [testUser],
    reviewers: [reviewer],
    author: testUser,
    ...overrides
});

const gitlabApi = {
    MergeRequests: {
        show: vi.fn(),
        showReviewers: vi.fn()
    },
    MergeRequestApprovals: {
        showConfiguration: vi.fn()
    }
};

describe('fetchMRExtraInfo', () => {
    beforeEach(() => {
        gitlabApi.MergeRequests.show.mockReset();
        gitlabApi.MergeRequests.showReviewers.mockReset();
        gitlabApi.MergeRequestApprovals.showConfiguration.mockReset();

        gitlabApi.MergeRequests.show.mockImplementation(async (_projectId: number, iid: number) =>
            mergeRequest({ iid, title: `MR ${iid}` })
        );
        gitlabApi.MergeRequestApprovals.showConfiguration.mockResolvedValue({
            user_has_approved: false,
            approved: false,
            approved_by: []
        });
        gitlabApi.MergeRequests.showReviewers.mockResolvedValue([
            { user: reviewer, state: 'reviewed', created_at: '2026-12-18T11:00:00.000Z' }
        ]);
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('reuses reviewer states when the merge request has not changed', async () => {
        const previous = {
            ...mergeRequest(),
            approvals: { user_has_approved: false, approved: false, approved_by: [] },
            reviewerStates: [{ user: reviewer, state: 'requested_changes', created_at: '2026-12-18T11:00:00.000Z' }]
        } as unknown as MergeRequestsDetails;

        const [mr] = await fetchMRExtraInfo({
            gitlabApi: gitlabApi as never,
            gitlabCE: false,
            mrList: [mergeRequest()] as never,
            previousDetails: [previous]
        });

        expect(gitlabApi.MergeRequests.showReviewers).not.toHaveBeenCalled();
        expect(mr.reviewerStates).toEqual(previous.reviewerStates);
    });

    it('skips the reviewers endpoint when nobody is assigned or requested', async () => {
        await fetchMRExtraInfo({
            gitlabApi: gitlabApi as never,
            gitlabCE: false,
            mrList: [mergeRequest({ assignees: [], reviewers: [] })] as never
        });

        expect(gitlabApi.MergeRequests.showReviewers).not.toHaveBeenCalled();
    });

    it('falls back to approval marks when reviewer states fail or time out', async () => {
        gitlabApi.MergeRequests.showReviewers.mockRejectedValue(new Error('network'));

        const [failed] = await fetchMRExtraInfo({
            gitlabApi: gitlabApi as never,
            gitlabCE: false,
            mrList: [mergeRequest()] as never
        });
        expect(failed.reviewerStates).toEqual([]);

        vi.useFakeTimers();
        gitlabApi.MergeRequests.showReviewers.mockReturnValue(new Promise(() => undefined));

        const pending = fetchMRExtraInfo({
            gitlabApi: gitlabApi as never,
            gitlabCE: false,
            mrList: [mergeRequest()] as never
        });
        await vi.advanceTimersByTimeAsync(REVIEWER_STATES_TIMEOUT_MS);
        const [timedOut] = await pending;
        expect(timedOut.reviewerStates).toEqual([]);
    });

    it('limits how many merge requests fetch extra details at once', async () => {
        let inFlight = 0;
        let maxInFlight = 0;
        gitlabApi.MergeRequests.show.mockImplementation(async (_projectId: number, iid: number) => {
            inFlight += 1;
            maxInFlight = Math.max(maxInFlight, inFlight);
            await Promise.resolve();
            inFlight -= 1;
            return mergeRequest({ iid, title: `MR ${iid}` });
        });

        const mrList = Array.from({ length: MR_EXTRA_INFO_CONCURRENCY + 3 }, (_, index) =>
            mergeRequest({ iid: index + 1, id: index + 1 })
        );

        await fetchMRExtraInfo({
            gitlabApi: gitlabApi as never,
            gitlabCE: false,
            mrList: mrList as never
        });

        expect(maxInFlight).toBeLessThanOrEqual(MR_EXTRA_INFO_CONCURRENCY);
        expect(gitlabApi.MergeRequests.show).toHaveBeenCalledTimes(mrList.length);
    });

    it('skips show when the list payload already has a pipeline', async () => {
        const listed = mergeRequest({
            pipeline: {
                id: 55,
                project_id: 1,
                status: 'success',
                ref: 'main',
                web_url: 'https://example',
                updated_at: '2026-12-18T11:00:00.000Z'
            }
        });

        await fetchMRExtraInfo({
            gitlabApi: gitlabApi as never,
            gitlabCE: false,
            mrList: [listed] as never
        });

        expect(gitlabApi.MergeRequests.show).not.toHaveBeenCalled();
        expect(gitlabApi.MergeRequestApprovals.showConfiguration).toHaveBeenCalled();
    });

    it('reuses previous pipeline details when the merge request has not changed', async () => {
        const previous = {
            ...mergeRequest({
                pipeline: {
                    id: 55,
                    project_id: 1,
                    status: 'success',
                    ref: 'main',
                    web_url: 'https://example',
                    updated_at: '2026-12-18T11:00:00.000Z'
                }
            }),
            approvals: { user_has_approved: false, approved: false, approved_by: [] },
            reviewerStates: []
        } as unknown as MergeRequestsDetails;

        await fetchMRExtraInfo({
            gitlabApi: gitlabApi as never,
            gitlabCE: false,
            mrList: [mergeRequest()] as never,
            previousDetails: [previous]
        });

        expect(gitlabApi.MergeRequests.show).not.toHaveBeenCalled();
    });

    it('skips approvals on GitLab CE', async () => {
        await fetchMRExtraInfo({
            gitlabApi: gitlabApi as never,
            gitlabCE: true,
            mrList: [mergeRequest()] as never
        });

        expect(gitlabApi.MergeRequestApprovals.showConfiguration).not.toHaveBeenCalled();
        expect(gitlabApi.MergeRequests.show).toHaveBeenCalled();
    });
});
