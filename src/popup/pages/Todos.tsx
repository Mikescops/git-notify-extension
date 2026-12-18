import { useCallback, useMemo, useState, type JSX } from 'react';
import { CheckIcon } from '@primer/octicons-react';
import { sendBackgroundMessage } from '../../common/messages';
import { TodoItem } from '../components/TodoItem';
import { EmptyItems } from '../components/EmptyItems';
import { ErrorFlash } from '../components/ErrorFlash';
import { InboxList } from '../components/InboxList';
import { ListToolbar } from '../components/ListToolbar';
import { SubNav } from '../components/SubNav';
import { TodoWithAccount } from '../../common/types';
import { applyListQuery, isListQueryActive, uniqueProjects, type ListQuery } from '../listQuery';

interface Props {
    todos: TodoWithAccount[];
    query: ListQuery;
    onQueryChange: (next: ListQuery) => void;
}

const todoReferenceMarker = (targetType: string | undefined): string => {
    if (targetType === 'Issue') {
        return '#';
    }
    if (targetType === 'Epic') {
        return '&';
    }
    return '!';
};

const todoSearchItem = (todo: TodoWithAccount) => {
    const target = todo.target as { title?: string; iid?: number } | undefined;
    const projectPath = todo.project?.path_with_namespace;
    return {
        ...todo,
        title: todo.body || target?.title || '',
        body: todo.body,
        references: projectPath
            ? { full: `${projectPath}${todoReferenceMarker(todo.target_type)}${target?.iid ?? ''}` }
            : undefined
    };
};

export const Todos = (props: Props): JSX.Element => {
    const { todos, query, onQueryChange } = props;
    const todosLength = todos.length;
    const searchItems = useMemo(() => todos.map(todoSearchItem), [todos]);
    const visible = useMemo(() => {
        const matched = new Set(applyListQuery(searchItems, query, 'todo').map((item) => item.id));
        return todos.filter((todo) => matched.has(todo.id));
    }, [query, searchItems, todos]);
    const projects = useMemo(() => uniqueProjects(searchItems), [searchItems]);

    const [todosVisibility, setTodosVisibility] = useState(true);
    const [error, setError] = useState<Error>();
    const [pending, setPending] = useState(false);

    const setAllTodosAsDone = useCallback(() => {
        setPending(true);
        sendBackgroundMessage({ type: 'setTodoAsDone', todoId: null })
            .then(() => {
                setError(undefined);
                setTodosVisibility(false);
            })
            .catch((caught) => {
                setError(caught instanceof Error ? caught : new Error('Could not mark to-dos as done.'));
            })
            .finally(() => setPending(false));
    }, []);

    if (!todos || todosLength === 0 || !todosVisibility) {
        return <EmptyItems />;
    }

    const listClass = isListQueryActive(query) ? 'mrList hasToolbar hasFilterTokens' : 'mrList hasToolbar';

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
            <ListToolbar
                query={query}
                onChange={onQueryChange}
                kind="todo"
                searchPlaceholder="Search to-dos"
                searchAriaLabel="Search to-dos"
                projects={projects}
                labels={[]}
                showDraftFilter={false}
                showApprovedFilter={false}
            />
            {visible.length === 0 ? (
                <div className="emptyContainer">
                    <p className="emptyCopy">No matching to-dos</p>
                </div>
            ) : (
                <InboxList className={listClass}>
                    {visible.map((todo: TodoWithAccount) => (
                        <TodoItem todo={todo} key={`${todo.accountUuid}-${todo.id}`} />
                    ))}
                </InboxList>
            )}
        </>
    );
};
