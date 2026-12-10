import { ThemeProvider } from '@primer/react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GITLAB_QUERY_QUICK_PROJECTS } from '../../common/gitlabQueries';
import { writeGitlabQueryCache } from '../../common/storage/gitlabQueryCache';
import { QuickProject } from '../../common/types';
import { createTab, resetBrowserMocks, sendMessage } from '../../test/browser';
import { ACCOUNT_UUID, testAccount } from '../../test/fixtures';
import { resetStorage, seedConfiguration } from '../../test/storage';
import { Projects } from './Projects';

const project = (overrides: Partial<QuickProject>): QuickProject => ({
    id: 1,
    name: 'git-notify',
    pathWithNamespace: 'pixelswap/git-notify',
    webUrl: 'https://gitlab.example.com/pixelswap/git-notify',
    lastActivityAt: new Date().toISOString(),
    starred: true,
    accountUuid: 'acc-1',
    accountHost: 'gitlab.example.com',
    ...overrides
});

const favorite = project({ starred: true });
const contributed = project({
    id: 2,
    name: 'website',
    pathWithNamespace: 'pixelswap/website',
    webUrl: 'https://gitlab.example.com/pixelswap/website',
    starred: false
});

describe('Projects', () => {
    beforeEach(async () => {
        resetBrowserMocks();
        await resetStorage();
        await seedConfiguration({ accounts: [testAccount] });
        sendMessage.mockImplementation(async (message) => {
            if (message?.type === 'getQuickProjects') {
                return { favorites: [favorite], workedOn: [contributed] };
            }
            return undefined;
        });
    });

    afterEach(async () => {
        cleanup();
        await resetStorage();
        resetBrowserMocks();
    });

    it('lists starred and contributed projects and opens a project URL', async () => {
        const user = userEvent.setup();
        render(
            <ThemeProvider>
                <Projects />
            </ThemeProvider>
        );

        expect(await screen.findByRole('link', { name: /git-notify/i })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /website/i })).toBeInTheDocument();
        expect(screen.getByText('Favorites')).toBeInTheDocument();
        expect(screen.getByText('Worked on')).toBeInTheDocument();

        await user.click(screen.getByRole('link', { name: /git-notify/i }));

        expect(createTab).toHaveBeenCalledWith({
            url: favorite.webUrl,
            active: true
        });
    });

    it('filters projects by name and path', async () => {
        const user = userEvent.setup();
        render(
            <ThemeProvider>
                <Projects />
            </ThemeProvider>
        );

        expect(await screen.findByRole('link', { name: /website/i })).toBeInTheDocument();

        await user.type(screen.getByRole('textbox', { name: /search projects/i }), 'git-notify');

        expect(screen.getByRole('link', { name: /git-notify/i })).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: /website/i })).not.toBeInTheDocument();

        await user.clear(screen.getByRole('textbox', { name: /search projects/i }));
        await user.type(screen.getByRole('textbox', { name: /search projects/i }), 'pixelswap/website');

        expect(screen.queryByRole('link', { name: /git-notify/i })).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: /website/i })).toBeInTheDocument();
    });

    it('shows the cached list immediately while a refresh is in flight', async () => {
        await writeGitlabQueryCache(
            GITLAB_QUERY_QUICK_PROJECTS,
            { favorites: [favorite], workedOn: [contributed] },
            { accountUuids: [ACCOUNT_UUID] }
        );
        sendMessage.mockImplementation(() => new Promise(() => undefined) as Promise<never>);

        render(
            <ThemeProvider>
                <Projects />
            </ThemeProvider>
        );

        expect(screen.getByRole('link', { name: /git-notify/i })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /website/i })).toBeInTheDocument();
        expect(screen.getByText('Updating projects')).toBeInTheDocument();
    });

    it('replaces the cached list when the refresh returns', async () => {
        await writeGitlabQueryCache(
            GITLAB_QUERY_QUICK_PROJECTS,
            { favorites: [favorite], workedOn: [] },
            { accountUuids: [ACCOUNT_UUID] }
        );
        let resolveRefresh: (value: { favorites: QuickProject[]; workedOn: QuickProject[] }) => void =
            () => undefined;
        const pendingRefresh = new Promise<{ favorites: QuickProject[]; workedOn: QuickProject[] }>((resolve) => {
            resolveRefresh = resolve;
        });
        sendMessage.mockImplementation(() => pendingRefresh);

        render(
            <ThemeProvider>
                <Projects />
            </ThemeProvider>
        );

        expect(screen.getByRole('link', { name: /git-notify/i })).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: /website/i })).not.toBeInTheDocument();

        resolveRefresh({ favorites: [], workedOn: [contributed] });

        await waitFor(() => {
            expect(screen.queryByRole('link', { name: /git-notify/i })).not.toBeInTheDocument();
        });
        expect(screen.getByRole('link', { name: /website/i })).toBeInTheDocument();
    });

    it('does not keep peeked projects from another account', async () => {
        const otherAccountProject = project({
            name: 'secret-project',
            pathWithNamespace: 'other/secret-project',
            webUrl: 'https://gitlab.example.com/other/secret-project',
            accountUuid: 'other-account'
        });
        await writeGitlabQueryCache(
            GITLAB_QUERY_QUICK_PROJECTS,
            { favorites: [otherAccountProject], workedOn: [] },
            { accountUuids: ['other-account'] }
        );

        render(
            <ThemeProvider>
                <Projects />
            </ThemeProvider>
        );

        await waitFor(() => {
            expect(screen.queryByRole('link', { name: /secret-project/i })).not.toBeInTheDocument();
        });
        expect(await screen.findByRole('link', { name: /git-notify/i })).toBeInTheDocument();
    });
});
