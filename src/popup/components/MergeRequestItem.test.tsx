import { ThemeProvider } from '@primer/react/next';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { testAccount, testMergeRequest, testUser } from '../../test/fixtures';
import { createTab, resetBrowserMocks } from '../../test/browser';
import { resetStorage, seedConfiguration } from '../../test/storage';
import { MergeRequestItem } from './MergeRequestItem';

describe('MergeRequestItem', () => {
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

    it('prefixes relative avatar URLs with the account origin', async () => {
        const mr = {
            ...testMergeRequest,
            author: { ...testUser, avatar_url: '/uploads/-/system/user/avatar/1/ada.png' }
        };

        render(
            <ThemeProvider>
                <ul role="list">
                    <MergeRequestItem mr={mr} />
                </ul>
            </ThemeProvider>
        );

        await screen.findByText('Fix the pipeline timeout');
        expect(document.querySelector('img.avatar-small')?.getAttribute('src')).toBe(
            'https://gitlab.example.com/uploads/-/system/user/avatar/1/ada.png'
        );
    });

    it('shows the merge request title and pipeline status', async () => {
        render(
            <ThemeProvider>
                <ul role="list">
                    <MergeRequestItem mr={testMergeRequest} />
                </ul>
            </ThemeProvider>
        );

        expect(await screen.findByText('Fix the pipeline timeout')).toBeInTheDocument();
        expect(screen.getByTitle('Pipeline succeeded')).toBeInTheDocument();
        expect(document.querySelector('.mrApproved')).toBeNull();
    });

    it('opens the in-app pipeline view from the status badge', async () => {
        const onOpenPipeline = vi.fn();
        render(
            <ThemeProvider>
                <ul role="list">
                    <MergeRequestItem mr={testMergeRequest} onOpenPipeline={onOpenPipeline} />
                </ul>
            </ThemeProvider>
        );

        fireEvent.click(await screen.findByTitle('Pipeline succeeded'));

        expect(onOpenPipeline).toHaveBeenCalledWith(
            expect.objectContaining({
                pipeline: expect.objectContaining({ id: 55, projectId: 1 }),
                mergeRequest: expect.objectContaining({ title: 'Fix the pipeline timeout' })
            })
        );
        expect(createTab).not.toHaveBeenCalled();
    });

    it('grays out merge requests the current user already approved', async () => {
        const mr = {
            ...testMergeRequest,
            approvals: {
                user_has_approved: true,
                approved: true,
                approved_by: [{ user: testUser }]
            }
        };

        const { container } = render(
            <ThemeProvider>
                <ul role="list">
                    <MergeRequestItem mr={mr} />
                </ul>
            </ThemeProvider>
        );

        expect(await screen.findByText('Fix the pipeline timeout')).toBeInTheDocument();
        expect(container.querySelector('.mrApproved')).toBeTruthy();
        expect(container.querySelector('.statusMark--approved')).toBeTruthy();
    });

    it('marks reviewers who commented or requested changes', async () => {
        const reviewer = {
            ...testUser,
            id: 2,
            name: 'Grace Hopper',
            username: 'grace',
            avatar_url: 'https://example.com/grace.png'
        };
        const mr = {
            ...testMergeRequest,
            assignees: [],
            reviewers: [testUser, reviewer],
            reviewerStates: [
                { user: testUser, state: 'reviewed' as const, created_at: new Date().toISOString() },
                { user: reviewer, state: 'requested_changes' as const, created_at: new Date().toISOString() }
            ]
        };

        const { container } = render(
            <ThemeProvider>
                <ul role="list">
                    <MergeRequestItem mr={mr} />
                </ul>
            </ThemeProvider>
        );

        expect(await screen.findByText('Fix the pipeline timeout')).toBeInTheDocument();
        expect(container.querySelector('.statusMark--commented')).toBeTruthy();
        expect(container.querySelector('.statusMark--changes-requested')).toBeTruthy();
        expect(container.querySelector('.statusMark--approved')).toBeNull();
        expect(container.querySelector('[aria-label="commented"]')).toBeTruthy();
        expect(container.querySelector('[aria-label="requested changes"]')).toBeTruthy();
    });

    it('keeps the approval mark when GitLab reports an approved reviewer as reviewed', async () => {
        const mr = {
            ...testMergeRequest,
            approvals: {
                user_has_approved: true,
                approved: true,
                approved_by: [{ user: testUser }]
            },
            reviewerStates: [{ user: testUser, state: 'reviewed' as const, created_at: new Date().toISOString() }]
        };

        const { container } = render(
            <ThemeProvider>
                <ul role="list">
                    <MergeRequestItem mr={mr} />
                </ul>
            </ThemeProvider>
        );

        expect(await screen.findByText('Fix the pipeline timeout')).toBeInTheDocument();
        expect(container.querySelector('.statusMark--approved')).toBeTruthy();
        expect(container.querySelector('.statusMark--commented')).toBeNull();
    });

    it('renders markdown lists in the description dropdown', async () => {
        const mr = {
            ...testMergeRequest,
            description: '- first item\n- second item\n\n> quoted note'
        };

        render(
            <ThemeProvider>
                <ul role="list">
                    <MergeRequestItem mr={mr} />
                </ul>
            </ThemeProvider>
        );

        fireEvent.click(await screen.findByRole('button', { name: 'Toggle description' }));

        expect(screen.getByText('first item')).toBeInTheDocument();
        expect(screen.getByText('second item')).toBeInTheDocument();
        expect(screen.getByText('quoted note')).toBeInTheDocument();
        expect(document.querySelectorAll('.markdownContent li')).toHaveLength(2);
        expect(document.querySelector('.markdownContent blockquote')).toBeTruthy();
    });
});
