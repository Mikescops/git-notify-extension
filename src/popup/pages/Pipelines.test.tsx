import { ThemeProvider } from '@primer/react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GITLAB_QUERY_PIPELINE_STEPS } from '../../common/gitlabQueries';
import { writeGitlabQueryCache } from '../../common/storage/gitlabQueryCache';
import { PipelineProgressRow } from '../../common/types';
import { createTab, getURL, resetBrowserMocks, sendMessage } from '../../test/browser';
import { ACCOUNT_UUID, testAccount } from '../../test/fixtures';
import { resetStorage, seedConfiguration } from '../../test/storage';
import { Pipelines } from './Pipelines';

const runningPipeline: PipelineProgressRow = {
    key: `${ACCOUNT_UUID}:58`,
    accountUuid: ACCOUNT_UUID,
    accountHost: 'gitlab.example.com',
    mergeRequest: {
        iid: 12,
        title: 'Retry GitLab 429s in the poller',
        webUrl: 'https://gitlab.example.com/pixelswap/git-notify/-/merge_requests/12',
        reference: 'pixelswap/git-notify!12'
    },
    pipeline: {
        id: 58,
        projectId: 1,
        status: 'running',
        ref: 'fix/rate-limit',
        webUrl: 'https://gitlab.example.com/pixelswap/git-notify/-/pipelines/58',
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
                    webUrl: 'https://gitlab.example.com/pixelswap/git-notify/-/jobs/101',
                    duration: 12,
                    allowFailure: false,
                    failureReason: null
                },
                {
                    id: 102,
                    kind: 'job',
                    stage: 'test',
                    name: 'unit',
                    status: 'failed',
                    webUrl: 'https://gitlab.example.com/pixelswap/git-notify/-/jobs/102',
                    duration: null,
                    allowFailure: false,
                    failureReason: 'script_failure'
                }
            ]
        },
        {
            name: 'deploy',
            steps: [
                {
                    id: 103,
                    kind: 'bridge',
                    stage: 'deploy',
                    name: 'docs',
                    status: 'created',
                    webUrl: 'https://gitlab.example.com/pixelswap/docs/-/pipelines/9',
                    duration: null,
                    allowFailure: false,
                    failureReason: null
                },
                {
                    id: 104,
                    kind: 'job',
                    stage: 'deploy',
                    name: 'staging',
                    status: 'skipped',
                    webUrl: 'https://gitlab.example.com/pixelswap/git-notify/-/jobs/104',
                    duration: null,
                    allowFailure: false,
                    failureReason: null
                }
            ]
        }
    ]
};

describe('Pipelines', () => {
    beforeEach(async () => {
        resetBrowserMocks();
        await resetStorage();
        await seedConfiguration({ accounts: [testAccount] });
        sendMessage.mockImplementation(async (message) => {
            if (message?.type === 'getPipelineSteps') {
                return [runningPipeline];
            }
            return undefined;
        });
    });

    afterEach(async () => {
        cleanup();
        await resetStorage();
        resetBrowserMocks();
    });

    it('shows stages and job links for a running pipeline', async () => {
        const user = userEvent.setup();
        render(
            <ThemeProvider>
                <Pipelines />
            </ThemeProvider>
        );

        expect(await screen.findByRole('link', { name: /Retry GitLab 429s in the poller/i })).toBeInTheDocument();
        expect(screen.getByText('test')).toBeInTheDocument();
        expect(screen.getByText('deploy')).toBeInTheDocument();
        expect(screen.getByText(/lint/)).toBeInTheDocument();
        expect(screen.getByText(/unit/)).toBeInTheDocument();
        expect(screen.getByText(/docs/)).toBeInTheDocument();
        expect(screen.getByText('Failed job')).toBeInTheDocument();
        expect(screen.getByTitle('unit · failed · script failure')).toBeInTheDocument();

        await user.click(screen.getByText(/unit/));
        expect(createTab).toHaveBeenCalledWith({
            url: 'https://gitlab.example.com/pixelswap/git-notify/-/jobs/102',
            active: true
        });

        await user.click(screen.getByText(/docs/));
        expect(createTab).toHaveBeenCalledWith({
            url: 'https://gitlab.example.com/pixelswap/docs/-/pipelines/9',
            active: true
        });
        expect(screen.queryByText('staging')).not.toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: '1 skipped' }));
        expect(screen.getByText('staging')).toBeInTheDocument();
    });

    it('shows a back button for a focused pipeline', async () => {
        const user = userEvent.setup();
        const onBack = vi.fn();
        render(
            <ThemeProvider>
                <Pipelines focus={runningPipeline} onBack={onBack} />
            </ThemeProvider>
        );

        expect(await screen.findByRole('button', { name: 'Back' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /open in tab/i })).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: /Retry GitLab 429s in the poller/i })).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Back' }));
        expect(onBack).toHaveBeenCalled();
    });

    it('opens the popup URL with view=pipelines', async () => {
        const user = userEvent.setup();
        render(
            <ThemeProvider>
                <Pipelines />
            </ThemeProvider>
        );

        expect(await screen.findByRole('button', { name: /open in tab/i })).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /open in tab/i }));

        expect(getURL).toHaveBeenCalledWith('popup/popup.html');
        expect(createTab).toHaveBeenCalledWith({
            url: 'chrome-extension://test-extension/popup/popup.html?view=pipelines',
            active: true
        });
    });

    it('shows the cached pipelines while a refresh is in flight', async () => {
        await writeGitlabQueryCache(GITLAB_QUERY_PIPELINE_STEPS, [runningPipeline], {
            accountUuids: [ACCOUNT_UUID]
        });
        sendMessage.mockImplementation(() => new Promise(() => undefined) as Promise<never>);

        render(
            <ThemeProvider>
                <Pipelines />
            </ThemeProvider>
        );

        expect(screen.getByRole('link', { name: /Retry GitLab 429s in the poller/i })).toBeInTheDocument();
        expect(screen.getByText('Updating pipelines')).toBeInTheDocument();
    });

    it('shows an empty copy when no merge request has a pipeline', async () => {
        sendMessage.mockImplementation(async (message) => {
            if (message?.type === 'getPipelineSteps') {
                return [];
            }
            return undefined;
        });

        render(
            <ThemeProvider>
                <Pipelines />
            </ThemeProvider>
        );

        expect(await screen.findByText('No pipeline on the tracked merge requests')).toBeInTheDocument();
    });

    it('replaces the cached list when the refresh returns', async () => {
        await writeGitlabQueryCache(GITLAB_QUERY_PIPELINE_STEPS, [runningPipeline], {
            accountUuids: [ACCOUNT_UUID]
        });
        let resolveRefresh: (value: PipelineProgressRow[]) => void = () => undefined;
        const pendingRefresh = new Promise<PipelineProgressRow[]>((resolve) => {
            resolveRefresh = resolve;
        });
        sendMessage.mockImplementation(() => pendingRefresh);

        render(
            <ThemeProvider>
                <Pipelines />
            </ThemeProvider>
        );

        expect(screen.getByRole('link', { name: /Retry GitLab 429s in the poller/i })).toBeInTheDocument();

        resolveRefresh([]);

        await waitFor(() => {
            expect(screen.getByText('No pipeline on the tracked merge requests')).toBeInTheDocument();
        });
    });
});
