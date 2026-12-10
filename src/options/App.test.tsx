import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetBrowserMocks, sendMessage } from '../test/browser';
import { resetStorage, seedConfiguration } from '../test/storage';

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

    it('adds an account', async () => {
        await seedConfiguration({ accounts: [] });
        const { App } = await import('./App');
        const user = userEvent.setup();
        render(<App />);

        expect(await screen.findByDisplayValue('60')).toBeInTheDocument();
        expect(screen.queryByText(/Uuid:/)).not.toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Add account' }));

        expect(await screen.findByText(/Uuid:/)).toBeInTheDocument();
    });
});
