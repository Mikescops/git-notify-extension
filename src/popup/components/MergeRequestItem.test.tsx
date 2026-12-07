import { ThemeProvider, ActionList } from '@primer/react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { testAccount, testMergeRequest } from '../../test/fixtures';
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
    });
});
