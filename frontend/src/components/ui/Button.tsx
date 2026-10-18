import React from 'react';

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement>;

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ type = 'button', style, ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        style={style}
        {...props}
      />
    );
  }
);

Button.displayName = 'Button';

export default Button;
