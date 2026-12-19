import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium tracking-[-0.01em] transition-all duration-300 disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background cursor-pointer',
  {
    variants: {
      variant: {
        default: 'bg-foreground text-background hover:bg-black shadow-[0_8px_30px_-12px_rgba(26,26,26,.45)]',
        brand:
          'text-[#1A1A1A] bg-[linear-gradient(110deg,var(--brand),var(--brand-2))] shadow-[0_10px_40px_-12px_rgba(197,160,89,.8),inset_0_1px_0_rgba(255,255,255,.35)] hover:brightness-105 hover:shadow-[0_14px_44px_-10px_rgba(214,184,120,.8),inset_0_1px_0_rgba(255,255,255,.4)]',
        outline: 'border border-white/10 bg-white/[0.03] text-[#F4EFE6] hover:bg-white/[0.07] hover:border-white/20',
        ghost: 'text-muted-foreground hover:text-foreground hover:bg-white/[0.05]',
      },
      size: {
        default: 'h-10 px-5',
        sm: 'h-8 px-3.5 text-[13px]',
        lg: 'h-12 px-7 text-[15px]',
        icon: 'size-10',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

function Button({
  className, variant, size, asChild = false, ...props
}: React.ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : 'button'
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />
}

export { Button, buttonVariants }
