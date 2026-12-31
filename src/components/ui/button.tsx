import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold tracking-[-0.01em] transition-[translate,scale,background-color,box-shadow,color,border-color,opacity] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none disabled:active:scale-100 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        default:
          "bg-brand bg-[linear-gradient(180deg,rgba(255,255,255,0.1),rgba(255,255,255,0)_55%,rgba(8,16,48,0.12))] text-white shadow-(--elev-brand) hover:bg-brand-hover hover:-translate-y-px hover:shadow-(--elev-brand-hover) active:translate-y-px active:shadow-(--elev-brand-active) motion-reduce:hover:translate-y-0",
        destructive:
          "bg-[#c81e1e] bg-[linear-gradient(180deg,rgba(255,255,255,0.1),rgba(255,255,255,0)_55%,rgba(8,16,48,0.12))] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),inset_0_-2px_0_rgba(60,0,0,0.2),0_1px_2px_rgba(60,0,0,0.3)] hover:bg-[#b01a1a] active:translate-y-px focus-visible:outline-destructive",
        outline:
          "border border-border bg-card bg-[linear-gradient(180deg,var(--control-top),var(--control-bottom))] text-foreground shadow-(--control-shadow) hover:border-primary/40 hover:bg-accent hover:bg-none hover:text-accent-foreground hover:shadow-(--control-shadow-hover) active:translate-y-px active:shadow-(--field-shadow) dark:border-input",
        secondary:
          "bg-secondary text-secondary-foreground shadow-(--control-shadow) hover:bg-accent hover:text-accent-foreground active:translate-y-px active:shadow-(--field-shadow)",
        ghost:
          "hover:bg-accent hover:text-accent-foreground active:bg-primary/15",
        link: "text-primary underline-offset-4 hover:underline active:opacity-80",
      },
      size: {
        default: "h-10 px-4 py-2 has-[>svg]:px-3",
        sm: "h-9 rounded-md gap-1.5 px-3 has-[>svg]:px-2.5",
        lg: "h-11 rounded-lg px-6 has-[>svg]:px-5",
        icon: "size-10 rounded-lg",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  type,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      // Default to type="button" so clicks never accidentally submit a form
      type={asChild ? undefined : type ?? "button"}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
