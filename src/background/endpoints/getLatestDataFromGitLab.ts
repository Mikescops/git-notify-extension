import { fetchMRExtraInfo } from '../utils/fetchMRExtraInfo';
import { removeDuplicateMergeRequests } from '../../common/dedup';
import { wrapGitlabFetchError } from '../../common/httpError';
import { initGitlabApi } from '../utils/initGitlabApi';
import { IssueSchemaWithBasicLabels, MergeRequestSchemaWithBasicLabels, TodoSchema } from '@gitbeaker/rest';
import { getAccountData } from '../../common/storage';
import { Account, MergeRequestsDetails } from '../../common/types';

interface GetLatestDataFromGitLabParams {
    account: Account;
}

export interface GetLatestDataFromGitLabResponse {
    mrReceivedDetails: MergeRequestsDetails[] | Error;
    mrToReview: number;
    mrGivenDetailsNoDraft: MergeRequestsDetails[] | Error;
    mrReviewed: number;
    myDrafts: MergeRequestsDetails[] | Error;
    issues: IssueSchemaWithBasicLabels[] | Error;
    todos: TodoSchema[] | Error;
    username?: string;
    error?: Error;
}

const emptyResponse = (error: Error): GetLatestDataFromGitLabResponse => ({
    mrReceivedDetails: [],
    mrToReview: 0,
    mrGivenDetailsNoDraft: [],
    mrReviewed: 0,
    myDrafts: [],
    issues: [],
    todos: [],
    error
});

export const getLatestDataFromGitLab = async (
    params: GetLatestDataFromGitLabParams
): Promise<GetLatestDataFromGitLabResponse> => {
    const { account } = params;

    let gitlabApi;
    try {
        gitlabApi = initGitlabApi({ account });
    } catch (error) {
        return emptyResponse(
            await wrapGitlabFetchError(
                error,
                new Error('Failed to initialize GitLab API: ' + (error as Error).message),
                account.address
            )
        );
    }

    let currentUser;
    try {
        currentUser = await gitlabApi.Users.showCurrentUser();
    } catch (error) {
        return emptyResponse(
            await wrapGitlabFetchError(
                error,
                new Error('Failed to fetch current user: ' + (error as Error).message),
                account.address
            )
        );
    }

    const safeFetch = async <T>(fetchFn: () => Promise<T>, defaultValue: Error): Promise<T | Error> => {
        try {
            return await fetchFn();
        } catch (error) {
            console.error('Fetch failed:', error);
            return wrapGitlabFetchError(error, defaultValue, account.address);
        }
    };

    const mergeRequestListOptions = {
        state: 'opened' as const,
        perPage: 100,
        maxPages: 5,
        ...(account.hideArchivedProjectMergeRequests ? { nonArchived: true } : {})
    };

    const [mrAssigned, mrReceived, mrGiven, issues, todos] = await Promise.all([
        safeFetch(
            () =>
                gitlabApi.MergeRequests.all({
                    ...mergeRequestListOptions,
                    scope: 'assigned_to_me'
                }) as Promise<MergeRequestSchemaWithBasicLabels[]>,
            new Error('Failed to fetch MR assigned to user')
        ),
        safeFetch(
            () =>
                gitlabApi.MergeRequests.all({
                    ...mergeRequestListOptions,
                    scope: 'all',
                    reviewer_id: currentUser.id
                }) as Promise<MergeRequestSchemaWithBasicLabels[]>,
            new Error('Failed to fetch MR received')
        ),
        safeFetch(
            () =>
                gitlabApi.MergeRequests.all({
                    ...mergeRequestListOptions,
                    scope: 'created_by_me'
                }) as Promise<MergeRequestSchemaWithBasicLabels[]>,
            new Error('Failed to fetch MR created by user')
        ),
        safeFetch(
            () =>
                gitlabApi.Issues.all({
                    state: 'opened',
                    scope: 'assigned_to_me',
                    perPage: 100,
                    maxPages: 5,
                    nonArchived: account.hideArchivedProjectMergeRequests
                }) as Promise<IssueSchemaWithBasicLabels[]>,
            new Error('Failed to fetch issues')
        ),
        safeFetch(
            () => gitlabApi.TodoLists.all({ state: 'pending', perPage: 100, maxPages: 5 }) as Promise<TodoSchema[]>,
            new Error('Failed to fetch todos')
        )
    ]);

    const previousData = await getAccountData(account.uuid);
    const previousDetails = [...previousData.mrReceived, ...previousData.mrGiven, ...previousData.myDrafts];

    const receivedListError =
        mrAssigned instanceof Error ? mrAssigned : mrReceived instanceof Error ? mrReceived : null;

    let receivedRequests: MergeRequestSchemaWithBasicLabels[] = [];
    if (!receivedListError) {
        receivedRequests = removeDuplicateMergeRequests([
            ...(mrAssigned as MergeRequestSchemaWithBasicLabels[]),
            ...(mrReceived as MergeRequestSchemaWithBasicLabels[])
        ]).filter((merge) => merge.author.id !== currentUser.id);
    }

    const receivedDetailsPromise = receivedListError
        ? Promise.resolve(receivedListError)
        : safeFetch(
            () =>
                fetchMRExtraInfo({
                    gitlabApi,
                    mrList: receivedRequests,
                    gitlabCE: account.gitlabCE,
                    previousDetails
                }),
            new Error('Failed to fetch extra MR Received details')
        );

    const givenDetailsPromise = mrGiven instanceof Error
        ? Promise.resolve(mrGiven)
        : safeFetch(
            () =>
                fetchMRExtraInfo({
                    gitlabApi,
                    mrList: mrGiven,
                    gitlabCE: account.gitlabCE,
                    previousDetails
                }),
            new Error('Failed to fetch extra MR Given details')
        );

    const [mrReceivedDetailsResult, mrGivenDetails] = await Promise.all([
        receivedDetailsPromise,
        givenDetailsPromise
    ]);

    let mrReceivedDetails: MergeRequestsDetails[] | Error = mrReceivedDetailsResult;
    let mrToReview = 0;
    if (!(mrReceivedDetails instanceof Error)) {
        mrReceivedDetails = mrReceivedDetails.filter(
            (mr) => account.draftInToReviewTab || (!account.draftInToReviewTab && !mr.work_in_progress)
        );

        mrReceivedDetails.forEach((mr) => {
            if (!mr.approvals?.user_has_approved) {
                mrToReview += 1;
            }
        });
    }

    let mrGivenDetailsNoDraft: MergeRequestsDetails[] | Error;
    let myDrafts: MergeRequestsDetails[] | Error;
    let mrReviewed = 0;
    if (mrGiven instanceof Error) {
        mrGivenDetailsNoDraft = mrGiven;
        myDrafts = mrGiven;
    } else if (mrGivenDetails instanceof Error) {
        mrGivenDetailsNoDraft = mrGivenDetails;
        myDrafts = mrGivenDetails;
    } else {
        mrGivenDetailsNoDraft = mrGivenDetails.filter((mr) => !mr.work_in_progress);
        myDrafts = mrGivenDetails.filter((mr) => mr.work_in_progress);

        mrGivenDetailsNoDraft.forEach((mr) => {
            if (mr.approvals.approved) {
                mrReviewed += 1;
            }
        });
    }

    return {
        mrReceivedDetails,
        mrToReview,
        mrGivenDetailsNoDraft,
        mrReviewed,
        myDrafts,
        issues,
        todos,
        username: currentUser.username
    };
};
