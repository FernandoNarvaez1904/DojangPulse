import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { LoaderCircle } from "lucide-react";
import type { ComponentProps } from "react";

const buttonVariants = cva(
  "group/button inline-flex items-center justify-center gap-2 rounded-lg border border-transparent text-center text-sm leading-tight font-[750] transition-colors outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-55 aria-invalid:ring-2 aria-invalid:ring-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        action: "bg-action text-action-foreground hover:bg-destructive",
        outline:
          "border-input bg-background text-foreground hover:bg-muted aria-pressed:bg-secondary aria-pressed:text-secondary-foreground aria-pressed:border-primary/50",
        secondary: "bg-secondary text-secondary-foreground hover:bg-primary/15",
        ghost: "text-foreground hover:bg-muted hover:text-primary",
        destructive: "bg-destructive text-white hover:bg-destructive/90",
        link: "text-primary underline-offset-4 hover:underline",
        plain:
          "justify-start rounded-none border-0 text-left text-inherit [font-weight:inherit]",
      },
      size: {
        default: "min-h-12 px-4 py-2.5",
        lg: "min-h-13 px-4 py-3 text-base",
        sm: "min-h-11 px-3 py-2",
        icon: "size-12 shrink-0",
        "icon-sm": "size-11 shrink-0",
        inline: "min-h-12 px-0.5",
        plain: "p-0",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

type ButtonProps = Omit<ButtonPrimitive.Props, "className"> &
  VariantProps<typeof buttonVariants> & { busy?: boolean; className?: string };
function Button({
  className,
  variant = "default",
  size,
  disabled,
  busy,
  type = "button",
  children,
  ...props
}: ButtonProps) {
  const shape =
    size ??
    (variant === "plain"
      ? "plain"
      : variant === "link"
        ? "inline"
        : variant === "default" || variant === "action"
          ? "lg"
          : "default");
  return (
    <ButtonPrimitive
      type={type}
      data-slot="button"
      data-variant={variant}
      data-size={shape}
      className={cn(buttonVariants({ variant, size: shape }), className)}
      aria-busy={busy}
      disabled={disabled || busy}
      {...props}
    >
      {busy && <LoaderCircle size={17} className="animate-spin" aria-hidden />}
      {children}
    </ButtonPrimitive>
  );
}

function ButtonLink({
  className,
  variant = "link",
  size,
  ...props
}: ComponentProps<"a"> & VariantProps<typeof buttonVariants>) {
  return (
    <a
      data-slot="button"
      data-variant={variant}
      className={cn(
        buttonVariants({
          variant,
          size: size ?? (variant === "link" ? "inline" : "lg"),
        }),
        className,
      )}
      {...props}
    />
  );
}
export { Button, ButtonLink, buttonVariants, type ButtonProps };
