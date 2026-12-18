import type { JSX, ReactNode } from 'react';

interface InboxListProps {
    children: ReactNode;
    className?: string;
}

export const InboxList = ({ children, className = 'mrList' }: InboxListProps): JSX.Element => (
    <ul className={className} role="list">
        {children}
    </ul>
);

interface InboxRowProps {
    children: ReactNode;
    className?: string;
}

export const InboxRow = ({ children, className }: InboxRowProps): JSX.Element => (
    <li className={className}>{children}</li>
);
