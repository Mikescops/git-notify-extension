import type { JSX } from 'react';
import { Banner } from '@primer/react';

interface Props {
    error: Error;
    accountLabel?: string;
    compact?: boolean;
    className?: string;
    onDismiss?: () => void;
}

export const ErrorFlash = (props: Props): JSX.Element => {
    const { error, accountLabel, compact, className, onDismiss } = props;
    const classes = ['errorFlash', compact ? 'errorFlashCompact' : '', className].filter(Boolean).join(' ');

    return (
        <Banner
            className={classes}
            variant="critical"
            layout={compact ? 'compact' : 'default'}
            title={error.message}
            description={accountLabel}
            onDismiss={onDismiss}
        />
    );
};
