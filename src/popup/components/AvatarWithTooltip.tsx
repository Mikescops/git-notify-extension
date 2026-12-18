import { Avatar, Tooltip } from '@primer/react';
import { CheckIcon, CommentIcon, FileDiffIcon } from '@primer/octicons-react';
import { TooltipTrigger } from '../../common/components/TooltipTrigger';
import { absoluteGitlabUrl } from '../../common/gitlabUrl';
import { ReviewStatus, reviewStatusLabel } from '../reviewerStatus';

export type { ReviewStatus };

export interface UserWithApproval {
    id: number;
    name: string;
    avatar_url: string;
    reviewStatus?: ReviewStatus;
}

interface Props {
    assignee: UserWithApproval;
    origin?: string;
    direction?: 'n' | 'e' | 's' | 'w';
    size?: number;
}

const statusIcon = (status: ReviewStatus) => {
    if (status === 'approved') {
        return <CheckIcon />;
    }
    if (status === 'commented') {
        return <CommentIcon />;
    }
    return <FileDiffIcon />;
};

export const AvatarWithTooltip = (props: Props) => {
    const { assignee } = props;
    const statusLabel = assignee.reviewStatus ? reviewStatusLabel(assignee.reviewStatus) : undefined;
    const statusText = statusLabel ? `${assignee.name} ${statusLabel}` : assignee.name;

    const statusMark = assignee.reviewStatus ? (
        <div className={`statusMark statusMark--${assignee.reviewStatus}`} aria-label={statusLabel}>
            {statusIcon(assignee.reviewStatus)}
        </div>
    ) : null;

    return (
        <Tooltip type="label" text={statusText} direction={props.direction ?? 'w'}>
            <TooltipTrigger>
                <span className="avatarWithStatus">
                    {statusMark}
                    <Avatar
                        src={absoluteGitlabUrl(assignee.avatar_url, props.origin ?? '')}
                        alt={assignee.name}
                        square
                        size={props.size ?? 40}
                    />
                </span>
            </TooltipTrigger>
        </Tooltip>
    );
};
