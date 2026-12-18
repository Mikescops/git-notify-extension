import { useCallback, useState, type JSX } from 'react';
import { ActionList } from '@primer/react';
import { CheckIcon } from '@primer/octicons-react';
import * as browser from 'webextension-polyfill';
import { TodoItem } from '../components/TodoItem';
import { EmptyItems } from '../components/EmptyItems';
import { ErrorFlash } from '../components/ErrorFlash';
import { SubNav } from '../components/SubNav';
import { TodoWithAccount } from '../../common/types';

interface Props {
    todos: TodoWithAccount[];
}

export const Todos = (props: Props): JSX.Element => {
    const todosLength = props.todos.length;

    const [todosVisibility, setTodosVisibility] = useState(true);
    const [error, setError] = useState<Error>();
    const [pending, setPending] = useState(false);

    const setAllTodosAsDone = useCallback(() => {
        setPending(true);
        browser.runtime
            .sendMessage({ type: 'setTodoAsDone', todoId: null })
            .then(() => {
                setError(undefined);
                setTodosVisibility(false);
            })
            .catch((caught) => {
                setError(caught instanceof Error ? caught : new Error('Could not mark to-dos as done.'));
            })
            .finally(() => setPending(false));
    }, []);

    if (!props.todos || todosLength === 0 || !todosVisibility) {
        return <EmptyItems />;
    }

    return (
        <>
            {todosLength > 1 && todosVisibility ? (
                <SubNav
                    title={`${todosLength} tasks to complete`}
                    action={{
                        label: 'Mark all as done',
                        icon: CheckIcon,
                        onClick: setAllTodosAsDone,
                        disabled: pending
                    }}
                />
            ) : null}
            {error ? <ErrorFlash error={error} compact onDismiss={() => setError(undefined)} /> : null}
            <ActionList className={'mrList'} role="list" variant="full">
                {props.todos.map((todo: TodoWithAccount) => (
                    <TodoItem todo={todo} key={`${todo.accountUuid}-${todo.id}`} />
                ))}
            </ActionList>
        </>
    );
};
