import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium tracking-[0.04em] whitespace-nowrap [&_svg]:size-3',
  {
    variants: {
      variant: {
        default: 'border-white/10 bg-white/[0.04] text-zinc-300',
        brand: 'border-brand/50 bg-brand/15 text-[#1A1A1A]',
        fight: 'border-fight/30 bg-fight/10 text-[#DCC590]',
        calm: 'border-calm/30 bg-calm/10 text-[#F4EFE6]',
        gold: 'border-gold/30 bg-gold/10 text-[#DCC590]',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

function Badge({ className, variant, ...props }: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
}
export { Badge, badgeVariants }
