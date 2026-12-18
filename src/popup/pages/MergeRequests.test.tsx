import { ThemeProvider } from '@primer/react';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type JSX } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MergeRequestWithAccount } from '../../common/types';
import { testAccount, testMergeRequest, testUser } from '../../test/fixtures';
import { resetBrowserMocks } from '../../test/browser';
import { resetStorage, seedConfiguration } from '../../test/storage';
import { createEmptyListQuery, type ListQuery } from '../listQuery';
import { MergeRequests } from './MergeRequests';

const mr = (overrides: Record<string, unknown> = {}): MergeRequestWithAccount =>
    ({
        ...testMergeRequest,
        ...overrides
    }) as MergeRequestWithAccount;

const timeoutMr = mr({
    id: 1,
    title: 'Fix the pipeline timeout',
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-02T00:00:00Z',
    source_branch: 'fix/timeout',
    labels: ['ci'],
    pipeline: { ...testMergeRequest.pipeline, status: 'success' },
    approvals: { user_has_approved: false, approved: false, approved_by: [] }
});

const storageMr = mr({
    id: 2,
    title: 'Harden token storage',
    created_at: '2026-12-01T00:00:00Z',
    updated_at: '2026-12-02T00:00:00Z',
    source_branch: 'fix/storage',
    labels: ['security'],
    pipeline: { ...testMergeRequest.pipeline, id: 56, status: 'failed' },
    blocking_discussions_resolved: false,
    approvals: { user_has_approved: true, approved: true, approved_by: [{ user: testUser }] },
    references: { full: 'pixelswap/web!9', relative: '!9', short: '!9' }
});

const Harness = ({ items = [timeoutMr, storageMr] }: { items?: MergeRequestWithAccount[] }): JSX.Element => {
    const [query, setQuery] = useState<ListQuery>(createEmptyListQuery());
    return (
        <ThemeProvider>
            <MergeRequests mergeRequests={items} query={query} onQueryChange={setQuery} />
        </ThemeProvider>
    );
};

describe('MergeRequests', () => {
    beforeEach(async () => {
        resetBrowserMocks();
        await resetStorage();
        await seedConfiguration({ accounts: [testAccount] });
    });

    afterEach(async () => {
        cleanup();
        await resetStorage();
        resetBrowserMocks();
    });

    it('filters merge requests by search text', async () => {
        const user = userEvent.setup();
        render(<Harness />);

        expect(screen.getByRole('link', { name: 'Fix the pipeline timeout' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Harden token storage' })).toBeInTheDocument();

        await user.type(screen.getByRole('textbox', { name: /search merge requests/i }), 'timeout');

        expect(screen.getByRole('link', { name: 'Fix the pipeline timeout' })).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Harden token storage' })).not.toBeInTheDocument();
    });

    it('applies a failed pipeline filter and restores the list on clear', async () => {
        const user = userEvent.setup();
        render(<Harness />);

        await user.click(screen.getByRole('button', { name: 'Filter' }));
        await user.click(await screen.findByRole('menuitemcheckbox', { name: 'Failed pipeline' }));

        expect(screen.getByRole('link', { name: 'Harden token storage' })).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Fix the pipeline timeout' })).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Clear' })).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Clear' }));

        expect(screen.getByRole('link', { name: 'Fix the pipeline timeout' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Harden token storage' })).toBeInTheDocument();
    });

    it('sorts merge requests by age', async () => {
        const user = userEvent.setup();
        render(<Harness />);

        const initial = screen.getAllByRole('link', { name: /Fix the pipeline timeout|Harden token storage/ });
        expect(initial.map((link) => link.textContent)).toEqual([
            'Fix the pipeline timeout',
            'Harden token storage'
        ]);

        await user.click(screen.getByRole('button', { name: 'Sort' }));
        await user.click(await screen.findByRole('menuitemradio', { name: 'Newest' }));

        const sorted = screen.getAllByRole('link', { name: /Fix the pipeline timeout|Harden token storage/ });
        expect(sorted.map((link) => link.textContent)).toEqual([
            'Harden token storage',
            'Fix the pipeline timeout'
        ]);
    });

    it('shows empty-match copy when nothing matches', async () => {
        const user = userEvent.setup();
        render(<Harness />);

        await user.type(screen.getByRole('textbox', { name: /search merge requests/i }), 'zzzzz');

        expect(screen.getByText('No matching merge requests')).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: /search merge requests/i })).toBeInTheDocument();
        expect(screen.queryByText(/You're all caught up/)).not.toBeInTheDocument();
    });

    it('hides the draft filter on the drafts tab', async () => {
        const user = userEvent.setup();
        render(
            <ThemeProvider>
                <MergeRequests
                    mergeRequests={[timeoutMr, storageMr]}
                    query={createEmptyListQuery()}
                    onQueryChange={() => undefined}
                    showDraftFilter={false}
                />
            </ThemeProvider>
        );

        await user.click(screen.getByRole('button', { name: 'Filter' }));

        expect(screen.queryByRole('menuitemcheckbox', { name: 'Draft' })).not.toBeInTheDocument();
        expect(screen.queryByRole('menuitemcheckbox', { name: 'Ready' })).not.toBeInTheDocument();
        expect(screen.getByRole('menuitemcheckbox', { name: 'Failed pipeline' })).toBeInTheDocument();
    });

    it('shows the host when merge requests come from more than one GitLab', () => {
        render(
            <ThemeProvider>
                <MergeRequests
                    mergeRequests={[
                        timeoutMr,
                        mr({
                            ...storageMr,
                            accountUuid: 'other-account',
                            accountHost: 'gitlab.company.com'
                        })
                    ]}
                    query={createEmptyListQuery()}
                    onQueryChange={() => undefined}
                />
            </ThemeProvider>
        );

        expect(screen.getByText('gitlab.example.com')).toBeInTheDocument();
        expect(screen.getByText('gitlab.company.com')).toBeInTheDocument();
    });

    it('shows the caught-up empty state when the list is empty', () => {
        render(
            <ThemeProvider>
                <MergeRequests
                    mergeRequests={[]}
                    query={createEmptyListQuery()}
                    onQueryChange={() => undefined}
                />
            </ThemeProvider>
        );

        expect(screen.getByText(/You're all caught up/)).toBeInTheDocument();
        expect(screen.queryByRole('textbox', { name: /search merge requests/i })).not.toBeInTheDocument();
    });
});
