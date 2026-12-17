import { Avatar, Tooltip } from '@primer/react';
import { CheckIcon, CommentIcon, FileDiffIcon } from '@primer/octicons-react';
import { TooltipTrigger } from '../../common/components/TooltipTrigger';

export type ReviewStatus = 'approved' | 'commented' | 'changes-requested';

export interface UserWithApproval {
    id: number;
    name: string;
    avatar_url: string;
    reviewStatus?: ReviewStatus;
}

interface Props {
    assignee: UserWithApproval;
    direction?: 'n' | 'e' | 's' | 'w';
    size?: number;
}

export const AvatarWithTooltip = (props: Props) => {
    const { assignee } = props;

    const statusMark = assignee.reviewStatus ? (
        <div className={`statusMark statusMark--${assignee.reviewStatus}`}>
            {assignee.reviewStatus === 'approved' ? (
                <CheckIcon />
            ) : assignee.reviewStatus === 'commented' ? (
                <CommentIcon />
            ) : (
                <FileDiffIcon />
            )}
        </div>
    ) : null;

    return (
        <Tooltip type="label" text={assignee.name} direction={props.direction ?? 'w'}>
            <TooltipTrigger>
                <span className="avatarWithStatus">
                    {statusMark}
                    <Avatar src={assignee.avatar_url} alt={assignee.name} square size={props.size ?? 40} />
                </span>
            </TooltipTrigger>
        </Tooltip>
    );
};
