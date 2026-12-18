import { hostFromAddress, originFromAddress } from '../../common/gitlabHost';
import { getConfiguration } from '../../common/storage';
import { PickReviewerGroup } from '../../common/types';
import { initGitlabApi } from '../utils/initGitlabApi';

export const getProjectsList = async (): Promise<PickReviewerGroup[]> => {
    const settings = await getConfiguration(['accounts']);
    const accounts = settings.accounts ?? [];

    const groupsByAccount = await Promise.all(
        accounts.map(async (account): Promise<PickReviewerGroup[]> => {
            try {
                const gitlabApi = initGitlabApi({ account });
                const groups = await gitlabApi.Groups.all({
                    minAccessLevel: 30,
                    topLevelOnly: true,
                    perPage: 100,
                    maxPages: 5,
                    pagination: 'offset'
                });
                const accountHost = hostFromAddress(account.address);
                const accountOrigin = originFromAddress(account.address);
                return groups.map((group) => ({
                    id: group.id,
                    name: group.name,
                    accountUuid: account.uuid,
                    accountHost,
                    accountOrigin
                }));
            } catch (error) {
                console.error('Failed to fetch groups for pick reviewer:', error);
                return [];
            }
        })
    );

    return groupsByAccount.flat();
};
