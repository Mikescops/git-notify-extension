import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GitLabTokenNotSet } from '../common/errors';
import { emitRuntimeMessage, resetBrowserMocks, sendMessage } from '../test/browser';
import { ACCOUNT_UUID, testAccount, testIssue, testMergeRequest, testTodo } from '../test/fixtures';
import { resetStorage, seedAccountData, seedConfiguration, seedGlobalError } from '../test/storage';
import { App } from './App';

const seedSuccessfulPopup = async () => {
    await seedConfiguration({
        accounts: [testAccount],
        defaultTab: 'to_review'
    });
    await seedAccountData(ACCOUNT_UUID, {
        mrReceived: [testMergeRequest],
        mrToReview: 1,
        issues: [testIssue],
        todos: [testTodo]
    });
    await seedGlobalError(null);
};

describe('Popup App', () => {
    beforeEach(async () => {
        resetBrowserMocks();
        await resetStorage();
    });

    afterEach(async () => {
        cleanup();
        await resetStorage();
    });

    it('shows the Projects tab without waiting for merge request data', async () => {
        sendMessage.mockImplementation((message) => {
            if (message?.type === 'getQuickProjects') {
                return Promise.resolve({ favorites: [], workedOn: [] });
            }
            return new Promise(() => undefined) as Promise<never>;
        });
        await seedConfiguration({
            accounts: [testAccount],
            defaultTab: 'projects'
        });
        await seedGlobalError(null);

        render(<App />);

        expect(await screen.findByRole('textbox', { name: /search projects/i })).toBeInTheDocument();
        expect(await screen.findByText('No starred or contributed projects')).toBeInTheDocument();
    });

    it('shows a loading state while data is fetched', async () => {
        sendMessage.mockImplementation(() => new Promise(() => undefined) as Promise<never>);
        await seedSuccessfulPopup();
        render(<App />);
        expect(document.querySelector('svg')).toBeTruthy();
    });

    it('shows onboarding when the GitLab token is missing', async () => {
        await seedConfiguration({ accounts: [testAccount] });
        await seedGlobalError(new GitLabTokenNotSet());
        render(<App />);
        expect(await screen.findByText('Welcome to Git Notify for GitLab!')).toBeInTheDocument();
        expect(screen.getByText('Go to the options to configure the extension')).toBeInTheDocument();
    });

    it('renders merge requests on the To Review tab', async () => {
        await seedSuccessfulPopup();
        render(<App />);
        expect(await screen.findByText('Fix the pipeline timeout')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /to review/i })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Projects' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Pick' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'To-Dos' })).toBeInTheDocument();
    });

    it('switches to Issues and To-Do tabs', async () => {
        await seedSuccessfulPopup();
        const user = userEvent.setup();
        render(<App />);
        expect(await screen.findByText('Fix the pipeline timeout')).toBeInTheDocument();

        await user.click(screen.getByRole('link', { name: /issues/i }));
        expect(await screen.findByText('Broken login form')).toBeInTheDocument();

        await user.click(screen.getByRole('link', { name: /to-dos/i }));
        expect(await screen.findByText('Ada Lovelace assigned you')).toBeInTheDocument();
    });

    it('shows a fetch error banner instead of an empty inbox', async () => {
        await seedConfiguration({
            accounts: [testAccount],
            defaultTab: 'to_review'
        });
        await seedAccountData(ACCOUNT_UUID, {
            mrReceived: { message: '401' } as never,
            mrToReview: 0
        });
        await seedGlobalError(null);

        render(<App />);

        expect(await screen.findByText('401')).toBeInTheDocument();
        expect(screen.queryByText(/You're all caught up/)).not.toBeInTheDocument();
    });

    it('asks the backend to refresh GitLab data', async () => {
        await seedSuccessfulPopup();
        const user = userEvent.setup();
        render(<App />);
        expect(await screen.findByText('Fix the pipeline timeout')).toBeInTheDocument();

        sendMessage.mockClear();
        await user.click(screen.getByRole('button', { name: /refresh/i }));

        expect(sendMessage).toHaveBeenCalledWith({ type: 'getLatestDataFromGitLab' });
    });

    it('reloads stored data when GitLab data is updated', async () => {
        await seedSuccessfulPopup();
        render(<App />);
        expect(await screen.findByText('Fix the pipeline timeout')).toBeInTheDocument();

        await seedAccountData(ACCOUNT_UUID, {
            mrReceived: [{ ...testMergeRequest, title: 'Newly polled MR' }],
            mrToReview: 1
        });

        sendMessage.mockClear();
        emitRuntimeMessage({ type: 'gitlabDataUpdated' });

        expect(await screen.findByText('Newly polled MR')).toBeInTheDocument();
        expect(sendMessage).toHaveBeenCalledWith({ type: 'ping' });
        expect(sendMessage).not.toHaveBeenCalledWith({ type: 'getLatestDataFromGitLab' });
    });

    it('hides configured tabs from the nav', async () => {
        await seedConfiguration({
            accounts: [testAccount],
            defaultTab: 'to_review',
            hiddenTabs: ['pick', 'projects']
        });
        await seedAccountData(ACCOUNT_UUID, {
            mrReceived: [testMergeRequest],
            mrToReview: 1
        });
        await seedGlobalError(null);

        render(<App />);

        expect(await screen.findByText('Fix the pipeline timeout')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /to review/i })).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Pick' })).not.toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Projects' })).not.toBeInTheDocument();
    });

    it('opens the first visible tab when the default tab is hidden', async () => {
        await seedConfiguration({
            accounts: [testAccount],
            defaultTab: 'projects',
            hiddenTabs: ['projects']
        });
        await seedAccountData(ACCOUNT_UUID, {
            mrReceived: [testMergeRequest],
            mrToReview: 1
        });
        await seedGlobalError(null);

        render(<App />);

        expect(await screen.findByText('Fix the pipeline timeout')).toBeInTheDocument();
        expect(screen.queryByRole('textbox', { name: /search projects/i })).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: /to review/i })).toHaveAttribute('aria-current', 'page');
    });
});
