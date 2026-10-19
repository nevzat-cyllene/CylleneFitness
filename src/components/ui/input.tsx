import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => (
  <input
    type={type}
    ref={ref}
    className={cn(
      "flex h-11 w-full rounded-xl border border-border bg-white/80 px-3 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20 placeholder:text-muted",
      className,
    )}
    {...props}
  />
));
Input.displayName = "Input";
