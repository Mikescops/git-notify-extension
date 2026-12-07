import { initGitlabApi } from '../utils/initGitlabApi';
import { getAccountData, getConfiguration, getOrCreateAccountStorage } from '../../common/storage';
import { Account } from '../../common/types';

const resolveAccount = async (accountUuid: string | undefined, todoId?: number): Promise<Account | undefined> => {
    const settings = await getConfiguration(['accounts']);
    const accounts = settings.accounts ?? [];

    if (accountUuid) {
        const account = accounts.find((item) => item.uuid === accountUuid);
        if (account) {
            return account;
        }
    }

    if (!todoId) {
        return undefined;
    }

    for (const account of accounts) {
        const data = await getAccountData(account.uuid);
        if (!(data.todos instanceof Error) && data.todos.some((todo) => todo.id === todoId)) {
            return account;
        }
    }

    return undefined;
};

const markAccountTodosDone = async (account: Account, todoId?: number): Promise<void> => {
    const gitlabApi = initGitlabApi({ account });

    if (todoId) {
        await gitlabApi.TodoLists.done({ todoId });
    } else {
        await gitlabApi.TodoLists.done();
    }

    const currentTodos = (await getAccountData(account.uuid)).todos;
    if (currentTodos instanceof Error) {
        return;
    }

    const newTodos = todoId ? currentTodos.filter((todo) => todo.id !== todoId) : [];
    await getOrCreateAccountStorage(account.uuid).setItem('todos', newTodos);
};

export const setTodoAsDone = async (accountUuid: string | undefined, id: number | undefined): Promise<void> => {
    if (id) {
        const account = await resolveAccount(accountUuid, id);
        if (!account) {
            throw new Error('Could not find the GitLab account for this to-do.');
        }
        await markAccountTodosDone(account, id);
        return;
    }

    const settings = await getConfiguration(['accounts']);
    const accounts = settings.accounts ?? [];
    if (accounts.length === 0) {
        throw new Error('Could not find a GitLab account to update.');
    }

    for (const account of accounts) {
        await markAccountTodosDone(account);
    }
};
