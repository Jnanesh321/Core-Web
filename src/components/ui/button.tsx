"use client";

import * as React from "react";
import { Slot, Slottable } from "@radix-ui/react-slot";
import { Loader2 } from "lucide-react";

export type ButtonVariant = "primary" | "secondary" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  asChild?: boolean;
}

const baseStyles =
  "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors min-h-[44px] min-w-[44px] disabled:pointer-events-none disabled:opacity-40 disabled:cursor-not-allowed";

const variants: Record<ButtonVariant, string> = {
  primary:
    "border border-btn bg-btn text-btn-text",

  secondary:
    "border border-line-strong bg-transparent text-fg hover:bg-card-hover",

  ghost:
    "border border-transparent bg-transparent text-fg hover:bg-card-hover",
};

const sizes: Record<ButtonSize, string> = {
  sm: "min-h-9 px-3 text-sm",
  md: "min-h-11 px-4 text-sm",
  lg: "min-h-12 px-6 text-base",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      isLoading,
      loading,
      leftIcon,
      rightIcon,
      asChild = false,
      disabled = false,
      className = "",
      children,
      onClick,
      ...props
    },
    ref,
  ) => {
    const isLoadingState = Boolean(isLoading ?? loading);
    const isDisabled = disabled || isLoadingState;

    const combinedClassName = [
      baseStyles,
      variants[variant],
      sizes[size],
      isDisabled ? "pointer-events-none opacity-40 cursor-not-allowed" : "",
      className,
    ]
      .filter(Boolean)
      .join(" ");

    const content = (
      <>
        {isLoadingState ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          leftIcon
        )}

        <Slottable>{children}</Slottable>

        {!loading && rightIcon}
      </>
    );

    if (asChild) {
      return (
        <Slot
          className={combinedClassName}
          aria-disabled={isDisabled}
          aria-busy={loading}
          onClick={(event) => {
            if (isDisabled) {
              event.preventDefault();
              event.stopPropagation();
              return;
            }

            onClick?.(event as unknown as React.MouseEvent<HTMLButtonElement>);
          }}
          {...props}
        >
          {content}
        </Slot>
      );
    }

    return (
      <button
        ref={ref}
        className={combinedClassName}
        disabled={isDisabled}
        aria-busy={loading}
        onClick={onClick}
        {...props}
      >
        {content}
      </button>
    );
  },
);

Button.displayName = "Button";
