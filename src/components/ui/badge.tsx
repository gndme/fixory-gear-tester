import * as React from "react";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "secondary" | "outline" | "destructive";
}

const variantClasses: Record<NonNullable<BadgeProps["variant"]>, string> = {
  default: "bg-[#EEF0FA] text-[#3730A3] border border-[#C7CCEE]",
  secondary: "bg-zinc-100 text-zinc-700 border border-zinc-200",
  outline: "bg-transparent text-zinc-700 border border-[#D3D7DF]",
  destructive: "bg-rose-50 text-rose-700 border border-rose-200",
};

export function Badge({ className = "", variant = "default", ...props }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${variantClasses[variant]} ${className}`}
      {...props}
    />
  );
}
