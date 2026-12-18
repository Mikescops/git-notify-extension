import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GitLabTokenNotSet } from '../common/errors';
import { defaultSendMessage, emitRuntimeMessage, resetBrowserMocks, sendMessage } from '../test/browser';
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
        window.history.pushState({}, '', '/');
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

    it('shows the Pipelines tab without waiting for merge request data', async () => {
        sendMessage.mockImplementation((message) => {
            if (message?.type === 'getPipelineSteps') {
                return Promise.resolve([]);
            }
            return new Promise(() => undefined) as Promise<never>;
        });
        await seedConfiguration({
            accounts: [testAccount],
            defaultTab: 'pipelines'
        });
        await seedGlobalError(null);

        render(<App />);

        expect(await screen.findByText('No pipeline on the tracked merge requests')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /open in tab/i })).toBeInTheDocument();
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
        expect(screen.getByRole('textbox', { name: /search merge requests/i })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /to review/i })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Pipelines' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Projects' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Pick' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'To-Dos' })).toBeInTheDocument();
    });

    it('opens the pipelines tab from view=pipelines', async () => {
        window.history.pushState({}, '', '/popup.html?view=pipelines');
        await seedSuccessfulPopup();
        render(<App />);
        expect(await screen.findByText('No pipeline on the tracked merge requests')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Pipelines' })).toHaveAttribute('aria-current', 'page');
        expect(document.querySelector('.containerStandalone')).toBeTruthy();
        expect(screen.queryByRole('button', { name: /open in tab/i })).not.toBeInTheDocument();
        window.history.pushState({}, '', '/');
    });

    it('opens a dedicated pipeline from the merge request badge', async () => {
        sendMessage.mockImplementation(async (message) => {
            if (message?.type === 'getPipelineSteps') {
                return [
                    {
                        key: `${ACCOUNT_UUID}:55`,
                        accountUuid: ACCOUNT_UUID,
                        accountHost: 'gitlab.example.com',
                        mergeRequest: {
                            iid: 7,
                            title: 'Fix the pipeline timeout',
                            webUrl: testMergeRequest.web_url,
                            reference: 'group/project!7'
                        },
                        pipeline: {
                            id: 55,
                            projectId: 1,
                            status: 'success',
                            ref: 'fix/timeout',
                            webUrl: 'https://gitlab.example.com/group/project/-/pipelines/55',
                            updatedAt: new Date().toISOString()
                        },
                        stages: [
                            {
                                name: 'test',
                                steps: [
                                    {
                                        id: 101,
                                        kind: 'job',
                                        stage: 'test',
                                        name: 'lint',
                                        status: 'success',
                                        webUrl: 'https://gitlab.example.com/group/project/-/jobs/101',
                                        duration: 12,
                                        allowFailure: false,
                                        failureReason: null
                                    }
                                ]
                            }
                        ]
                    }
                ];
            }
            return defaultSendMessage(message);
        });
        await seedSuccessfulPopup();
        const user = userEvent.setup();
        render(<App />);

        expect(await screen.findByText('Fix the pipeline timeout')).toBeInTheDocument();
        await user.click(screen.getByTitle('Pipeline succeeded'));

        expect(await screen.findByRole('button', { name: 'Back' })).toBeInTheDocument();
        expect(screen.getByText('lint')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /open in tab/i })).not.toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Back' }));
        expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
        expect(screen.getByText('Fix the pipeline timeout')).toBeInTheDocument();
        expect(screen.queryByText('lint')).not.toBeInTheDocument();
    });

    it('switches to Issues and To-Do tabs', async () => {
        await seedSuccessfulPopup();
        const user = userEvent.setup();
        render(<App />);
        expect(await screen.findByText('Fix the pipeline timeout')).toBeInTheDocument();

        await user.click(screen.getByRole('link', { name: /issues/i }));
        expect(await screen.findByText('Broken login form')).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: /search issues/i })).toBeInTheDocument();

        await user.click(screen.getByRole('link', { name: /to-dos/i }));
        expect(await screen.findByText('Ada Lovelace assigned you')).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: /search to-dos/i })).toBeInTheDocument();
        expect(screen.queryByRole('textbox', { name: /search merge requests/i })).not.toBeInTheDocument();
        expect(screen.queryByRole('textbox', { name: /search issues/i })).not.toBeInTheDocument();

        await user.click(screen.getByRole('link', { name: /to review/i }));
        expect(await screen.findByRole('textbox', { name: /search merge requests/i })).toBeInTheDocument();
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

    it('keeps last-good merge requests under a slice error banner', async () => {
        await seedConfiguration({
            accounts: [testAccount],
            defaultTab: 'to_review'
        });
        await seedAccountData(ACCOUNT_UUID, {
            mrReceived: [testMergeRequest],
            mrToReview: 1,
            errors: {
                mrReceived: { name: 'Error', message: 'Failed to fetch extra MR Received details' }
            } as never
        });
        await seedGlobalError(null);

        render(<App />);

        expect(await screen.findByText('Fix the pipeline timeout')).toBeInTheDocument();
        expect(screen.getByText('Failed to fetch extra MR Received details')).toBeInTheDocument();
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

    it('keeps search text when switching away from a list tab and back', async () => {
        await seedSuccessfulPopup();
        const user = userEvent.setup();
        render(<App />);

        const search = await screen.findByRole('textbox', { name: /search merge requests/i });
        await user.type(search, 'timeout');
        expect(search).toHaveValue('timeout');

        await user.click(screen.getByRole('link', { name: /issues/i }));
        expect(await screen.findByRole('textbox', { name: /search issues/i })).toHaveValue('');

        await user.click(screen.getByRole('link', { name: /to review/i }));
        expect(await screen.findByRole('textbox', { name: /search merge requests/i })).toHaveValue('timeout');
    });
});
