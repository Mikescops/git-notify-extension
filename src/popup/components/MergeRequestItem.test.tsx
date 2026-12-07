import { ThemeProvider, ActionList } from '@primer/react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { testAccount, testMergeRequest, testUser } from '../../test/fixtures';
import { resetStorage, seedConfiguration } from '../../test/storage';
import { MergeRequestItem } from './MergeRequestItem';

describe('MergeRequestItem', () => {
    beforeEach(async () => {
        await resetStorage();
        await seedConfiguration({ accounts: [testAccount] });
    });

    afterEach(async () => {
        cleanup();
        await resetStorage();
    });

    it('shows the merge request title and pipeline status', async () => {
        render(
            <ThemeProvider>
                <ActionList role="list">
                    <MergeRequestItem mr={testMergeRequest} />
                </ActionList>
            </ThemeProvider>
        );

        expect(await screen.findByText('Fix the pipeline timeout')).toBeInTheDocument();
        expect(screen.getByTitle('Pipeline succeeded')).toBeInTheDocument();
        expect(document.querySelector('.mrApproved')).toBeNull();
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
                <ActionList role="list">
                    <MergeRequestItem mr={mr} />
                </ActionList>
            </ThemeProvider>
        );

        expect(await screen.findByText('Fix the pipeline timeout')).toBeInTheDocument();
        expect(container.querySelector('.mrApproved')).toBeTruthy();
    });

    it('renders markdown lists in the description dropdown', async () => {
        const mr = {
            ...testMergeRequest,
            description: '- first item\n- second item\n\n> quoted note'
        };

        render(
            <ThemeProvider>
                <ActionList role="list">
                    <MergeRequestItem mr={mr} />
                </ActionList>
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
