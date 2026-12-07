import { ThemeProvider, ActionList } from '@primer/react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { testAccount, testIssue } from '../../test/fixtures';
import { resetStorage, seedConfiguration } from '../../test/storage';
import { IssueItem } from './IssueItem';

describe('IssueItem', () => {
    beforeEach(async () => {
        await resetStorage();
        await seedConfiguration({ accounts: [testAccount] });
    });

    afterEach(async () => {
        cleanup();
        await resetStorage();
    });

    it('shows the issue title', async () => {
        render(
            <ThemeProvider>
                <ActionList role="list">
                    <IssueItem issue={testIssue} />
                </ActionList>
            </ThemeProvider>
        );

        expect(await screen.findByText('Broken login form')).toBeInTheDocument();
    });
});
