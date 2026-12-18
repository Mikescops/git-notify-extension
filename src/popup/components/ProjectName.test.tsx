import { ThemeProvider } from '@primer/react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACCOUNT_UUID, testAccount } from '../../test/fixtures';
import { resetStorage, seedConfiguration } from '../../test/storage';
import { ProjectName } from './ProjectName';

describe('ProjectName', () => {
    beforeEach(async () => {
        await resetStorage();
    });

    afterEach(async () => {
        cleanup();
        await resetStorage();
    });

    it('strips the owning account path prefix', async () => {
        await seedConfiguration({
            accounts: [
                { ...testAccount, projectDirectoryPrefix: 'teams/code/projects/' },
                {
                    ...testAccount,
                    uuid: 'other-account',
                    address: 'https://gitlab.company.com',
                    projectDirectoryPrefix: 'group/'
                }
            ]
        });

        render(
            <ThemeProvider>
                <ProjectName
                    textToCopy="fix/timeout"
                    projectName="teams/code/projects/git-notify!7"
                    label="branch name"
                    accountUuid={ACCOUNT_UUID}
                />
            </ThemeProvider>
        );

        await waitFor(() => {
            expect(screen.getByText(/git-notify!7/)).toBeInTheDocument();
            expect(screen.queryByText(/teams\/code\/projects/)).not.toBeInTheDocument();
        });
    });

    it('does not apply another account prefix', async () => {
        await seedConfiguration({
            accounts: [
                { ...testAccount, projectDirectoryPrefix: 'teams/code/projects/' },
                {
                    ...testAccount,
                    uuid: 'other-account',
                    address: 'https://gitlab.company.com',
                    projectDirectoryPrefix: 'group/'
                }
            ]
        });

        render(
            <ThemeProvider>
                <ProjectName
                    textToCopy="group/web#9"
                    projectName="group/web#9"
                    label="issue reference"
                    accountUuid="other-account"
                />
            </ThemeProvider>
        );

        await waitFor(() => {
            expect(screen.getByText(/web#9/)).toBeInTheDocument();
            expect(screen.queryByText(/group\//)).not.toBeInTheDocument();
        });
    });
});
