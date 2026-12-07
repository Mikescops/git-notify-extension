import { Avatar, ActionList, Link, Label, Tooltip, Details, useDetails, IconButton, Button } from '@primer/react';
import { ChevronDownIcon, ChevronRightIcon, ClockIcon, CommentDiscussionIcon, PlusIcon } from '@primer/octicons-react';
import { AvatarWithTooltip, UserWithApproval } from './AvatarWithTooltip';
import { calculateTimeElapsed, cleanupDescription, removeDuplicateObjectFromArray, renderMarkdown } from '../helpers';
import { createNewTab } from '../utils/createNewTab';
import { PipelineBadge } from './PipelineBadge';
import { MergeBadge } from './MergeBadge';
import { ProjectName } from './ProjectName';
import { UserSchema } from '@gitbeaker/rest';
import { MergeRequestsDetails } from '../../common/types';

interface Props {
    mr: MergeRequestsDetails;
}

export const MergeRequestItem = ({ mr }: Props) => {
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
                        <Tooltip text={author.name || 'Author'} direction="e" className={'inline-avatar'}>
                            <Button
                                variant="invisible"
                                size="small"
                                className="tooltipTrigger"
                                aria-label={author.name || 'Author'}
                            >
                                <Avatar src={author.avatar_url} size={20} className={'avatar-small'} />
                            </Button>
                        </Tooltip>
                        <ProjectName
                            textToCopy={mr.source_branch}
                            projectName={mr.references.full}
                            label={'branch name'}
                        />
                        <PipelineBadge pipeline={mr.pipeline} />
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
                    {avatarsUI}{' '}
                    {reviewers.length > 3 ? (
                        <Tooltip text={`and ${reviewers.length - 3} more`} direction="w">
                            <Button
                                variant="invisible"
                                size="small"
                                className="tooltipTrigger moreAssigneesIcon"
                                aria-label={`and ${reviewers.length - 3} more`}
                            >
                                <PlusIcon />
                            </Button>
                        </Tooltip>
                    ) : (
                        ''
                    )}
                </div>
                <div className="itemBreak"></div>
                <Details {...getDetailsProps()} className="itemDetails">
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
