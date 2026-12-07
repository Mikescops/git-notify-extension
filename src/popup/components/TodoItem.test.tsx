import { ThemeProvider, ActionList } from '@primer/react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resetBrowserMocks, sendMessage } from '../../test/browser';
import { ACCOUNT_UUID, testTodo } from '../../test/fixtures';
import { resetStorage } from '../../test/storage';
import { TodoWithAccount } from '../../common/types';
import { TodoItem } from './TodoItem';

const todo = testTodo as TodoWithAccount;

describe('TodoItem', () => {
    beforeEach(async () => {
        resetBrowserMocks();
        await resetStorage();
    });

    afterEach(async () => {
        cleanup();
        await resetStorage();
    });

    it('marks a to-do as done', async () => {
        const user = userEvent.setup();
        const { container } = render(
            <ThemeProvider>
                <ActionList role="list">
                    <TodoItem todo={todo} />
                </ActionList>
            </ThemeProvider>
        );

        expect(screen.getByText('Ada Lovelace assigned you')).toBeInTheDocument();
        expect(screen.getByText('!7')).toBeInTheDocument();
        expect(screen.getByText('Please review the login fix')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: /mark as done/i }));

        expect(sendMessage).toHaveBeenCalledWith({
            type: 'setTodoAsDone',
            todoId: todo.id,
            accountUuid: ACCOUNT_UUID
        });
        await waitFor(() => {
            expect(container.querySelector('.hidden')).toBeTruthy();
        });
    });

    it('does not show an empty merge request ref', () => {
        const notice = {
            ...todo,
            action_name: 'access_granted',
            body: 'You now have access to AI-native features',
            target_type: 'Namespace',
            target: {}
        } as unknown as TodoWithAccount;

        render(
            <ThemeProvider>
                <ActionList role="list">
                    <TodoItem todo={notice} />
                </ActionList>
            </ThemeProvider>
        );

        expect(screen.getByText('You now have access to AI-native features')).toBeInTheDocument();
        expect(screen.queryByText(/!undefined/)).not.toBeInTheDocument();
    });

    it('shows a compact error if marking as done fails', async () => {
        sendMessage.mockRejectedValueOnce(new Error('Could not find the GitLab account for this to-do.'));
        const user = userEvent.setup();
        render(
            <ThemeProvider>
                <ActionList role="list">
                    <TodoItem todo={todo} />
                </ActionList>
            </ThemeProvider>
        );

        await user.click(screen.getByRole('button', { name: /mark as done/i }));

        expect(
            await screen.findByText('Could not find the GitLab account for this to-do.')
        ).toBeInTheDocument();
        expect(screen.queryByText(/Détails|Show details/i)).not.toBeInTheDocument();
        expect(screen.queryByText(/^Error:/)).not.toBeInTheDocument();
    });
});
