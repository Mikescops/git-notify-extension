import { useCallback, useState, type MouseEvent } from 'react';
import { Avatar, Label, Link, IconButton } from '@primer/react';
import { sendBackgroundMessage } from '../../common/messages';
import { CheckIcon } from '@primer/octicons-react';
import { absoluteGitlabUrl } from '../../common/gitlabUrl';
import { createNewTab } from '../utils/createNewTab';
import { ErrorFlash } from './ErrorFlash';
import { InboxRow } from './InboxList';
import { TodoWithAccount } from '../../common/types';

interface Props {
    todo: TodoWithAccount;
}

const getTodoRef = (todo: TodoWithAccount): string | null => {
    if (todo.target_type === 'Project' || todo.target_type === 'Namespace') {
        return null;
    }

    const iid = todo.target?.iid;
    if (typeof iid !== 'number' && (typeof iid !== 'string' || iid.length === 0)) {
        return null;
    }

    if (todo.target_type === 'Issue') {
        return `#${iid}`;
    }
    if (todo.target_type === 'Epic') {
        return `&${iid}`;
    }
    if (todo.target_type === 'Commit') {
        const shortId = todo.target.short_id;
        return typeof shortId === 'string' ? shortId : null;
    }

    return `!${iid}`;
};

const getTodoCopy = (todo: TodoWithAccount): { action: string; description?: string; ref: string | null } => {
    const ref = getTodoRef(todo);
    const body = todo.body?.trim() || undefined;
    const author = todo.author?.name || 'Someone';

    switch (todo.action_name) {
        case 'assigned':
            return { action: `${author} assigned you`, description: body, ref };
        case 'mentioned':
        case 'directly_addressed':
            return { action: `${author} mentioned you`, description: body, ref };
        case 'build_failed':
            return { action: 'Pipeline failed', description: body, ref };
        case 'approval_required':
            return { action: `${author} requested your review`, description: body, ref };
        case 'unmergeable':
            return { action: 'Cannot be merged', description: body, ref };
        case 'marked':
            return { action: 'You were marked', description: body, ref };
        case 'member_access_requested':
            return { action: 'Access requested', description: body, ref };
        case 'merge_train_removed':
            return { action: 'Removed from merge train', description: body, ref };
        default:
            return { action: body || 'Notification', ref };
    }
};

const formatTodoAge = (timestamp: string): string => {
    const seconds = Math.max(0, Math.round((Date.now() - new Date(timestamp).getTime()) / 1000));
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.max(1, Math.round(seconds / 60));

    if (days >= 1) {
        return `${days}d`;
    }
    if (hours >= 1) {
        return `${hours}h`;
    }
    return `${minutes}m`;
};

const toError = (error: unknown): Error =>
    error instanceof Error ? error : new Error('Could not mark this to-do as done.');

export const TodoItem = (props: Props) => {
    const { todo } = props;

    const [visibility, setVisibility] = useState<boolean>(true);
    const [error, setError] = useState<Error>();
    const [pending, setPending] = useState(false);

    const { action, description, ref } = getTodoCopy(todo);
    const age = formatTodoAge(todo.created_at);

    const setTodoAsDone = useCallback(
        (event: MouseEvent) => {
            event.preventDefault();
            event.stopPropagation();
            setPending(true);
            sendBackgroundMessage({ type: 'setTodoAsDone', todoId: todo.id, accountUuid: todo.accountUuid })
                .then(() => {
                    setError(undefined);
                    setVisibility(false);
                })
                .catch((caught) => setError(toError(caught)))
                .finally(() => setPending(false));
        },
        [todo.id, todo.accountUuid]
    );

    return (
        <InboxRow className={visibility ? 'mrItem todoItem' : 'hidden'}>
            <div className="todoRow">
                <Avatar
                    src={absoluteGitlabUrl(
                        todo.author.avatar_url,
                        todo.accountOrigin || (todo.accountHost ? `https://${todo.accountHost}` : '')
                    )}
                    alt=""
                    square
                    size={28}
                    className="todoAvatar"
                />
                <div className="todoContent">
                    <div className="todoHeadline">
                        <Link
                            as="a"
                            href={todo.target_url}
                            onClick={(event: MouseEvent<HTMLElement>) => createNewTab(event, todo.target_url)}
                            className="todoAction"
                            title={action}
                        >
                            {action}
                        </Link>
                        {ref ? (
                            <Label size="small" variant="secondary" className="todoRef">
                                {ref}
                            </Label>
                        ) : null}
                    </div>
                    <p className="todoBody">
                        {description ? <span title={description}>{description}</span> : null}
                        {description ? <span className="todoSeparator"> · </span> : null}
                        <span className="todoTime" title={new Date(todo.created_at).toUTCString()}>
                            {age}
                        </span>
                    </p>
                </div>
                <IconButton
                    variant="invisible"
                    size="small"
                    icon={CheckIcon}
                    aria-label="Mark as done"
                    tooltipDirection="w"
                    onClick={setTodoAsDone}
                    disabled={pending}
                    className="todoDone"
                />
                {error ? (
                    <>
                        <div className="itemBreak"></div>
                        <ErrorFlash error={error} compact onDismiss={() => setError(undefined)} />
                    </>
                ) : null}
            </div>
        </InboxRow>
    );
};
