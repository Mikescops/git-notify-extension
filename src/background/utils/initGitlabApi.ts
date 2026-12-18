import { Gitlab } from '@gitbeaker/rest';
import { GitLabAddressNotSet, GitLabTokenNotSet } from '../../common/errors';
import { normalizeGitlabAddress } from '../../common/gitlabHost';
import { Account, GitlabAPI } from '../../common/types';

interface InitGitlabApiParams {
    account: Account;
}

export const initGitlabApi = (params: InitGitlabApiParams): GitlabAPI => {
    const { account } = params;

    if (!account.token || account.token === '') {
        throw new GitLabTokenNotSet();
    }

    if (!account.address || account.address === '') {
        throw new GitLabAddressNotSet();
    }

    return new Gitlab({
        host: normalizeGitlabAddress(account.address),
        token: account.token,
        queryTimeout: 10000
    });
};
