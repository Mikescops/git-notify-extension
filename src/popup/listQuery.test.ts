import { IssueSchema } from '@gitbeaker/rest';
import { describe, expect, it } from 'vitest';
import { MergeRequestsDetails } from '../common/types';
import { testIssue, testMergeRequest, testUser } from '../test/fixtures';
import {
    applyListQuery,
    createEmptyListQuery,
    hasActiveFilters,
    isListQueryActive,
    listHasApprovalState,
    normalizeLabels,
    projectPathFromReference,
    uniqueLabels,
    uniqueProjects,
    type ListQuery
} from './listQuery';

const mr = (overrides: Record<string, unknown> = {}): MergeRequestsDetails =>
    ({
        ...testMergeRequest,
        ...overrides
    }) as MergeRequestsDetails;

const issue = (overrides: Record<string, unknown> = {}): IssueSchema =>
    ({
        ...testIssue,
        ...overrides
    }) as IssueSchema;

const query = (overrides: Partial<ListQuery> = {}): ListQuery => ({
    ...createEmptyListQuery(),
    ...overrides
});

const titles = (items: { title: string }[]): string[] => items.map((item) => item.title);

describe('projectPathFromReference', () => {
    it('strips merge request and issue iids', () => {
        expect(projectPathFromReference('pixelswap/git-notify!7')).toBe('pixelswap/git-notify');
        expect(projectPathFromReference('pixelswap/web#9')).toBe('pixelswap/web');
        expect(projectPathFromReference('gitlab-org/gitlab!14')).toBe('gitlab-org/gitlab');
        expect(projectPathFromReference('pixelswap/web&3')).toBe('pixelswap/web');
        expect(projectPathFromReference('')).toBe('');
    });
});

describe('normalizeLabels', () => {
    it('reads string labels and object names', () => {
        expect(normalizeLabels(['bug', 'frontend'])).toEqual(['bug', 'frontend']);
        expect(normalizeLabels([{ name: 'ci' }, { title: 'ux' }])).toEqual(['ci', 'ux']);
        expect(normalizeLabels(undefined)).toEqual([]);
    });
});

describe('uniqueProjects and uniqueLabels', () => {
    it('collects sorted unique values from the current list', () => {
        const items = [
            mr({ references: { full: 'pixelswap/web!2', relative: '!2', short: '!2' }, labels: ['frontend'] }),
            mr({
                references: { full: 'pixelswap/git-notify!1', relative: '!1', short: '!1' },
                labels: ['ci', 'frontend']
            })
        ];

        expect(uniqueProjects(items)).toEqual(['pixelswap/git-notify', 'pixelswap/web']);
        expect(uniqueLabels(items)).toEqual(['ci', 'frontend']);
    });
});

describe('applyListQuery search', () => {
    const timeout = mr({ id: 1, title: 'Fix the pipeline timeout', source_branch: 'fix/timeout' });
    const storage = mr({
        id: 2,
        title: 'Harden token storage',
        references: { full: 'pixelswap/web!9', relative: '!9', short: '!9' },
        source_branch: 'fix/storage',
        author: { ...testUser, name: 'Grace Hopper', username: 'ghopper' },
        labels: ['security']
    });

    it('matches title, author, project path, branch, and labels', () => {
        const items = [timeout, storage];

        expect(titles(applyListQuery(items, query({ query: 'timeout' }), 'mergeRequest'))).toEqual([
            'Fix the pipeline timeout'
        ]);
        expect(titles(applyListQuery(items, query({ query: 'grace' }), 'mergeRequest'))).toEqual([
            'Harden token storage'
        ]);
        expect(titles(applyListQuery(items, query({ query: 'ghopper' }), 'mergeRequest'))).toEqual([
            'Harden token storage'
        ]);
        expect(titles(applyListQuery(items, query({ query: 'pixelswap/web' }), 'mergeRequest'))).toEqual([
            'Harden token storage'
        ]);
        expect(titles(applyListQuery(items, query({ query: 'fix/timeout' }), 'mergeRequest'))).toEqual([
            'Fix the pipeline timeout'
        ]);
        expect(titles(applyListQuery(items, query({ query: 'security' }), 'mergeRequest'))).toEqual([
            'Harden token storage'
        ]);
    });

    it('is case insensitive and ignores surrounding whitespace', () => {
        expect(applyListQuery([timeout], query({ query: '  TIMEOUT  ' }), 'mergeRequest')).toHaveLength(1);
    });
});

describe('applyListQuery filters', () => {
    const ready = mr({
        id: 1,
        title: 'Ready',
        draft: false,
        work_in_progress: false,
        blocking_discussions_resolved: true,
        references: { full: 'pixelswap/git-notify!1', relative: '!1', short: '!1' },
        labels: ['ci'],
        approvals: { user_has_approved: false, approved: false, approved_by: [] },
        pipeline: { ...testMergeRequest.pipeline, status: 'success' }
    });
    const draft = mr({
        id: 2,
        title: 'Draft',
        draft: true,
        work_in_progress: true,
        blocking_discussions_resolved: true,
        references: { full: 'pixelswap/web!2', relative: '!2', short: '!2' },
        labels: ['ux'],
        approvals: { user_has_approved: false, approved: false, approved_by: [] },
        pipeline: { ...testMergeRequest.pipeline, status: 'running' }
    });
    const approved = mr({
        id: 3,
        title: 'Approved',
        draft: false,
        work_in_progress: false,
        blocking_discussions_resolved: false,
        references: { full: 'pixelswap/git-notify!3', relative: '!3', short: '!3' },
        labels: ['ci', 'docs'],
        approvals: { user_has_approved: true, approved: true, approved_by: [{ user: testUser }] },
        pipeline: { ...testMergeRequest.pipeline, status: 'failed' }
    });

    it('filters drafts, approvals, failed pipelines, and unresolved threads', () => {
        const items = [ready, draft, approved];

        expect(titles(applyListQuery(items, query({ draft: 'draft' }), 'mergeRequest'))).toEqual(['Draft']);
        expect(titles(applyListQuery(items, query({ draft: 'not_draft' }), 'mergeRequest'))).toEqual([
            'Ready',
            'Approved'
        ]);
        expect(titles(applyListQuery(items, query({ approved: 'approved' }), 'mergeRequest'))).toEqual(['Approved']);
        expect(titles(applyListQuery(items, query({ approved: 'not_approved' }), 'mergeRequest'))).toEqual([
            'Ready',
            'Draft'
        ]);
        expect(titles(applyListQuery(items, query({ failedPipeline: true }), 'mergeRequest'))).toEqual(['Approved']);
        expect(titles(applyListQuery(items, query({ unresolvedThreads: true }), 'mergeRequest'))).toEqual(['Approved']);
    });

    it('ORs projects and labels and ANDs across filter kinds', () => {
        const items = [ready, draft, approved];

        expect(
            titles(
                applyListQuery(
                    items,
                    query({ projects: ['pixelswap/git-notify', 'pixelswap/web'] }),
                    'mergeRequest'
                )
            )
        ).toEqual(['Ready', 'Draft', 'Approved']);
        expect(titles(applyListQuery(items, query({ labels: ['ux', 'docs'] }), 'mergeRequest'))).toEqual([
            'Draft',
            'Approved'
        ]);
        expect(
            titles(
                applyListQuery(
                    items,
                    query({ projects: ['pixelswap/git-notify'], labels: ['ci'], approved: 'approved' }),
                    'mergeRequest'
                )
            )
        ).toEqual(['Approved']);
    });

    it('ignores merge-request filters when querying issues', () => {
        const login = issue({ id: 1, title: 'Login', labels: ['bug'], references: { full: 'pixelswap/web#1' } });
        const docs = issue({ id: 2, title: 'Docs', labels: ['docs'], references: { full: 'pixelswap/git-notify#2' } });

        expect(
            titles(applyListQuery([login, docs], query({ failedPipeline: true, labels: ['bug'] }), 'issue'))
        ).toEqual(['Login']);
        expect(titles(applyListQuery([login, docs], query({ projects: ['pixelswap/git-notify'] }), 'issue'))).toEqual([
            'Docs'
        ]);
    });
});

describe('applyListQuery sort', () => {
    const older = mr({
        id: 1,
        title: 'Older',
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-06-01T00:00:00Z',
        pipeline: { ...testMergeRequest.pipeline, status: 'success' }
    });
    const newer = mr({
        id: 2,
        title: 'Newer',
        created_at: '2026-12-01T00:00:00Z',
        updated_at: '2026-12-02T00:00:00Z',
        pipeline: { ...testMergeRequest.pipeline, status: 'failed' }
    });
    const running = mr({
        id: 3,
        title: 'Running',
        created_at: '2026-11-01T00:00:00Z',
        updated_at: '2026-11-02T00:00:00Z',
        pipeline: { ...testMergeRequest.pipeline, status: 'running' }
    });
    const missingUpdate = mr({
        id: 4,
        title: 'Missing update',
        created_at: '2026-10-01T00:00:00Z',
        updated_at: undefined,
        pipeline: { ...testMergeRequest.pipeline, status: 'success' }
    });

    it('keeps the original order for the default sort', () => {
        expect(titles(applyListQuery([older, newer, running], query(), 'mergeRequest'))).toEqual([
            'Older',
            'Newer',
            'Running'
        ]);
    });

    it('sorts by age and last update', () => {
        const items = [older, newer, missingUpdate];

        expect(titles(applyListQuery(items, query({ sort: 'age_newest' }), 'mergeRequest'))).toEqual([
            'Newer',
            'Missing update',
            'Older'
        ]);
        expect(titles(applyListQuery(items, query({ sort: 'age_oldest' }), 'mergeRequest'))).toEqual([
            'Older',
            'Missing update',
            'Newer'
        ]);
        expect(titles(applyListQuery(items, query({ sort: 'updated_newest' }), 'mergeRequest'))).toEqual([
            'Newer',
            'Missing update',
            'Older'
        ]);
        expect(titles(applyListQuery(items, query({ sort: 'updated_oldest' }), 'mergeRequest'))).toEqual([
            'Older',
            'Missing update',
            'Newer'
        ]);
    });

    it('sorts failed pipelines above running then the rest', () => {
        expect(titles(applyListQuery([older, newer, running], query({ sort: 'pipeline' }), 'mergeRequest'))).toEqual([
            'Newer',
            'Running',
            'Older'
        ]);
    });
});

describe('list query flags', () => {
    it('treats search and filters as an active query', () => {
        expect(isListQueryActive(query())).toBe(false);
        expect(isListQueryActive(query({ query: 'timeout' }))).toBe(true);
        expect(isListQueryActive(query({ failedPipeline: true }))).toBe(true);
        expect(hasActiveFilters(query({ query: 'timeout' }))).toBe(false);
        expect(hasActiveFilters(query({ draft: 'draft' }))).toBe(true);
        expect(isListQueryActive(query({ sort: 'age_newest' }))).toBe(false);
    });

    it('detects approval state from the list', () => {
        expect(
            listHasApprovalState([
                mr({ approvals: { approved: false, user_has_approved: false, approved_by: [] } })
            ])
        ).toBe(false);
        expect(
            listHasApprovalState([
                mr({ approvals: { approved: true, user_has_approved: false, approved_by: [] } })
            ])
        ).toBe(true);
        expect(
            listHasApprovalState([
                mr({ approvals: { approved: false, user_has_approved: false, approved_by: [{ user: testUser }] } })
            ])
        ).toBe(true);
    });
});

describe('todo search', () => {
    it('matches to-do body text', () => {
        const assigned = {
            id: 1,
            title: 'Please review the login fix',
            body: 'Please review the login fix',
            created_at: '2026-01-01T00:00:00Z',
            author: { name: 'Ada Lovelace', username: 'ada' }
        };
        const mention = {
            id: 2,
            title: 'Pipeline failed',
            body: 'Pipeline failed',
            created_at: '2026-01-02T00:00:00Z',
            author: { name: 'Grace Hopper', username: 'grace' }
        };

        expect(titles(applyListQuery([assigned, mention], query({ query: 'login' }), 'todo'))).toEqual([
            'Please review the login fix'
        ]);
    });
});
