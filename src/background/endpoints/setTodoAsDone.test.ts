import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ACCOUNT_UUID, testAccount, testTodo } from '../../test/fixtures';
import { resetStorage, seedAccountData, seedConfiguration } from '../../test/storage';
import { getAccountData } from '../../common/storage';
import { setTodoAsDone } from './setTodoAsDone';

const gitlabMocks = vi.hoisted(() => ({
    done: vi.fn()
}));

vi.mock('../utils/initGitlabApi', () => ({
    initGitlabApi: ({ account }: { account: { uuid: string } }) => ({
        TodoLists: {
            done: (...args: unknown[]) => {
                gitlabMocks.done(account.uuid, ...args);
                return Promise.resolve();
            }
        }
    })
}));

const OTHER_UUID = 'other-account-uuid';

describe('setTodoAsDone', () => {
    beforeEach(async () => {
        gitlabMocks.done.mockReset();
        await resetStorage();
        await seedConfiguration({
            accounts: [testAccount, { ...testAccount, uuid: OTHER_UUID, address: 'https://gitlab.company.com' }]
        });
        await seedAccountData(ACCOUNT_UUID, { todos: [testTodo] });
        await seedAccountData(OTHER_UUID, { todos: [{ ...testTodo, id: 404 }] });
    });

    it('marks one to-do on the owning account', async () => {
        await setTodoAsDone(ACCOUNT_UUID, testTodo.id);

        expect(gitlabMocks.done).toHaveBeenCalledWith(ACCOUNT_UUID, { todoId: testTodo.id });
        expect((await getAccountData(ACCOUNT_UUID)).todos).toEqual([]);
        expect((await getAccountData(OTHER_UUID)).todos).toHaveLength(1);
    });

    it('marks every account when clearing the list', async () => {
        await setTodoAsDone(undefined, undefined);

        expect(gitlabMocks.done).toHaveBeenCalledWith(ACCOUNT_UUID);
        expect(gitlabMocks.done).toHaveBeenCalledWith(OTHER_UUID);
        expect((await getAccountData(ACCOUNT_UUID)).todos).toEqual([]);
        expect((await getAccountData(OTHER_UUID)).todos).toEqual([]);
    });
});
