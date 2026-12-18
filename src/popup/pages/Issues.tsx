import { useMemo, type JSX } from 'react';
import { ActionList } from '@primer/react';
import { IssueSchema } from '@gitbeaker/rest';
import { EmptyItems } from '../components/EmptyItems';
import { IssueItem } from '../components/IssueItem';
import { ListToolbar } from '../components/ListToolbar';
import { applyListQuery, isListQueryActive, uniqueLabels, uniqueProjects, type ListQuery } from '../listQuery';

interface Props {
    issues: IssueSchema[];
    query: ListQuery;
    onQueryChange: (next: ListQuery) => void;
}

export const Issues = (props: Props): JSX.Element => {
    const { issues, query, onQueryChange } = props;
    const visible = useMemo(() => applyListQuery(issues ?? [], query, 'issue'), [issues, query]);
    const projects = useMemo(() => uniqueProjects(issues ?? []), [issues]);
    const labels = useMemo(() => uniqueLabels(issues ?? []), [issues]);

    if (!issues || issues.length === 0) {
        return <EmptyItems />;
    }

    const listClass = isListQueryActive(query) ? 'mrList hasToolbar hasFilterTokens' : 'mrList hasToolbar';

    return (
        <>
            <ListToolbar
                query={query}
                onChange={onQueryChange}
                kind="issue"
                searchPlaceholder="Search issues"
                searchAriaLabel="Search issues"
                projects={projects}
                labels={labels}
                showDraftFilter={false}
                showApprovedFilter={false}
            />
            {visible.length === 0 ? (
                <div className="emptyContainer">
                    <p className="emptyCopy">No matching issues</p>
                </div>
            ) : (
                <ActionList className={listClass} role="list" variant="full">
                    {visible.map((issue: IssueSchema) => (
                        <IssueItem issue={issue} key={issue.id} />
                    ))}
                </ActionList>
            )}
        </>
    );
};
