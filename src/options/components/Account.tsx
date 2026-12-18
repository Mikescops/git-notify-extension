import { useState } from 'react';
import {
    InfoIcon,
    KeyIcon,
    ServerIcon,
    FileDirectoryIcon,
    PackageDependenciesIcon,
    TagIcon,
    TrashIcon
} from '@primer/octicons-react';
import {
    Button,
    Checkbox,
    ConfirmationDialog,
    Flash,
    FormControl,
    Link,
    Text,
    TextInput,
    Tooltip
} from '@primer/react';
import { TooltipTrigger } from '../../common/components/TooltipTrigger';
import { accountDisplayLabel } from '../../common/gitlabHost';
import { ensureGitlabHostPermission } from '../../common/hostPermission';
import { sendBackgroundMessage } from '../../common/messages';
import { Account } from '../../common/types';
import { updateAccountConfiguration } from '../../common/storage';

interface Props {
    accountIndex: number;
    account: Account;
    removeAccount: () => void;
}

interface TestAccountResult {
    ok: boolean;
    username?: string;
}

const TOKEN_SCOPE_TOOLTIP =
    'Click to open GitLab documentation. Use the \'api\' scope to mark to-dos as done. ' +
    '\'read_api\' is enough to list merge requests, issues, and to-dos; Test connection can succeed ' +
    'with read_api, but Done will fail.';

export const AccountConfiguration = (props: Props) => {
    const [testSuccess, setTestSuccess] = useState<boolean | null>(null);
    const [connectedUsername, setConnectedUsername] = useState<string | undefined>();
    const [confirmRemove, setConfirmRemove] = useState(false);

    const [account, setAccount] = useState<Account>(props.account);

    const persistAccount = async (data: Partial<Account>) => {
        await updateAccountConfiguration(props.accountIndex, data);
        setAccount((current) => ({ ...current, ...data }));
    };

    const setAccountDraft = (data: Partial<Account>) => {
        setAccount((current) => ({ ...current, ...data }));
    };

    const persistTextField = (key: 'token' | 'address' | 'nickname' | 'projectDirectoryPrefix') => {
        return async (event: React.FocusEvent<HTMLInputElement>) => {
            const value = event.target.value;
            await persistAccount({ [key]: value } as Partial<Account>);
            if (key === 'address') {
                void ensureGitlabHostPermission(value);
            }
        };
    };

    const parseTestResult = (value: unknown): TestAccountResult => {
        if (typeof value !== 'object' || value === null) {
            return { ok: false };
        }
        const result = value as { ok?: unknown; username?: unknown };
        return {
            ok: Boolean(result.ok),
            username: typeof result.username === 'string' ? result.username : undefined
        };
    };

    const testConnection = async (accountUuid: string) => {
        try {
            await persistAccount({
                token: account.token,
                address: account.address,
                nickname: account.nickname,
                projectDirectoryPrefix: account.projectDirectoryPrefix
            });
            await ensureGitlabHostPermission(account.address);
            const value = await sendBackgroundMessage({ type: 'testAccount', accountUuid });
            const result = parseTestResult(value);
            setTestSuccess(result.ok);
            if (result.ok && result.username) {
                setConnectedUsername(result.username);
                setAccount((current) => ({ ...current, username: result.username }));
            }
        } catch {
            setTestSuccess(false);
        }
    };

    const successMessage = connectedUsername
        ? `Connected as @${connectedUsername}`
        : 'Connection successful';

    return (
        <div className="accountCard">
            <Text as="div" className="accountIdentity accountCardWide">
                {accountDisplayLabel(account)}
            </Text>
            <FormControl>
                <FormControl.Label>Nickname</FormControl.Label>
                <TextInput
                    leadingVisual={TagIcon}
                    block
                    name="gitlab-nickname"
                    value={account.nickname ?? ''}
                    placeholder="Work"
                    onChange={(e) => setAccountDraft({ nickname: e.target.value })}
                    onBlur={persistTextField('nickname')}
                    aria-label="gitlab-nickname"
                    className="fullWidthInput"
                />
            </FormControl>
            <FormControl>
                <FormControl.Label>
                    Personal GitLab Token{' '}
                    <Link href="https://docs.gitlab.com/ee/user/profile/personal_access_tokens.html" target="_blank">
                        <Tooltip type="label" text={TOKEN_SCOPE_TOOLTIP}>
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
                    onChange={(e) => setAccountDraft({ token: e.target.value })}
                    onBlur={persistTextField('token')}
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
                    onChange={(e) => setAccountDraft({ address: e.target.value })}
                    onBlur={persistTextField('address')}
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
                    onChange={(e) => persistAccount({ gitlabCE: e.target.checked })}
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
                    onChange={(e) => persistAccount({ draftInToReviewTab: e.target.checked })}
                    checked={account.draftInToReviewTab}
                />
                <FormControl.Caption>
                    (merge requests marked as &quot;Draft:&quot; will be ignored if unchecked)
                </FormControl.Caption>
            </FormControl>
            <FormControl>
                <FormControl.Label>Hide items from archived projects</FormControl.Label>
                <Checkbox
                    type="checkbox"
                    name="hideArchivedProjectMergeRequests"
                    value="Hide items from archived projects"
                    onChange={(e) => persistAccount({ hideArchivedProjectMergeRequests: e.target.checked })}
                    checked={account.hideArchivedProjectMergeRequests}
                />
                <FormControl.Caption>
                    (merge requests and issues from archived projects are ignored when checked. To-dos cannot be
                    filtered this way.)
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
                        onChange={(e) => setAccountDraft({ projectDirectoryPrefix: e.target.value })}
                        onBlur={persistTextField('projectDirectoryPrefix')}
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
                <Button onClick={() => setConfirmRemove(true)} variant="danger" leadingVisual={TrashIcon}>
                    Remove this account
                </Button>
            </div>
            {testSuccess !== null && (
                <div className="accountCardWide">
                    <Flash variant={testSuccess === true ? 'success' : 'danger'}>
                        {testSuccess === true ? successMessage : 'Could not connect'}
                    </Flash>
                </div>
            )}
            {confirmRemove ? (
                <ConfirmationDialog
                    title="Remove this account?"
                    confirmButtonContent="Remove"
                    confirmButtonType="danger"
                    onClose={(gesture) => {
                        if (gesture === 'confirm') {
                            props.removeAccount();
                        }
                        setConfirmRemove(false);
                    }}
                >
                    Stored merge requests, issues, and to-dos for {accountDisplayLabel(account)} will be
                    cleared.
                </ConfirmationDialog>
            ) : null}
        </div>
    );
};
