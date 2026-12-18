import { ThemeProvider } from '@primer/react';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type JSX } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { IssueWithAccount } from '../../common/types';
import { testAccount, testIssue, testUser } from '../../test/fixtures';
import { resetStorage, seedConfiguration } from '../../test/storage';
import { createEmptyListQuery, type ListQuery } from '../listQuery';
import { Issues } from './Issues';

const issue = (overrides: Record<string, unknown> = {}): IssueWithAccount =>
    ({
        ...testIssue,
        ...overrides
    }) as IssueWithAccount;

const login = issue({
    id: 1,
    title: 'Broken login form',
    created_at: '2026-01-01T00:00:00Z',
    labels: ['bug'],
    references: { full: 'pixelswap/web#9', relative: '#9', short: '#9' },
    author: testUser
});

const safari = issue({
    id: 2,
    title: 'Safari clips the options checkbox group',
    created_at: '2026-12-01T00:00:00Z',
    labels: ['safari'],
    references: { full: 'pixelswap/git-notify#18', relative: '#18', short: '#18' },
    author: { ...testUser, name: 'Margaret Hamilton' }
});

const Harness = ({ items = [login, safari] }: { items?: IssueWithAccount[] }): JSX.Element => {
    const [query, setQuery] = useState<ListQuery>(createEmptyListQuery());
    return (
        <ThemeProvider>
            <Issues issues={items} query={query} onQueryChange={setQuery} />
        </ThemeProvider>
    );
};

describe('Issues', () => {
    beforeEach(async () => {
        await resetStorage();
        await seedConfiguration({ accounts: [testAccount] });
    });

    afterEach(async () => {
        cleanup();
        await resetStorage();
    });

    it('filters issues by search text', async () => {
        const user = userEvent.setup();
        render(<Harness />);

        expect(screen.getByRole('link', { name: 'Broken login form' })).toBeInTheDocument();
        await user.type(screen.getByRole('textbox', { name: /search issues/i }), 'safari');

        expect(screen.getByRole('link', { name: 'Safari clips the options checkbox group' })).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Broken login form' })).not.toBeInTheDocument();
    });

    it('filters issues by project and restores the list on clear', async () => {
        const user = userEvent.setup();
        render(<Harness />);

        await user.click(screen.getByRole('button', { name: 'Filter' }));
        await user.click(await screen.findByRole('menuitemcheckbox', { name: 'pixelswap/web' }));

        expect(screen.getByRole('link', { name: 'Broken login form' })).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Safari clips the options checkbox group' })).not.toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Clear' }));

        expect(screen.getByRole('link', { name: 'Broken login form' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Safari clips the options checkbox group' })).toBeInTheDocument();
    });

    it('sorts issues by age', async () => {
        const user = userEvent.setup();
        render(<Harness />);

        await user.click(screen.getByRole('button', { name: 'Sort' }));
        await user.click(await screen.findByRole('menuitemradio', { name: 'Newest' }));

        const sorted = screen.getAllByRole('link', {
            name: /Broken login form|Safari clips the options checkbox group/
        });
        expect(sorted.map((link) => link.textContent)).toEqual([
            'Safari clips the options checkbox group',
            'Broken login form'
        ]);
    });

    it('shows empty-match copy when nothing matches', async () => {
        const user = userEvent.setup();
        render(<Harness />);

        await user.type(screen.getByRole('textbox', { name: /search issues/i }), 'zzzzz');

        expect(screen.getByText('No matching issues')).toBeInTheDocument();
        expect(screen.queryByText(/You're all caught up/)).not.toBeInTheDocument();
    });
});
