import { Label } from '@primer/react';
import { GitMergeIcon, GitPullRequestDraftIcon, GitPullRequestClosedIcon } from '@primer/octicons-react';
import { MergeRequestSchema } from '@gitbeaker/rest';

interface Props {
    mergeStatus: MergeRequestSchema['merge_status'];
    mrApproved: boolean;
}

export const MergeBadge = (props: Props) => {
    const { mergeStatus, mrApproved } = props;

    let variant: 'danger' | 'success' | 'attention' = 'danger';
    let title = 'Cannot be merged, you may need to rebase first.';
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

    if (mergeStatus !== 'can_be_merged' && !mrApproved) {
        return (
            <Label size="small" variant={variant} className={'mrLabel'} title={title}>
                {icon}
            </Label>
        );
    }

    return <></>;
};
