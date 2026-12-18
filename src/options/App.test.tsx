import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getConfiguration } from '../common/storage';
import { resetBrowserMocks, sendMessage } from '../test/browser';
import { testAccount } from '../test/fixtures';
import { resetStorage, seedConfiguration } from '../test/storage';

const popupTabsSection = async () => {
    const heading = await screen.findByRole('heading', { name: 'Popup tabs' });
    const section = heading.closest('section');
    if (!section) {
        throw new Error('Popup tabs section not found');
    }
    return section;
};

describe('Options App', () => {
    beforeEach(async () => {
        resetBrowserMocks();
        await resetStorage();
        vi.resetModules();
    });

    afterEach(async () => {
        cleanup();
        await resetStorage();
    });

    it('includes Projects as a default tab option', async () => {
        await seedConfiguration({
            defaultTab: 'projects',
            accounts: []
        });
        const { App } = await import('./App');
        render(<App />);

        const select = await screen.findByRole('combobox', { name: /default tab on opening/i });
        await waitFor(() => {
            expect(select).toHaveValue('projects');
        });
        expect(screen.getByRole('option', { name: 'Projects' })).toBeInTheDocument();
        expect(screen.getByRole('option', { name: 'Pipelines' })).toBeInTheDocument();
        expect(screen.getByRole('option', { name: 'Pick' })).toBeInTheDocument();
    });

    it('renders the stored refresh rate and default tab', async () => {
        await seedConfiguration({
            refreshRate: 45,
            defaultTab: 'issues',
            accounts: []
        });
        const { App } = await import('./App');
        render(<App />);

        expect(await screen.findByDisplayValue('45')).toBeInTheDocument();
        expect(screen.getByRole('combobox', { name: /default tab on opening/i })).toHaveValue('issues');
    });

    it('writes the refresh rate and notifies the backend', async () => {
        await seedConfiguration({
            refreshRate: 60,
            accounts: []
        });
        const { App } = await import('./App');
        render(<App />);

        const input = (await screen.findByDisplayValue('60')) as HTMLInputElement;
        const setNativeValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
        setNativeValue?.call(input, '30');
        input.dispatchEvent(new Event('input', { bubbles: true }));

        await waitFor(() => {
            expect(sendMessage).toHaveBeenCalledWith({ type: 'updateRefreshRate', interval: 30 });
        });
    });

    it('renders the sum badge option unchecked by default', async () => {
        await seedConfiguration({ accounts: [] });
        const { App } = await import('./App');
        render(<App />);

        expect(await screen.findByRole('checkbox', { name: 'Sum into one number' })).not.toBeChecked();
    });

    it('shows username and host instead of the account uuid', async () => {
        await seedConfiguration({
            accounts: [{ ...testAccount, username: 'ada' }]
        });
        const { App } = await import('./App');
        render(<App />);

        expect(await screen.findByText('@ada · gitlab.example.com')).toBeInTheDocument();
        expect(screen.queryByText(/Uuid:/)).not.toBeInTheDocument();
        expect(screen.queryByText(testAccount.uuid)).not.toBeInTheDocument();
    });

    it('adds an account', async () => {
        await seedConfiguration({ accounts: [] });
        const { App } = await import('./App');
        const user = userEvent.setup();
        render(<App />);

        expect(await screen.findByDisplayValue('60')).toBeInTheDocument();
        expect(screen.queryByText('New account')).not.toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Add account' }));

        expect(await screen.findByText('New account')).toBeInTheDocument();
        expect(screen.queryByText(/Uuid:/)).not.toBeInTheDocument();
        expect(screen.getByRole('checkbox', { name: 'Hide items from archived projects' })).toBeChecked();
    });

    it('hides a tab and persists hiddenTabs', async () => {
        await seedConfiguration({ accounts: [] });
        const { App } = await import('./App');
        const user = userEvent.setup();
        render(<App />);

        expect(await screen.findByDisplayValue('60')).toBeInTheDocument();
        const popupTabs = await popupTabsSection();
        await user.click(within(popupTabs).getByRole('checkbox', { name: 'Pick' }));

        await waitFor(async () => {
            const settings = await getConfiguration(['hiddenTabs', 'defaultTab']);
            expect(settings.hiddenTabs).toEqual(['pick']);
            expect(settings.defaultTab).toBe('to_review');
        });
        expect(screen.queryByRole('option', { name: 'Pick' })).not.toBeInTheDocument();
    });

    it('switches the default tab when the current default is hidden', async () => {
        await seedConfiguration({
            accounts: [],
            defaultTab: 'issues'
        });
        const { App } = await import('./App');
        const user = userEvent.setup();
        render(<App />);

        expect(await screen.findByDisplayValue('60')).toBeInTheDocument();
        const popupTabs = await popupTabsSection();
        await user.click(within(popupTabs).getByRole('checkbox', { name: 'Issues' }));

        await waitFor(async () => {
            const settings = await getConfiguration(['hiddenTabs', 'defaultTab']);
            expect(settings.hiddenTabs).toEqual(['issues']);
            expect(settings.defaultTab).toBe('to_review');
        });
        expect(screen.getByRole('combobox', { name: /default tab on opening/i })).toHaveValue('to_review');
        expect(screen.queryByRole('option', { name: 'Issues' })).not.toBeInTheDocument();
    });

    it('keeps the last visible tab checked', async () => {
        await seedConfiguration({
            accounts: [],
            hiddenTabs: ['under_review', 'drafts', 'pipelines', 'issues', 'todo_list', 'projects', 'pick']
        });
        const { App } = await import('./App');
        render(<App />);

        expect(await screen.findByDisplayValue('60')).toBeInTheDocument();
        const popupTabs = await popupTabsSection();
        const lastTab = within(popupTabs).getByRole('checkbox', { name: 'To Review' });
        expect(lastTab).toBeChecked();
        expect(lastTab).toBeDisabled();
        expect(within(popupTabs).getByRole('checkbox', { name: 'Pick' })).toBeEnabled();
    });

    it('keeps a stored archived filter off and persists when toggled', async () => {
        await seedConfiguration({ accounts: [testAccount] });
        const { App } = await import('./App');
        const user = userEvent.setup();
        render(<App />);

        const checkbox = await screen.findByRole('checkbox', {
            name: 'Hide items from archived projects'
        });
        expect(checkbox).not.toBeChecked();

        await user.click(checkbox);

        await waitFor(async () => {
            const settings = await getConfiguration(['accounts']);
            expect(settings.accounts[0].hideArchivedProjectMergeRequests).toBe(true);
        });
        expect(checkbox).toBeChecked();
    });

    it('shows a nickname in the account identity', async () => {
        await seedConfiguration({
            accounts: [{ ...testAccount, username: 'ada', nickname: 'Work' }]
        });
        const { App } = await import('./App');
        render(<App />);

        expect(await screen.findByText('Work · gitlab.example.com')).toBeInTheDocument();
        expect(screen.queryByText('@ada · gitlab.example.com')).not.toBeInTheDocument();
    });

    it('saves a nickname from the account card', async () => {
        await seedConfiguration({ accounts: [testAccount] });
        const { App } = await import('./App');
        render(<App />);

        const nickname = await screen.findByRole('textbox', { name: 'gitlab-nickname' });
        fireEvent.change(nickname, { target: { value: 'Work' } });
        expect(await screen.findByText('Work · gitlab.example.com')).toBeInTheDocument();

        fireEvent.blur(nickname);

        await waitFor(async () => {
            const settings = await getConfiguration(['accounts']);
            expect(settings.accounts[0].nickname).toBe('Work');
        });
    });

    it('persists the token before testing the connection', async () => {
        await seedConfiguration({ accounts: [testAccount] });
        const { App } = await import('./App');
        const user = userEvent.setup();
        render(<App />);

        const token = await screen.findByLabelText('gitlab-token');
        fireEvent.change(token, { target: { value: 'glpat-new' } });
        expect((await getConfiguration(['accounts'])).accounts[0].token).toBe(testAccount.token);

        await user.click(screen.getByRole('button', { name: 'Test connection' }));

        await waitFor(async () => {
            expect((await getConfiguration(['accounts'])).accounts[0].token).toBe('glpat-new');
        });
        expect(sendMessage).toHaveBeenCalledWith({ type: 'testAccount', accountUuid: testAccount.uuid });
    });

    it('shows the logged-in user after a successful connection test', async () => {
        await seedConfiguration({ accounts: [testAccount] });
        const { App } = await import('./App');
        const user = userEvent.setup();
        render(<App />);

        await user.click(await screen.findByRole('button', { name: 'Test connection' }));

        expect(await screen.findByText('Connected as @ada')).toBeInTheDocument();
        expect(await screen.findByText('@ada · gitlab.example.com')).toBeInTheDocument();
        expect(sendMessage).toHaveBeenCalledWith({ type: 'testAccount', accountUuid: testAccount.uuid });
    });

    it('saves the token on blur rather than every keystroke', async () => {
        await seedConfiguration({ accounts: [testAccount] });
        const { App } = await import('./App');
        render(<App />);

        const token = await screen.findByLabelText('gitlab-token');
        fireEvent.change(token, { target: { value: 'glpat-new' } });

        expect((await getConfiguration(['accounts'])).accounts[0].token).toBe(testAccount.token);

        fireEvent.blur(token);

        await waitFor(async () => {
            expect((await getConfiguration(['accounts'])).accounts[0].token).toBe('glpat-new');
        });
    });

    it('asks for confirmation before removing an account', async () => {
        await seedConfiguration({ accounts: [{ ...testAccount, username: 'ada' }] });
        const { App } = await import('./App');
        const user = userEvent.setup();
        render(<App />);

        expect(await screen.findByText('@ada · gitlab.example.com')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Remove this account' }));
        expect(await screen.findByRole('alertdialog', { name: 'Remove this account?' })).toBeInTheDocument();
        expect(
            screen.getByText(
                'Stored merge requests, issues, and to-dos for @ada · gitlab.example.com will be cleared.'
            )
        ).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Cancel' }));
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
        expect(screen.getByText('@ada · gitlab.example.com')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Remove this account' }));
        await user.click(await screen.findByRole('button', { name: 'Remove' }));

        await waitFor(async () => {
            const settings = await getConfiguration(['accounts']);
            expect(settings.accounts).toHaveLength(0);
        });
        expect(screen.queryByText('@ada · gitlab.example.com')).not.toBeInTheDocument();
    });
});
