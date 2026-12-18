import { Avatar, Link, Label, Tooltip, Button, Details, IconButton, useDetails } from '@primer/react';
import { ChevronDownIcon, ChevronRightIcon, ClockIcon, CommentDiscussionIcon, PlusIcon } from '@primer/octicons-react';
import { TooltipTrigger } from '../../common/components/TooltipTrigger';
import { AvatarWithTooltip } from './AvatarWithTooltip';
import { absoluteGitlabUrl } from '../../common/gitlabUrl';
import { calculateTimeElapsed, cleanupDescription, renderMarkdown } from '../helpers';
import { InboxRow } from './InboxList';
import { createNewTab } from '../utils/createNewTab';
import { ProjectName } from './ProjectName';
import { UserSchema } from '@gitbeaker/rest';
import { IssueWithAccount } from '../../common/types';

interface Props {
    issue: IssueWithAccount;
    showHost?: boolean;
}

export const IssueItem = ({ issue, showHost = false }: Props) => {
    const timeElapsed = calculateTimeElapsed(issue.created_at);
    const origin = issue.accountOrigin || (issue.accountHost ? `https://${issue.accountHost}` : '');

    const author = issue.author as UserSchema;
    const assignees = issue.assignees as UserSchema[];
    const avatars =
        assignees &&
        assignees.slice(0, 3).map((assigneeRaw) => {
            const assignee = assigneeRaw as UserSchema;
            return <AvatarWithTooltip assignee={assignee} origin={origin} key={assignee.id} />;
        });
    const labels = issue.labels?.map((label) => {
        return (
            <Label className="issueLabel" key={label.toString()}>
                {label.toString().replace('::', ' | ')}
            </Label>
        );
    });

    const { getDetailsProps, open, setOpen } = useDetails({
        closeOnOutsideClick: true
    });

    return (
        <InboxRow className={'mrItem'}>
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
                        href={issue.web_url}
                        onClick={(event: React.MouseEvent<HTMLElement>) => createNewTab(event, issue.web_url)}
                        className={'mrTitle'}
                        title={`${issue.title} - ${author.name}\n${cleanupDescription(issue.description ?? '')}`}
                    >
                        {issue.title}
                    </Link>
                    <div className="itemMeta">
                        <Tooltip type="label" text={author.name} direction="e">
                            <TooltipTrigger className="inline-avatar">
                                <Avatar
                                    src={absoluteGitlabUrl(author.avatar_url, origin)}
                                    size={20}
                                    className={'avatar-small'}
                                />
                            </TooltipTrigger>
                        </Tooltip>
                        <ProjectName
                            textToCopy={issue.references.full}
                            projectName={issue.references.full}
                            label={'issue reference'}
                            accountUuid={issue.accountUuid}
                        />
                        {showHost && issue.accountHost ? (
                            <Label size="small" variant="secondary" className="mrLabel labelMuted">
                                {issue.accountHost}
                            </Label>
                        ) : null}
                        <Label size="small" variant="secondary" className={'mrLabel labelMuted'}>
                            <CommentDiscussionIcon /> &#160;{issue.user_notes_count}
                        </Label>
                        <Label size="small" variant="secondary" className={'mrLabel labelMuted'}>
                            <ClockIcon /> &#160;{timeElapsed}
                        </Label>
                    </div>
                </div>
                <div className={'avatarsList'}>
                    {avatars}
                    {assignees.length > 3 ? (
                        <Tooltip type="label" text={`and ${assignees.length - 3} more`} direction="w">
                            <TooltipTrigger className="moreAssigneesIcon">
                                <PlusIcon />
                            </TooltipTrigger>
                        </Tooltip>
                    ) : null}
                </div>
                <Details
                    {...getDetailsProps()}
                    className="itemDetails"
                    onMouseDown={(event) => event.stopPropagation()}
                    onClick={(event) => event.stopPropagation()}
                >
                    <Button as="summary" className="hiddenSummary" hidden={true}>
                        hidden
                    </Button>
                    <div className={'markdownContent'}>
                        <div dangerouslySetInnerHTML={{ __html: renderMarkdown(issue.description ?? '') }} />
                        <br />
                        {labels}
                    </div>
                </Details>
            </div>
        </InboxRow>
    );
};
