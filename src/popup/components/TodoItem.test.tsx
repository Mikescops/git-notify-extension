import { ThemeProvider, ActionList } from '@primer/react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resetBrowserMocks, sendMessage } from '../../test/browser';
import { testTodo } from '../../test/fixtures';
import { resetStorage } from '../../test/storage';
import { TodoItem } from './TodoItem';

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
                    <TodoItem todo={testTodo} />
                </ActionList>
            </ThemeProvider>
        );

        expect(screen.getByText(/Ada Lovelace assigned you to !7/)).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: /mark as done/i }));

        expect(sendMessage).toHaveBeenCalledWith({
            type: 'setTodoAsDone',
            todoId: testTodo.id,
            accountUuid: '1'
        });
        await waitFor(() => {
            expect(container.querySelector('.hidden')).toBeTruthy();
        });
    });
});
