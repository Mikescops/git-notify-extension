import { pipelineFromMergeRequest, pipelineSortRank } from '../common/pipelineProgress';
import { MergeRequestsDetails } from '../common/types';

export type ListSort = 'default' | 'age_newest' | 'age_oldest' | 'updated_newest' | 'updated_oldest' | 'pipeline';

export type DraftFilter = 'any' | 'draft' | 'not_draft';
export type ApprovedFilter = 'any' | 'approved' | 'not_approved';
export type ListQueryKind = 'mergeRequest' | 'issue' | 'todo';

export interface ListQuery {
    query: string;
    projects: string[];
    labels: string[];
    draft: DraftFilter;
    approved: ApprovedFilter;
    failedPipeline: boolean;
    unresolvedThreads: boolean;
    sort: ListSort;
}

export interface ListQueryItem {
    title: string;
    body?: string;
    created_at: string;
    updated_at?: string | null;
    labels?: unknown;
    source_branch?: string;
    draft?: boolean;
    work_in_progress?: boolean;
    blocking_discussions_resolved?: boolean;
    pipeline?: MergeRequestsDetails['pipeline'];
    head_pipeline?: MergeRequestsDetails['head_pipeline'];
    approvals?: {
        approved?: boolean;
        user_has_approved?: boolean;
        approved_by?: unknown[];
    };
    references?: { full?: string };
    author?: { name?: string; username?: string } | null;
}

export const LIST_SORT_OPTIONS: { id: ListSort; label: string; mergeRequestsOnly?: boolean }[] = [
    { id: 'default', label: 'Default' },
    { id: 'age_newest', label: 'Newest' },
    { id: 'age_oldest', label: 'Oldest' },
    { id: 'updated_newest', label: 'Last updated' },
    { id: 'updated_oldest', label: 'Least recently updated' },
    { id: 'pipeline', label: 'Pipeline status', mergeRequestsOnly: true }
];

export const createEmptyListQuery = (): ListQuery => ({
    query: '',
    projects: [],
    labels: [],
    draft: 'any',
    approved: 'any',
    failedPipeline: false,
    unresolvedThreads: false,
    sort: 'default'
});

export const projectPathFromReference = (reference?: string | null): string => {
    if (!reference) {
        return '';
    }
    return reference.replace(/[#!&]\d+$/, '');
};

export const normalizeLabels = (labels: unknown): string[] => {
    if (!Array.isArray(labels)) {
        return [];
    }

    return labels
        .map((label) => {
            if (typeof label === 'string') {
                return label;
            }
            if (label && typeof label === 'object') {
                if ('name' in label && typeof label.name === 'string') {
                    return label.name;
                }
                if ('title' in label && typeof label.title === 'string') {
                    return label.title;
                }
            }
            return '';
        })
        .filter((label) => label.length > 0);
};

export const uniqueProjects = (items: ListQueryItem[]): string[] => {
    const projects = items.map((item) => projectPathFromReference(item.references?.full)).filter(Boolean);
    return [...new Set(projects)].sort((left, right) => left.localeCompare(right));
};

export const uniqueLabels = (items: ListQueryItem[]): string[] =>
    [...new Set(items.flatMap((item) => normalizeLabels(item.labels)))].sort((left, right) =>
        left.localeCompare(right)
    );

export const isDraftItem = (item: ListQueryItem): boolean => item.draft === true || item.work_in_progress === true;

export const isApprovedItem = (item: ListQueryItem): boolean => Boolean(item.approvals?.approved);

export const listHasApprovalState = (items: ListQueryItem[]): boolean =>
    items.some((item) => {
        const approvals = item.approvals;
        if (!approvals) {
            return false;
        }
        return Boolean(approvals.approved || approvals.user_has_approved || (approvals.approved_by?.length ?? 0) > 0);
    });

export const isListQueryActive = (query: ListQuery): boolean =>
    query.query.trim() !== '' ||
    query.projects.length > 0 ||
    query.labels.length > 0 ||
    query.draft !== 'any' ||
    query.approved !== 'any' ||
    query.failedPipeline ||
    query.unresolvedThreads;

export const hasActiveFilters = (query: ListQuery): boolean =>
    query.projects.length > 0 ||
    query.labels.length > 0 ||
    query.draft !== 'any' ||
    query.approved !== 'any' ||
    query.failedPipeline ||
    query.unresolvedThreads;

const itemHaystack = (item: ListQueryItem): string => {
    const labels = normalizeLabels(item.labels).join(' ');
    const authorName = `${item.author?.name ?? ''} ${item.author?.username ?? ''}`;
    const projectPath = projectPathFromReference(item.references?.full);
    return `${item.title} ${item.body ?? ''} ${authorName} ${item.references?.full ?? ''} ${projectPath} ${
        item.source_branch ?? ''
    } ${labels}`.toLowerCase();
};

const matchesSearch = (item: ListQueryItem, query: string): boolean => {
    if (!query) {
        return true;
    }
    return itemHaystack(item).includes(query);
};

const pipelineStatus = (item: ListQueryItem): string => {
    const pipeline = pipelineFromMergeRequest(item as Pick<MergeRequestsDetails, 'pipeline' | 'head_pipeline'>);
    return pipeline?.status ?? '';
};

const matchesFilters = (item: ListQueryItem, query: ListQuery, kind: ListQueryKind): boolean => {
    if (query.projects.length > 0 && !query.projects.includes(projectPathFromReference(item.references?.full))) {
        return false;
    }

    if (query.labels.length > 0) {
        const labels = normalizeLabels(item.labels);
        if (!query.labels.some((label) => labels.includes(label))) {
            return false;
        }
    }

    if (kind !== 'mergeRequest') {
        return true;
    }

    if (query.draft === 'draft' && !isDraftItem(item)) {
        return false;
    }
    if (query.draft === 'not_draft' && isDraftItem(item)) {
        return false;
    }
    if (query.approved === 'approved' && !isApprovedItem(item)) {
        return false;
    }
    if (query.approved === 'not_approved' && isApprovedItem(item)) {
        return false;
    }
    if (query.failedPipeline && pipelineStatus(item) !== 'failed') {
        return false;
    }
    if (query.unresolvedThreads && item.blocking_discussions_resolved !== false) {
        return false;
    }

    return true;
};

const timestamp = (value?: string | null): number => {
    if (!value) {
        return 0;
    }
    const parsed = new Date(value).getTime();
    return Number.isNaN(parsed) ? 0 : parsed;
};

const updatedAt = (item: ListQueryItem): number => timestamp(item.updated_at) || timestamp(item.created_at);

const compareByDate = (left: number, right: number, direction: 'asc' | 'desc'): number =>
    direction === 'desc' ? right - left : left - right;

const sortListItems = <T extends ListQueryItem>(items: T[], sort: ListSort): T[] => {
    if (sort === 'default') {
        return items;
    }

    return [...items].sort((left, right) => {
        if (sort === 'age_newest') {
            return compareByDate(timestamp(left.created_at), timestamp(right.created_at), 'desc');
        }
        if (sort === 'age_oldest') {
            return compareByDate(timestamp(left.created_at), timestamp(right.created_at), 'asc');
        }
        if (sort === 'updated_newest') {
            return compareByDate(updatedAt(left), updatedAt(right), 'desc');
        }
        if (sort === 'updated_oldest') {
            return compareByDate(updatedAt(left), updatedAt(right), 'asc');
        }

        const rankDiff = pipelineSortRank(pipelineStatus(left)) - pipelineSortRank(pipelineStatus(right));
        if (rankDiff !== 0) {
            return rankDiff;
        }
        return compareByDate(updatedAt(left), updatedAt(right), 'desc');
    });
};

export const applyListQuery = <T extends ListQueryItem>(items: T[], query: ListQuery, kind: ListQueryKind): T[] => {
    const normalizedQuery = query.query.trim().toLowerCase();
    const filtered = items.filter((item) => matchesSearch(item, normalizedQuery) && matchesFilters(item, query, kind));
    return sortListItems(filtered, query.sort);
};
