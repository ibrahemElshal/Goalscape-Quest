'use client';

import * as React from "react"
import * as ProgressPrimitive from "@radix-ui/react-progress"

import { cn } from "@/lib/utils"

// Extend props to include potential custom styling for the indicator
interface ProgressProps extends React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root> {
  indicatorClassName?: string;
  indicatorStyle?: React.CSSProperties;
}


const Progress = React.forwardRef<
  React.ElementRef<typeof ProgressPrimitive.Root>,
  ProgressProps // Use the extended props interface
>(({ className, value, indicatorClassName, indicatorStyle, ...props }, ref) => (
  <ProgressPrimitive.Root
    ref={ref}
    className={cn(
      "relative h-4 w-full overflow-hidden rounded-full bg-secondary", // Base styling for the root element
      className // Allow overriding root styles
    )}
    {...props}
  >
    {/* Apply custom classes and styles directly to the Indicator */}
    <ProgressPrimitive.Indicator
      className={cn(
          "h-full w-full flex-1 bg-primary transition-all", // Default indicator styles
          indicatorClassName // Allow overriding indicator class
        )}
      style={{ transform: `translateX(-${100 - (value || 0)}%)`, ...indicatorStyle }} // Default transform + custom inline styles
    />
  </ProgressPrimitive.Root>
))
Progress.displayName = ProgressPrimitive.Root.displayName

export { Progress }
