import { useCallback, useState } from 'react';
import * as browser from 'webextension-polyfill';
import { Avatar, Button, ActionList, Label, Link, Text, Tooltip } from '@primer/react';
import { ClockIcon, CheckIcon } from '@primer/octicons-react';
import { calculateTimeElapsed } from '../helpers';
import { createNewTab } from '../utils/createNewTab';
import { ErrorFlash } from './ErrorFlash';
import { TodoSchema } from '@gitbeaker/rest';

interface Props {
    todo: TodoSchema;
}

const actionToText = (author: string, action: string) => {
    switch (action) {
        case 'assigned':
            return author + ' assigned you to';
        case 'mentioned':
            return author + ' mentioned you in';
        case 'build_failed':
            return 'The build failed for';
        case 'approval_required':
            return author + ' set you as an approver on';
        case 'unmergeable':
            return 'The following MR cannot be merged';
        case 'directly_addressed':
            return author + ' tagged you in';
        case 'marked':
            return 'You were marked on';
        default:
            return 'You received a notification';
    }
};

export const TodoItem = (props: Props) => {
    const { todo } = props;

    const [visibility, setVisibility] = useState<boolean>(true);
    const [error, setError] = useState<Error>();

    const timeElapsed = calculateTimeElapsed(todo.created_at);

    const setTodoAsDone = useCallback(() => {
        browser.runtime
            .sendMessage({ type: 'setTodoAsDone', todoId: todo.id, accountUuid: '1' }) // TODO: fix accountUuid
            .then(() => {
                setError(undefined);
                setVisibility(false);
            })
            .catch((error) => setError(error));
    }, [todo.id]);

    return (
        <ActionList.Item className={visibility ? 'mrItem' : 'hidden'}>
            <div className="itemRow">
                <div className={'avatarsList'}>
                    <Avatar
                        src={todo.author.avatar_url}
                        alt={todo.author.name}
                        square
                        size={40}
                        className="todoAvatar"
                    />
                </div>
                <div className="itemMain" style={{ flex: 1 }}>
                    <Link
                        as="a"
                        href={todo.target_url}
                        onClick={(event: React.MouseEvent<HTMLElement>) => createNewTab(event, todo.target_url)}
                        className={'mrTitle'}
                    >
                        {actionToText(todo.author.name, todo.action_name)} !{String(todo.target.iid)}
                    </Link>
                    <div>
                        <Text className={'todoBody'} title={todo.body}>
                            &#34;{todo.body}&#34;
                        </Text>
                        <Label size="small" variant="secondary" className={'mrLabel labelMuted'}>
                            <ClockIcon /> &#160;{timeElapsed}
                        </Label>
                    </div>
                </div>
                <div className="todoAlign">
                    <Tooltip text={'Mark as done'} type="label" direction="w">
                        <Button variant="default" size="small" className={'mt-1'} onClick={setTodoAsDone}>
                            <CheckIcon />
                        </Button>
                    </Tooltip>
                </div>
                {error ? <ErrorFlash error={error} /> : <></>}
            </div>
        </ActionList.Item>
    );
};
