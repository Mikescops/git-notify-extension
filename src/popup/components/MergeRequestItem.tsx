import { Avatar, ActionList, Link, Label, Tooltip, Details, useDetails, IconButton, Button } from '@primer/react';
import { ChevronDownIcon, ChevronRightIcon, ClockIcon, CommentDiscussionIcon, PlusIcon } from '@primer/octicons-react';
import { TooltipTrigger } from '../../common/components/TooltipTrigger';
import { AvatarWithTooltip, UserWithApproval } from './AvatarWithTooltip';
import { calculateTimeElapsed, cleanupDescription, removeDuplicateObjectFromArray, renderMarkdown } from '../helpers';
import { createNewTab } from '../utils/createNewTab';
import { pipelinePreviewFromMergeRequest } from '../../common/pipelineProgress';
import { PipelineBadge } from './PipelineBadge';
import { MergeBadge } from './MergeBadge';
import { ProjectName } from './ProjectName';
import { UserSchema } from '@gitbeaker/rest';
import { MergeRequestsDetails, PipelineProgressRow } from '../../common/types';

interface Props {
    mr: MergeRequestsDetails;
    onOpenPipeline?: (pipeline: PipelineProgressRow) => void;
}

export const MergeRequestItem = ({ mr, onOpenPipeline }: Props) => {
    let mrApproved = false;
    if (mr.approvals.user_has_approved) {
        mrApproved = true;
    }

    const timeElapsed = calculateTimeElapsed(mr.created_at);

    const author = mr.author as UserSchema;
    const reviewers = removeDuplicateObjectFromArray([...(mr.assignees ?? []), ...(mr.reviewers ?? [])], 'id');

    const avatars = reviewers
        .map((assignee) => {
            // In TS spread operator loses the typing. Because of Omit
            // I am not sure loses even more. Resulting type is { approve: boolean | undefined}
            // Because assignee is type of Omit<UserSchema, 'created_at'>
            // it is safe to cast output type to a UserWithApproval type
            return {
                ...assignee,
                approved:
                    mr.approvals &&
                    mr.approvals.approved_by &&
                    mr.approvals.approved_by?.filter((approval) => {
                        return approval.user.id === assignee.id;
                    }).length > 0
            } as UserWithApproval;
        })
        .sort((a, b) => Number(b.approved) - Number(a.approved))
        .slice(0, 3);

    const avatarsUI = avatars.map((assignee) => <AvatarWithTooltip assignee={assignee} key={assignee.id} />);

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
        <ActionList.Item className={mrApproved ? 'mrApproved mrItem' : 'mrItem'}>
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
                                <Avatar src={author.avatar_url} size={20} className={'avatar-small'} />
                            </TooltipTrigger>
                        </Tooltip>
                        <ProjectName
                            textToCopy={mr.source_branch}
                            projectName={mr.references.full}
                            label={'branch name'}
                        />
                        <PipelineBadge
                            pipeline={mr.pipeline}
                            onOpen={onOpenPipeline ? openPipeline : undefined}
                        />
                        <MergeBadge mergeStatus={mr.merge_status} mrApproved={Boolean(mr.approvals.approved)} />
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
        </ActionList.Item>
    );
};
