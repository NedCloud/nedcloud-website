import { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface CardProps {
  children: ReactNode
  className?: string
  hoverGlow?: boolean
}

export const Card = ({
  children,
  className,
  hoverGlow = true,
}: CardProps) => {
  const baseClasses =
    'rounded-xl p-6 backdrop-blur-sm border border-white/10 bg-dark-800/50 transition-all duration-200'

  const hoverClasses = hoverGlow
    ? 'hover:scale-[1.01] hover:-translate-y-0.5 hover:shadow-lg hover:shadow-neon-blue/20 hover:border-neon-blue/30'
    : ''

  return (
    <div className={cn(baseClasses, hoverClasses, className)}>
      {children}
    </div>
  )
}
