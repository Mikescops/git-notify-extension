import { Label } from '@primer/react';
import { GitMergeIcon, GitPullRequestDraftIcon, GitPullRequestClosedIcon } from '@primer/octicons-react';
import { MergeRequestSchema } from '@gitbeaker/rest';

interface Props {
    mergeStatus?: MergeRequestSchema['merge_status'];
    detailedMergeStatus?: string;
    mrApproved: boolean;
}

const GIT_UNMERGEABLE = new Set(['conflict', 'need_rebase', 'broken_status', 'checking', 'unchecked']);

const isGitUnmergeable = (detailedMergeStatus?: string, mergeStatus?: MergeRequestSchema['merge_status']) => {
    if (detailedMergeStatus) {
        return GIT_UNMERGEABLE.has(detailedMergeStatus);
    }
    return mergeStatus !== 'can_be_merged';
};

const unmergeableTitle = (detailedMergeStatus?: string) => {
    if (detailedMergeStatus === 'conflict' || detailedMergeStatus === 'broken_status') {
        return 'Cannot be merged, there are conflicts.';
    }
    if (detailedMergeStatus === 'need_rebase') {
        return 'Cannot be merged, you may need to rebase first.';
    }
    return 'Cannot be merged, you may need to rebase first.';
};

export const MergeBadge = (props: Props) => {
    const { mergeStatus, detailedMergeStatus, mrApproved } = props;
    const unmergeable = isGitUnmergeable(detailedMergeStatus, mergeStatus);

    let variant: 'danger' | 'success' | 'attention' = 'danger';
    let title = unmergeableTitle(detailedMergeStatus);
    let icon = <GitPullRequestClosedIcon />;

    if (mergeStatus === 'can_be_merged' && mrApproved) {
        variant = 'success';
        title = 'Approved and mergeable!';
        icon = <GitMergeIcon />;
    }

    if (mergeStatus !== 'can_be_merged' && mrApproved) {
        variant = 'attention';
        title = 'Approved but you may need to rebase before merging.';
        icon = <GitPullRequestDraftIcon />;
    }

    if (unmergeable && !mrApproved) {
        return (
            <Label size="small" variant={variant} className={'mrLabel'} title={title}>
                {icon}
            </Label>
        );
    }

    return <></>;
};
