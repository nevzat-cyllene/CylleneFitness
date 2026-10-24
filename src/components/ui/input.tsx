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
      "flex h-11 w-full rounded-xl border border-black/10 bg-white/78 px-3 text-sm text-foreground shadow-[inset_0_1px_2px_rgba(0,0,0,0.035)] outline-none transition duration-200 placeholder:text-muted/75 hover:bg-white focus:border-black/30 focus:bg-white focus:ring-4 focus:ring-black/[0.055]",
      className,
    )}
    {...props}
  />
));
Input.displayName = "Input";
