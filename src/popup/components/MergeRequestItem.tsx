import { Avatar, Link, Label, Tooltip, Details, useDetails, IconButton, Button } from '@primer/react';
import { ChevronDownIcon, ChevronRightIcon, ClockIcon, CommentDiscussionIcon, PlusIcon } from '@primer/octicons-react';
import { TooltipTrigger } from '../../common/components/TooltipTrigger';
import { AvatarWithTooltip, UserWithApproval } from './AvatarWithTooltip';
import { removeDuplicateObjectFromArray } from '../../common/dedup';
import { absoluteGitlabUrl } from '../../common/gitlabUrl';
import { calculateTimeElapsed, cleanupDescription, renderMarkdown } from '../helpers';
import { InboxRow } from './InboxList';
import { reviewStatusFromState, reviewStatusRank } from '../reviewerStatus';
import { createNewTab } from '../utils/createNewTab';
import { pipelinePreviewFromMergeRequest } from '../../common/pipelineProgress';
import { PipelineBadge } from './PipelineBadge';
import { MergeBadge } from './MergeBadge';
import { ProjectName } from './ProjectName';
import { UserSchema } from '@gitbeaker/rest';
import { MergeRequestWithAccount, PipelineProgressRow } from '../../common/types';

interface Props {
    mr: MergeRequestWithAccount;
    showHost?: boolean;
    onOpenPipeline?: (pipeline: PipelineProgressRow) => void;
}

export const MergeRequestItem = ({ mr, showHost = false, onOpenPipeline }: Props) => {
    let mrApproved = false;
    if (mr.approvals.user_has_approved) {
        mrApproved = true;
    }

    const timeElapsed = calculateTimeElapsed(mr.created_at);

    const author = mr.author as UserSchema;
    const reviewers = removeDuplicateObjectFromArray([...(mr.assignees ?? []), ...(mr.reviewers ?? [])], 'id');

    const approvedIds = new Set((mr.approvals.approved_by ?? []).map((approval) => approval.user.id));
    const reviewerStatesById = new Map(
        (mr.reviewerStates ?? []).map((reviewerState) => [reviewerState.user.id, reviewerState.state])
    );

    const avatars = reviewers
        .map((assignee) => {
            return {
                ...assignee,
                reviewStatus: reviewStatusFromState(reviewerStatesById.get(assignee.id), approvedIds.has(assignee.id))
            } as UserWithApproval;
        })
        .sort((a, b) => reviewStatusRank(b.reviewStatus) - reviewStatusRank(a.reviewStatus))
        .slice(0, 3);

    const origin = mr.accountOrigin || (mr.accountHost ? `https://${mr.accountHost}` : '');
    const avatarsUI = avatars.map((assignee) => (
        <AvatarWithTooltip assignee={assignee} origin={origin} key={assignee.id} />
    ));

    const { getDetailsProps, open, setOpen } = useDetails({
        closeOnOutsideClick: true
    });

    const openPipeline = () => {
        if (!onOpenPipeline) {
            return;
        }
        const preview = pipelinePreviewFromMergeRequest(mr);
        if (preview) {
            onOpenPipeline(preview);
        }
    };

    return (
        <InboxRow className={mrApproved ? 'mrApproved mrItem' : 'mrItem'}>
            <div className="itemRow">
                <div className="itemMain">
                    <IconButton
                        variant="invisible"
                        size="small"
                        className={'mrIconButton'}
                        onClick={(e) => {
                            e.preventDefault();
                            setOpen(!(open ?? false));
                        }}
                        icon={open ? ChevronDownIcon : ChevronRightIcon}
                        aria-label="Toggle description"
                    />
                    <Link
                        as="a"
                        href={mr.web_url}
                        onClick={(event: React.MouseEvent<HTMLElement>) => createNewTab(event, mr.web_url)}
                        className={mr.approvals.approved ? 'mrTitle mrTitleApproved' : 'mrTitle'}
                        title={`${mr.title} - ${author.name}\n\n${cleanupDescription(mr.description ?? '')}`}
                    >
                        {mr.title}
                    </Link>
                    <div className="itemMeta">
                        <Tooltip type="label" text={author.name || 'Author'} direction="e">
                            <TooltipTrigger className="inline-avatar">
                                <Avatar
                                    src={absoluteGitlabUrl(author.avatar_url, origin)}
                                    size={20}
                                    className={'avatar-small'}
                                />
                            </TooltipTrigger>
                        </Tooltip>
                        <ProjectName
                            textToCopy={mr.source_branch}
                            projectName={mr.references.full}
                            label={'branch name'}
                            accountUuid={mr.accountUuid}
                        />
                        {showHost && mr.accountHost ? (
                            <Label size="small" variant="secondary" className="mrLabel labelMuted">
                                {mr.accountHost}
                            </Label>
                        ) : null}
                        <PipelineBadge
                            pipeline={mr.pipeline}
                            onOpen={onOpenPipeline ? openPipeline : undefined}
                        />
                        <MergeBadge
                            mergeStatus={mr.merge_status}
                            detailedMergeStatus={mr.detailed_merge_status}
                            mrApproved={Boolean(mr.approvals.approved)}
                        />
                        <Label
                            size="small"
                            variant={mr.blocking_discussions_resolved ? 'secondary' : undefined}
                            className={mr.blocking_discussions_resolved ? 'mrLabel labelMuted' : 'mrLabel threadsOpen'}
                            title={
                                mr.blocking_discussions_resolved
                                    ? 'All threads are resolved'
                                    : 'Some threads are not resolved yet.'
                            }
                        >
                            <CommentDiscussionIcon /> &#160;{mr.user_notes_count}
                        </Label>
                        <Label size="small" variant="secondary" className={'mrLabel labelMuted'}>
                            <ClockIcon /> &#160;{timeElapsed}
                        </Label>
                    </div>
                </div>
                <div className={'avatarsList'}>
                    {avatarsUI}
                    {reviewers.length > 3 ? (
                        <Tooltip type="label" text={`and ${reviewers.length - 3} more`} direction="w">
                            <TooltipTrigger className="moreAssigneesIcon">
                                <PlusIcon />
                            </TooltipTrigger>
                        </Tooltip>
                    ) : null}
                </div>
                <div className="itemBreak"></div>
                <Details
                    {...getDetailsProps()}
                    className="itemDetails"
                    onMouseDown={(event) => event.stopPropagation()}
                    onClick={(event) => event.stopPropagation()}
                >
                    <Button as="summary" className="hiddenSummary" hidden={true}>
                        hidden
                    </Button>
                    <div
                        className={'markdownContent'}
                        dangerouslySetInnerHTML={{ __html: renderMarkdown(mr.description ?? '') }}
                    />
                </Details>
            </div>
        </InboxRow>
    );
};
