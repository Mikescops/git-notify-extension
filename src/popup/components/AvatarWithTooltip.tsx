import { Avatar, Tooltip } from '@primer/react';
import { CheckIcon } from '@primer/octicons-react';
import { TooltipTrigger } from '../../common/components/TooltipTrigger';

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
        <Tooltip type="label" text={assignee.name} direction={props.direction ?? 'w'}>
            <TooltipTrigger>
                <span className="avatarWithStatus">
                    {assignee.approved ? approvedMark : null}
                    <Avatar src={assignee.avatar_url} alt={assignee.name} square size={props.size ?? 40} />
                </span>
            </TooltipTrigger>
        </Tooltip>
    );
};
