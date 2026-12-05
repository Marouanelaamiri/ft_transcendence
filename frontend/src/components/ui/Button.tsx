import React from 'react';

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
	variant?: 'plain' | 'docflow';
};

const docflowStyle = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#7649FF] bg-[#121A23] px-4 text-sm font-semibold text-white hover:enabled:bg-[#211A35] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A88AFF] disabled:cursor-not-allowed disabled:opacity-50';

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
	({ type = 'button', variant = 'plain', className, ...props }, ref) => (
		<button
			ref={ref}
			type={type}
			className={[variant === 'docflow' ? docflowStyle : '', className].filter(Boolean).join(' ')}
			{...props}
		/>
	)
);

Button.displayName = 'Button';

export default Button;
