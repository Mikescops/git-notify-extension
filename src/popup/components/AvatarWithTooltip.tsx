import { Avatar, Button, Tooltip } from '@primer/react';
import { CheckIcon } from '@primer/octicons-react';

export interface UserWithApproval {
    id: number;
    name: string;
    avatar_url: string;
    approved?: boolean;
}

interface Props {
    assignee: UserWithApproval;
    direction?: 'n' | 'e' | 's' | 'w';
    size?: number;
}

export const AvatarWithTooltip = (props: Props) => {
    const { assignee } = props;

    const approvedMark = (
        <div className={'statusMark'}>
            <CheckIcon />
        </div>
    );

    return (
        <Tooltip text={assignee.name} direction={props.direction ?? 'w'}>
            <Button variant="invisible" className="tooltipTrigger" aria-label={assignee.name}>
                <span>
                    {assignee.approved ? approvedMark : null}
                    <Avatar src={assignee.avatar_url} alt={assignee.name} square size={props.size ?? 40} />
                </span>
            </Button>
        </Tooltip>
    );
};
