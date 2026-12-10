import { type ComponentType, type JSX, type MouseEvent } from 'react';
import { Button } from '@primer/react';
import { ArrowLeftIcon } from '@primer/octicons-react';

interface SubNavAction {
    label: string;
    icon?: ComponentType;
    onClick: (event: MouseEvent<HTMLElement>) => void;
    disabled?: boolean;
}

interface Props {
    title?: string | null;
    onBack?: () => void;
    action?: SubNavAction | null;
}

export const SubNav = ({ title, onBack, action }: Props): JSX.Element | null => {
    if (!title && !onBack && !action) {
        return null;
    }

    return (
        <div className="subNav">
            <div className="subNavStart">
                {onBack ? (
                    <button type="button" className="subNavBack" onClick={onBack}>
                        <ArrowLeftIcon /> Back
                    </button>
                ) : null}
                {title ? <p className="subNavText">{title}</p> : null}
            </div>
            {action ? (
                <Button
                    variant="invisible"
                    size="small"
                    className="subNavAction"
                    leadingVisual={action.icon}
                    disabled={action.disabled}
                    onClick={action.onClick}
                >
                    {action.label}
                </Button>
            ) : null}
        </div>
    );
};
