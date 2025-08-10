import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground hover:bg-primary/80',
        secondary: 'border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80',
        destructive: 'border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80',
        outline: 'text-foreground border-border',
        // Pokemon Type Colors
        normal: 'border-transparent bg-normal text-white hover:bg-normal/80',
        fire: 'border-transparent bg-fire text-white hover:bg-fire/80',
        water: 'border-transparent bg-water text-white hover:bg-water/80',
        electric: 'border-transparent bg-electric text-white hover:bg-electric/80',
        grass: 'border-transparent bg-grass text-white hover:bg-grass/80',
        ice: 'border-transparent bg-ice text-white hover:bg-ice/80',
        fighting: 'border-transparent bg-fighting text-white hover:bg-fighting/80',
        poison: 'border-transparent bg-poison text-white hover:bg-poison/80',
        ground: 'border-transparent bg-ground text-white hover:bg-ground/80',
        flying: 'border-transparent bg-flying text-white hover:bg-flying/80',
        psychic: 'border-transparent bg-psychic text-white hover:bg-psychic/80',
        bug: 'border-transparent bg-bug text-white hover:bg-bug/80',
        rock: 'border-transparent bg-rock text-white hover:bg-rock/80',
        ghost: 'border-transparent bg-ghost text-white hover:bg-ghost/80',
        dragon: 'border-transparent bg-dragon text-white hover:bg-dragon/80',
        dark: 'border-transparent bg-dark text-white hover:bg-dark/80',
        steel: 'border-transparent bg-steel text-white hover:bg-steel/80',
        fairy: 'border-transparent bg-fairy text-white hover:bg-fairy/80',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
