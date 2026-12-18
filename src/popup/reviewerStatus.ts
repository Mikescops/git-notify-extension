import { MergeRequestReviewerSchema } from '@gitbeaker/rest';

export type ReviewStatus = 'approved' | 'commented' | 'changes-requested';

type ReviewerState = MergeRequestReviewerSchema['state'];

export const reviewStatusFromState = (
    state: ReviewerState | undefined,
    approved: boolean
): ReviewStatus | undefined => {
    if (state === 'requested_changes') {
        return 'changes-requested';
    }
    // Approvals stay authoritative: GitLab before 16.11 reports approved reviewers as "reviewed".
    if (state === 'approved' || approved) {
        return 'approved';
    }
    if (state === 'reviewed') {
        return 'commented';
    }
    return undefined;
};

export const reviewStatusLabel = (status: ReviewStatus): string => {
    if (status === 'approved') {
        return 'approved';
    }
    if (status === 'commented') {
        return 'commented';
    }
    return 'requested changes';
};

export const reviewStatusRank = (status?: ReviewStatus): number => {
    if (status === 'approved') {
        return 3;
    }
    if (status === 'changes-requested') {
        return 2;
    }
    if (status === 'commented') {
        return 1;
    }
    return 0;
};
