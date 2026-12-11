import type { ButtonHTMLAttributes, ReactNode } from 'react'

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger' | 'soft'
type ButtonSize = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
}

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-[#e11d48] text-white shadow-[0_8px_18px_rgba(225,29,72,0.28)] hover:bg-[#be123c]',
  secondary: 'border border-[#e2e8f0] bg-white text-[#0f172a] hover:bg-[#f8fafc]',
  ghost: 'bg-transparent text-[#0f172a] hover:bg-[#f1f5f9]',
  outline: 'border border-[#e2e8f0] bg-white text-[#0f172a] hover:border-[#cbd5e1] hover:bg-[#f8fafc]',
  danger: 'bg-[#b42318] text-white hover:bg-[#912018]',
  soft: 'bg-[#fff1f2] text-[#e11d48] hover:bg-[#ffe4e6]',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'px-3 py-2 text-sm',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-6 py-3 text-base',
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={[
        "inline-flex min-w-0 max-w-full items-center justify-center gap-2 rounded-full font-['Cairo'] font-semibold transition disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant],
        sizes[size],
        fullWidth ? 'w-full' : '',
        className,
      ].join(' ')}
      {...props}
    >
      {children}
    </button>
  )
}
