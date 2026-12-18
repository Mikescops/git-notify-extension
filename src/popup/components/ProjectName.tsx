import { useCallback, useEffect, useState } from 'react';
import { RepoIcon } from '@primer/octicons-react';
import { Tooltip, BranchName } from '@primer/react';
import { TooltipTrigger } from '../../common/components/TooltipTrigger';
import { getConfiguration } from '../../common/storage';

interface Props {
    textToCopy: string;
    label?: string;
    projectName: string;
    accountUuid?: string;
}

export const ProjectName = (props: Props) => {
    const [copyBranchStatus, setCopyBranchStatus] = useState(false);
    const copyToClipboard = async (text: string) => {
        await navigator.clipboard.writeText(text);
        setCopyBranchStatus(true);
    };

    const [projectDirectoryPrefix, setProjectDirectoryPrefix] = useState<string>('');

    const settings = useCallback(() => {
        const getSettings = getConfiguration(['accounts']);
        getSettings.then((settings) => {
            const account = props.accountUuid
                ? settings.accounts.find((item) => item.uuid === props.accountUuid)
                : undefined;
            setProjectDirectoryPrefix(account?.projectDirectoryPrefix ?? '');
        });
    }, [props.accountUuid]);

    useEffect(() => settings(), [settings]);

    return (
        <Tooltip
            type="label"
            text={copyBranchStatus ? '✔️ Copied' : `📋 Copy ${props.label ?? 'name'} to clipboard`}
            direction="e"
        >
            <TooltipTrigger
                className="mrBranchNameParent"
                onClick={async () => await copyToClipboard(props.textToCopy)}
            >
                <BranchName as={'span'} className={'mrBranchName'} title={props.textToCopy}>
                    <RepoIcon /> {props.projectName.replace(projectDirectoryPrefix, '')}
                </BranchName>
            </TooltipTrigger>
        </Tooltip>
    );
};
