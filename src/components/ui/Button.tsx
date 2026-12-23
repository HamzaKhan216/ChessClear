'use client'

import * as React from 'react'

type Variant = 'primary' | 'secondary' | 'danger' | 'outline' | 'ghost' | 'text' | 'link'
type Size = 'sm' | 'md' | 'lg' | 'xl'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  isLoading?: boolean
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
  asChild?: boolean
}

const sizeClasses: Record<Size, string> = {
  sm: 'h-9 px-3 text-xs',
  md: 'h-11 px-4 text-sm',
  lg: 'h-12 px-5 text-base',
  xl: 'h-14 px-8 text-lg',
}

const variantClasses: Record<Variant, string> = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  danger: 'btn-danger',
  outline: 'btn-outline',
  ghost: 'btn-ghost',
  text: 'btn-text',
  link: 'btn-link',
}

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  asChild = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const classes = `${variantClasses[variant]} ${sizeClasses[size]} ${className ?? ''}`.trim()

  if (asChild) {
    const child = React.Children.only(children)
    if (!React.isValidElement(child)) {
      return null
    }
    return React.cloneElement(child as any, {
      className: `${classes} ${(child as React.ReactElement).props.className ?? ''}`.trim(),
      ...(disabled !== undefined ? { disabled } : {}),
      ...props,
    })
  }

  return (
    <button type="button" disabled={disabled} className={classes} {...props}>
      {isLoading ? (
        <svg className="w-4 h-4 shrink-0 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      ) : leftIcon ? (
        <span className="shrink-0">{leftIcon}</span>
      ) : null}
      {children}
      {!isLoading && rightIcon ? (
        <span className="shrink-0">{rightIcon}</span>
      ) : null}
    </button>
  )
}

Button.displayName = 'Button'
