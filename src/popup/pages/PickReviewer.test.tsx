import { ThemeProvider } from '@primer/react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACCOUNT_UUID, testAccount } from '../../test/fixtures';
import { defaultSendMessage, resetBrowserMocks, sendMessage } from '../../test/browser';
import { resetStorage, seedConfiguration } from '../../test/storage';
import { PickReviewer } from './PickReviewer';

const OTHER_UUID = 'other-account-uuid';

describe('PickReviewer', () => {
    beforeEach(async () => {
        resetBrowserMocks();
        await resetStorage();
        await seedConfiguration({ accounts: [testAccount] });
        sendMessage.mockImplementation(async (message) => {
            if (message?.type === 'getProjectsList') {
                return [
                    {
                        id: 10,
                        name: 'Frontend',
                        accountUuid: ACCOUNT_UUID,
                        accountHost: 'gitlab.example.com'
                    },
                    {
                        id: 10,
                        name: 'Backend',
                        accountUuid: OTHER_UUID,
                        accountHost: 'gitlab.company.com'
                    }
                ];
            }
            return defaultSendMessage(message);
        });
    });

    afterEach(async () => {
        cleanup();
        await resetStorage();
        resetBrowserMocks();
    });

    it('labels groups with host and keys them by account', async () => {
        render(
            <ThemeProvider>
                <PickReviewer />
            </ThemeProvider>
        );

        const frontend = await screen.findByRole('option', {
            name: /frontend \(gitlab\.example\.com\)/i,
            hidden: true
        });
        const backend = screen.getByRole('option', {
            name: /backend \(gitlab\.company\.com\)/i,
            hidden: true
        });

        expect(frontend).toHaveAttribute('data-id', `${ACCOUNT_UUID}:10`);
        expect(backend).toHaveAttribute('data-id', `${OTHER_UUID}:10`);
        expect(sendMessage).toHaveBeenCalledWith({ type: 'getProjectsList' });
    });
});
