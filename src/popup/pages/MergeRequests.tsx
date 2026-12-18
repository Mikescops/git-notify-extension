import { useMemo, type JSX } from 'react';
import { ActionList } from '@primer/react';
import { EmptyItems } from '../components/EmptyItems';
import { ListToolbar } from '../components/ListToolbar';
import { MergeRequestItem } from '../components/MergeRequestItem';
import { hasMultipleHosts } from '../../common/gitlabHost';
import { MergeRequestWithAccount, PipelineProgressRow } from '../../common/types';
import {
    applyListQuery,
    isListQueryActive,
    listHasApprovalState,
    uniqueLabels,
    uniqueProjects,
    type ListQuery
} from '../listQuery';

interface Props {
    mergeRequests: MergeRequestWithAccount[];
    query: ListQuery;
    onQueryChange: (next: ListQuery) => void;
    showDraftFilter?: boolean;
    onOpenPipeline?: (pipeline: PipelineProgressRow) => void;
}

export const MergeRequests = (props: Props): JSX.Element => {
    const { mergeRequests, query, onQueryChange, showDraftFilter = true, onOpenPipeline } = props;
    const visible = useMemo(
        () => applyListQuery(mergeRequests ?? [], query, 'mergeRequest'),
        [mergeRequests, query]
    );
    const projects = useMemo(() => uniqueProjects(mergeRequests ?? []), [mergeRequests]);
    const labels = useMemo(() => uniqueLabels(mergeRequests ?? []), [mergeRequests]);
    const showApprovedFilter = useMemo(() => listHasApprovalState(mergeRequests ?? []), [mergeRequests]);
    const showHost = useMemo(() => hasMultipleHosts(mergeRequests ?? []), [mergeRequests]);

    if (!mergeRequests || mergeRequests.length === 0) {
        return <EmptyItems />;
    }

    const listClass = isListQueryActive(query) ? 'mrList hasToolbar hasFilterTokens' : 'mrList hasToolbar';

    return (
        <>
            <ListToolbar
                query={query}
                onChange={onQueryChange}
                kind="mergeRequest"
                searchPlaceholder="Search merge requests"
                searchAriaLabel="Search merge requests"
                projects={projects}
                labels={labels}
                showDraftFilter={showDraftFilter}
                showApprovedFilter={showApprovedFilter}
            />
            {visible.length === 0 ? (
                <div className="emptyContainer">
                    <p className="emptyCopy">No matching merge requests</p>
                </div>
            ) : (
                <ActionList className={listClass} role="list" variant="full">
                    {visible.map((mr) => (
                        <MergeRequestItem
                            mr={mr}
                            key={`${mr.accountUuid}-${mr.id}`}
                            showHost={showHost}
                            onOpenPipeline={onOpenPipeline}
                        />
                    ))}
                </ActionList>
            )}
        </>
    );
};
