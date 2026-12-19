import * as React from 'react'
import { cn } from '@/lib/utils'

function Card({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card"
      className={cn(
        'relative rounded-[22px] border border-white/[0.07] bg-[linear-gradient(180deg,#0D4C3C,#0A3622)] text-card-foreground shadow-[0_1px_0_rgba(255,255,255,.06)_inset,0_30px_80px_-40px_rgba(10,54,34,.55)] backdrop-blur-xl',
        className,
      )}
      {...props}
    />
  )
}
function CardHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="card-header" className={cn('flex flex-col gap-1.5 p-6 md:p-7', className)} {...props} />
}
function CardTitle({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="card-title" className={cn('text-lg font-semibold tracking-[-0.02em]', className)} {...props} />
}
function CardDescription({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="card-description" className={cn('text-sm leading-relaxed text-muted-foreground', className)} {...props} />
}
function CardContent({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="card-content" className={cn('px-6 pb-6 md:px-7 md:pb-7', className)} {...props} />
}
export { Card, CardHeader, CardTitle, CardDescription, CardContent }
