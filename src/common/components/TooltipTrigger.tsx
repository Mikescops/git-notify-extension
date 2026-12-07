import { ButtonHTMLAttributes, ReactNode } from 'react';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
    children: ReactNode;
}

export const TooltipTrigger = ({ children, className, type = 'button', ...props }: Props) => (
    <button type={type} className={className ? `tooltipTrigger ${className}` : 'tooltipTrigger'} {...props}>
        {children}
    </button>
);
