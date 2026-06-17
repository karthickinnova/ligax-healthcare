import { type ComponentType, type SVGProps } from "react";
import { cn } from "@/lib/utils";

interface IconProps {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
  "aria-hidden"?: boolean;
  "aria-label"?: string;
}

const sizeMap = {
  xs: "size-3",
  sm: "size-4",
  md: "size-5",
  lg: "size-6",
  xl: "size-8",
} as const;

export function Icon({
  icon: IconComponent,
  size = "md",
  className,
  "aria-hidden": ariaHidden = true,
  "aria-label": ariaLabel,
}: IconProps) {
  return (
    <IconComponent
      className={cn(sizeMap[size], "shrink-0", className)}
      aria-hidden={ariaHidden}
      aria-label={ariaLabel}
    />
  );
}
