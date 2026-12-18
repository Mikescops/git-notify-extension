import {
    ExpandedMergeRequestSchema,
    MergeRequestLevelMergeRequestApprovalSchema,
    MergeRequestReviewerSchema,
    MergeRequestSchemaWithBasicLabels
} from '@gitbeaker/rest';
import { GitLabIsCE } from '../../common/errors';
import { mapPool, pipelineFromMergeRequest } from '../../common/pipelineProgress';
import { GitlabAPI, MergeRequestsDetails } from '../../common/types';

export const MR_EXTRA_INFO_CONCURRENCY = 4;
export const REVIEWER_STATES_TIMEOUT_MS = 4000;

interface FetchMRExtraInfoParams {
    gitlabCE: boolean;
    gitlabApi: GitlabAPI;
    mrList: MergeRequestSchemaWithBasicLabels[];
    previousDetails?: MergeRequestsDetails[];
}

const mrKey = (mr: { project_id: number; iid: number }) => `${mr.project_id}:${mr.iid}`;

const hasReviewParticipants = (mr: MergeRequestSchemaWithBasicLabels) =>
    Boolean((mr.assignees && mr.assignees.length > 0) || (mr.reviewers && mr.reviewers.length > 0));

const withTimeoutFallback = async <T>(promise: Promise<T>, fallback: T, timeoutMs: number): Promise<T> => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const guarded = promise.catch(() => fallback);

    try {
        return await Promise.race([
            guarded,
            new Promise<T>((resolve) => {
                timeoutId = setTimeout(() => resolve(fallback), timeoutMs);
            })
        ]);
    } finally {
        if (timeoutId !== undefined) {
            clearTimeout(timeoutId);
        }
    }
};

const cachedReviewerStates = (
    mr: MergeRequestSchemaWithBasicLabels,
    previousByKey: Map<string, MergeRequestsDetails>
): MergeRequestReviewerSchema[] | undefined => {
    const previous = previousByKey.get(mrKey(mr));
    if (!previous || previous.updated_at !== mr.updated_at || !Array.isArray(previous.reviewerStates)) {
        return undefined;
    }
    // An empty cache is only reusable when the merge request has nobody to mark.
    if (previous.reviewerStates.length === 0 && hasReviewParticipants(mr)) {
        return undefined;
    }
    return previous.reviewerStates;
};

export const fetchMRExtraInfo = async (params: FetchMRExtraInfoParams): Promise<MergeRequestsDetails[]> => {
    const { gitlabApi, mrList, gitlabCE, previousDetails = [] } = params;

    if (mrList.length < 1) {
        return Promise.resolve([]);
    }

    const previousByKey = new Map(previousDetails.map((mr) => [mrKey(mr), mr]));

    const mrDetails = await mapPool(mrList, MR_EXTRA_INFO_CONCURRENCY, async (mr) => {
        const previous = previousByKey.get(mrKey(mr));
        const listHasPipeline = Boolean(
            pipelineFromMergeRequest(mr as unknown as Pick<MergeRequestsDetails, 'pipeline' | 'head_pipeline'>)
        );
        const reusableDetails =
            previous &&
            previous.updated_at === mr.updated_at &&
            Boolean(pipelineFromMergeRequest(previous))
                ? previous
                : undefined;
        const mrDetailsRequest = listHasPipeline
            ? Promise.resolve(mr as ExpandedMergeRequestSchema)
            : reusableDetails
                ? Promise.resolve(reusableDetails)
                : (gitlabApi.MergeRequests.show(mr.project_id, mr.iid) as Promise<ExpandedMergeRequestSchema>);

        const reusedReviewerStates = cachedReviewerStates(mr, previousByKey);
        let reviewerStatesRequest: Promise<MergeRequestReviewerSchema[]> = Promise.resolve([]);
        if (reusedReviewerStates) {
            reviewerStatesRequest = Promise.resolve(reusedReviewerStates);
        } else if (hasReviewParticipants(mr)) {
            reviewerStatesRequest = withTimeoutFallback(
                gitlabApi.MergeRequests.showReviewers(mr.project_id, mr.iid) as Promise<MergeRequestReviewerSchema[]>,
                [] as MergeRequestReviewerSchema[],
                REVIEWER_STATES_TIMEOUT_MS
            );
        }

        if (gitlabCE === true) {
            return Promise.all([
                mrDetailsRequest,
                Promise.resolve({
                    iid: mr.iid,
                    user_has_approved: false,
                    approved: false,
                    approved_by: []
                }),
                reviewerStatesRequest
            ]);
        }

        return Promise.all([
            mrDetailsRequest,
            gitlabApi.MergeRequestApprovals.showConfiguration(mr.project_id, {
                mergerequestIId: mr.iid
            }) as Promise<MergeRequestLevelMergeRequestApprovalSchema>,
            reviewerStatesRequest
        ]);
    });

    const mrWithDetails = mrDetails.map((mr) => {
        const [mrDetails, approvals, reviewerStates] = mr;

        if (approvals instanceof Error) {
            throw new GitLabIsCE();
        }

        return {
            ...mrDetails,
            approvals,
            reviewerStates
        };
    });

    return mrWithDetails
        .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
        .sort((a, b) => {
            if (a.approvals.user_has_approved === b.approvals.user_has_approved) {
                return 0;
            }
            if (a.approvals.user_has_approved) {
                return 1;
            }
            if (b.approvals.user_has_approved) {
                return -1;
            }
            return 0;
        });
};
