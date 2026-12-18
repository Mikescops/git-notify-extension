import { ThemeProvider } from '@primer/react';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { testAccount } from '../../test/fixtures';
import { createTab, resetBrowserMocks } from '../../test/browser';
import { Footer } from './Footer';

const emptyMrData = {
    mrReceived: [],
    mrToReview: 0,
    mrGiven: [],
    mrReviewed: 0,
    myDrafts: [],
    issues: [],
    todos: [],
    lastUpdateDateUnix: Date.now(),
    errors: []
};

describe('Footer', () => {
    beforeEach(() => {
        resetBrowserMocks();
    });

    afterEach(() => {
        cleanup();
        resetBrowserMocks();
    });

    it('opens dashboard links on the only GitLab host', async () => {
        const user = userEvent.setup();
        render(
            <ThemeProvider>
                <Footer
                    currentTab="to_review"
                    mrData={emptyMrData}
                    appStatus="success"
                    fetchData={() => undefined}
                    accounts={[testAccount]}
                />
            </ThemeProvider>
        );

        await user.click(screen.getByLabelText('Open your projects'));
        expect(createTab).toHaveBeenCalledWith({
            url: 'https://gitlab.example.com/dashboard/projects',
            active: true
        });
    });

    it('offers a host menu when accounts use different GitLab hosts', async () => {
        const user = userEvent.setup();
        render(
            <ThemeProvider>
                <Footer
                    currentTab="to_review"
                    mrData={emptyMrData}
                    appStatus="success"
                    fetchData={() => undefined}
                    accounts={[
                        testAccount,
                        {
                            ...testAccount,
                            uuid: 'other-account',
                            address: 'https://gitlab.company.com'
                        }
                    ]}
                />
            </ThemeProvider>
        );

        await user.click(screen.getByRole('button', { name: 'Open your projects' }));
        await user.click(await screen.findByRole('menuitem', { name: 'gitlab.company.com' }));

        expect(createTab).toHaveBeenCalledWith({
            url: 'https://gitlab.company.com/dashboard/projects',
            active: true
        });
    });
});
