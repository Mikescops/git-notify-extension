import { Avatar, ActionList, Link, Label, Tooltip, Button, Details, IconButton, useDetails } from '@primer/react';
import { ChevronDownIcon, ChevronRightIcon, ClockIcon, CommentDiscussionIcon, PlusIcon } from '@primer/octicons-react';
import { AvatarWithTooltip } from './AvatarWithTooltip';
import { calculateTimeElapsed, cleanupDescription, renderMarkdown } from '../helpers';
import { createNewTab } from '../utils/createNewTab';
import { ProjectName } from './ProjectName';
import { IssueSchema, UserSchema } from '@gitbeaker/rest';

interface Props {
    issue: IssueSchema;
}

export const IssueItem = ({ issue }: Props) => {
    const timeElapsed = calculateTimeElapsed(issue.created_at);

    const author = issue.author as UserSchema;
    const assignees = issue.assignees as UserSchema[];
    const avatars =
        assignees &&
        assignees.slice(0, 3).map((assigneeRaw) => {
            const assignee = assigneeRaw as UserSchema;
            return <AvatarWithTooltip assignee={assignee} key={assignee.id} />;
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
        <ActionList.Item className={'mrItem'}>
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
                        <Tooltip text={author.name} direction="e" className={'inline-avatar'}>
                            <Button
                                variant="invisible"
                                size="small"
                                className="tooltipTrigger"
                                aria-label={author.name}
                            >
                                <Avatar src={author.avatar_url} size={20} className={'avatar-small'} />
                            </Button>
                        </Tooltip>
                        <ProjectName
                            textToCopy={issue.references.full}
                            projectName={issue.references.full}
                            label={'issue reference'}
                        />
                        <Label size="small" variant="secondary" className={'mrLabel labelMuted'}>
                            <CommentDiscussionIcon /> &#160;{issue.user_notes_count}
                        </Label>
                        <Label size="small" variant="secondary" className={'mrLabel labelMuted'}>
                            <ClockIcon /> &#160;{timeElapsed}
                        </Label>
                    </div>
                </div>
                <div className={'avatarsList'}>
                    {avatars}{' '}
                    {assignees.length > 3 ? (
                        <Tooltip text={`and ${assignees.length - 3} more`} direction="w">
                            <Button
                                variant="invisible"
                                size="small"
                                className="tooltipTrigger moreAssigneesIcon"
                                aria-label={`and ${assignees.length - 3} more`}
                            >
                                <PlusIcon />
                            </Button>
                        </Tooltip>
                    ) : (
                        ''
                    )}
                </div>
                <Details {...getDetailsProps()} className="itemDetails">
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
        </ActionList.Item>
    );
};
