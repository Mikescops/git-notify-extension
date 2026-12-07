import { useCallback, useEffect, useState } from 'react';
import { RepoIcon } from '@primer/octicons-react';
import { Tooltip, BranchName, Button } from '@primer/react';
import { getConfiguration } from '../../common/storage';

interface Props {
    textToCopy: string;
    label?: string;
    projectName: string;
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
            setProjectDirectoryPrefix(settings.accounts[0].projectDirectoryPrefix ?? '');
        });
    }, []);

    useEffect(() => settings(), [settings]);

    return (
        <Tooltip
            text={copyBranchStatus ? '✔️ Copied' : `📋 Copy ${props.label ?? 'name'} to clipboard`}
            direction="e"
            className={'mrBranchNameParent'}
        >
            <Button
                variant="invisible"
                className="tooltipTrigger"
                aria-label={`Copy ${props.label ?? 'name'} to clipboard`}
                onClick={async () => await copyToClipboard(props.textToCopy)}
            >
                <BranchName as={'span'} className={'mrBranchName'} title={props.textToCopy}>
                    <RepoIcon /> {props.projectName.replace(projectDirectoryPrefix, '')}
                </BranchName>
            </Button>
        </Tooltip>
    );
};
