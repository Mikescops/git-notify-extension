import * as browser from 'webextension-polyfill';
import { useState } from 'react';
import {
    InfoIcon,
    KeyIcon,
    ServerIcon,
    FileDirectoryIcon,
    PackageDependenciesIcon,
    TrashIcon
} from '@primer/octicons-react';
import { Button, Checkbox, Flash, FormControl, Link, Text, TextInput, Tooltip } from '@primer/react';
import { TooltipTrigger } from '../../common/components/TooltipTrigger';
import { accountDisplayLabel } from '../../common/gitlabHost';
import { Account } from '../../common/types';
import { updateAccountConfiguration } from '../../common/storage';

interface Props {
    accountIndex: number;
    account: Account;
    removeAccount: () => void;
}

export const AccountConfiguration = (props: Props) => {
    const [testSuccess, setTestSuccess] = useState<boolean | null>(null);

    const [account, setAccount] = useState<Account>(props.account);

    const setAccountConfiguration = async (data: Partial<Account>) => {
        await updateAccountConfiguration(props.accountIndex, data);
        setAccount({ ...account, ...data });
    };

    const testConnection = (accountUuid: string) => {
        browser.runtime
            .sendMessage({ type: 'testAccount', accountUuid })
            .then((success) => setTestSuccess(Boolean(success)));
    };

    return (
        <div className="accountCard">
            <Text as="div" className="accountIdentity accountCardWide">
                {accountDisplayLabel(account)}
            </Text>
            <FormControl>
                <FormControl.Label>
                    Personal GitLab Token{' '}
                    <Link href="https://docs.gitlab.com/ee/user/profile/personal_access_tokens.html" target="_blank">
                        <Tooltip
                            type="label"
                            text={
                                'Click to open GitLab documentation. The extension requires \'api\' right ' +
                                '(or just \'read_api\' but all write operations will fail).'
                            }
                        >
                            <TooltipTrigger>
                                <InfoIcon size={15} className="infoIcon" />
                            </TooltipTrigger>
                        </Tooltip>
                    </Link>
                </FormControl.Label>
                <TextInput
                    type="password"
                    leadingVisual={KeyIcon}
                    block
                    name="gitlab-token"
                    value={account.token}
                    placeholder="<your_token_here>"
                    onChange={(e) => setAccountConfiguration({ token: e.target.value })}
                    aria-label="gitlab-token"
                    className="fullWidthInput"
                />
            </FormControl>
            <FormControl>
                <FormControl.Label>
                    GitLab Host Address{' '}
                    <Tooltip type="label" text="Example: https://gitlab.com">
                        <TooltipTrigger>
                            <InfoIcon size={15} className="infoIcon" />
                        </TooltipTrigger>
                    </Tooltip>
                </FormControl.Label>
                <TextInput
                    leadingVisual={ServerIcon}
                    block
                    name="gitlab-address"
                    value={account.address}
                    placeholder="<host_address_here>"
                    onChange={(e) => setAccountConfiguration({ address: e.target.value })}
                    aria-label="gitlab-address"
                    className="fullWidthInput"
                />
            </FormControl>
            <FormControl>
                <FormControl.Label>Using GitLab Community Edition</FormControl.Label>
                <Checkbox
                    type="checkbox"
                    name="gitlabCE"
                    value="GitLab CE Mode"
                    onChange={(e) => setAccountConfiguration({ gitlabCE: e.target.checked })}
                    checked={account.gitlabCE}
                />
                <FormControl.Caption>(approvals are a premium feature)</FormControl.Caption>
            </FormControl>
            <FormControl>
                <FormControl.Label>View draft MRs in &quot;To Review&quot; tab</FormControl.Label>
                <Checkbox
                    type="checkbox"
                    name="draftInToReviewTab"
                    value="View draft in To Review tab"
                    onChange={(e) => setAccountConfiguration({ draftInToReviewTab: e.target.checked })}
                    checked={account.draftInToReviewTab}
                />
                <FormControl.Caption>
                    (merge requests marked as &quot;Draft:&quot; will be ignored if unchecked)
                </FormControl.Caption>
            </FormControl>
            <FormControl>
                <FormControl.Label>Hide merge requests from archived projects</FormControl.Label>
                <Checkbox
                    type="checkbox"
                    name="hideArchivedProjectMergeRequests"
                    value="Hide merge requests from archived projects"
                    onChange={(e) =>
                        setAccountConfiguration({ hideArchivedProjectMergeRequests: e.target.checked })
                    }
                    checked={account.hideArchivedProjectMergeRequests}
                />
                <FormControl.Caption>
                    (merge requests in archived projects are ignored when checked)
                </FormControl.Caption>
            </FormControl>
            <div className="accountCardWide">
                <FormControl>
                    <FormControl.Label>
                        Projects directory prefix{' '}
                        <Tooltip
                            type="label"
                            text={
                                'Sometimes your project are in a sub-directory like \'teams/code/projects/\' ' +
                                'which makes the project name difficult to read. Set a prefix here that will ' +
                                'be substitute each time.'
                            }
                        >
                            <TooltipTrigger>
                                <InfoIcon size={15} className="infoIcon" />
                            </TooltipTrigger>
                        </Tooltip>
                    </FormControl.Label>
                    <TextInput
                        leadingVisual={FileDirectoryIcon}
                        block
                        name="project-directory-prefix"
                        value={account.projectDirectoryPrefix}
                        placeholder="teams/code/projects/"
                        onChange={(e) => setAccountConfiguration({ projectDirectoryPrefix: e.target.value })}
                        aria-label="project-directory-prefix"
                        className="fullWidthInput"
                    />
                </FormControl>
            </div>

            <div className="accountActions accountCardWide">
                <Button
                    onClick={() => testConnection(account.uuid)}
                    variant="default"
                    leadingVisual={PackageDependenciesIcon}
                >
                    Test connection
                </Button>
                <Button onClick={props.removeAccount} variant="danger" leadingVisual={TrashIcon}>
                    Remove this account
                </Button>
            </div>
            {testSuccess !== null && (
                <div className="accountCardWide">
                    <Flash variant={testSuccess === true ? 'success' : 'danger'}>
                        {testSuccess === true ? 'Connection successful' : 'Could not connect'}
                    </Flash>
                </div>
            )}
        </div>
    );
};
