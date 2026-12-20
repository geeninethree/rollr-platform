import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/*
 * Contact Sheet buttons (DESIGN.md §Components):
 * - default  = the ONE primary action (amber fill). Max one per view.
 * - secondary/outline = paper hairline outline.
 * - ghost    = text only.
 * `gold` is kept as an alias of default so older call sites don't break.
 * Press state scales to 0.97 (Apple-style), transform-only.
 */
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 text-center rounded-sm text-sm font-semibold tracking-tight transition-[transform,background-color,border-color,color,opacity] duration-200 ease-out-expo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-40 active:scale-[0.97] motion-reduce:active:scale-100 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        gold: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive:
          "border border-line text-foreground hover:border-destructive hover:bg-destructive/10",
        outline:
          "border border-foreground/30 bg-transparent text-foreground hover:border-foreground hover:bg-foreground/[0.04]",
        secondary:
          "border border-foreground/30 bg-transparent text-foreground hover:border-foreground hover:bg-foreground/[0.04]",
        ghost: "text-foreground/75 hover:bg-foreground/[0.06] hover:text-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "min-h-11 px-4",
        sm: "min-h-11 px-3",
        lg: "h-12 px-6 text-[15px]",
        icon: "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
