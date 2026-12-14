import * as React from 'react'

import { cn } from '@/shared/lib/utils'

/** Loading block (shimmer). Animation off under prefers-reduced-motion. */
export function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-md bg-navy/10 motion-reduce:animate-none',
        className,
      )}
      {...props}
    />
  )
}
