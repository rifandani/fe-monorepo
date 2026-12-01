'use client'

import { HiMinus, HiPlus } from "react-icons/hi2"
import { Button as PrimitiveButton, type ButtonProps } from "react-aria-components/Button"
import type { InputProps as PrimitiveInputProps } from "react-aria-components/Input"
import {
  NumberField as NumberFieldPrimitive,
  type NumberFieldProps,
} from "react-aria-components/NumberField"
import { Input, InputGroup } from "@/components/ui/input"
import { cx } from "@/utils/primitive"
import { fieldStyles } from "./field"

export function NumberField({ className, ...props }: NumberFieldProps) {
  return (
    <NumberFieldPrimitive {...props} data-slot="control" className={cx(fieldStyles(), className)} />
  )
}

interface InputProps extends PrimitiveInputProps {
  ref?: React.RefObject<HTMLInputElement> | undefined
}

export function NumberInput({ className, ...props }: InputProps) {
  return (
    <InputGroup className="[--input-gutter-end:--spacing(20)]">
      <Input className={cx("tabular-nums", className)} {...props} />
      <div
        data-slot="text"
        className="in-disabled:pointer-events-none pointer-events-auto end-0 p-px in-disabled:opacity-50"
      >
        <div className="flex h-full items-center divide-x overflow-hidden rounded-e-[calc(var(--radius-lg)-1px)] border-s">
          <StepperButton slot="decrement" />
          <StepperButton slot="increment" />
        </div>
      </div>
    </InputGroup>
  )
}

export interface StepperButtonProps extends ButtonProps {
  slot: "increment" | "decrement"
  className?: string
}

export function StepperButton({ slot, className, ...props }: StepperButtonProps) {
  return (
    <PrimitiveButton
      className={cx(
        "inline-grid place-content-center pressed:text-foreground text-muted-foreground enabled:hover:text-foreground",
        "size-full min-w-11 grow bg-input/20 pressed:bg-input/60 sm:min-w-8.5",
        "*:data-[slot=stepper-icon]:size-5 sm:*:data-[slot=stepper-icon]:size-4",
        "disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      slot={slot}
      {...props}
    >
      {slot === "increment" ? (
        <HiPlus data-slot="stepper-icon" />
      ) : (
        <HiMinus data-slot="stepper-icon" />
      )}
    </PrimitiveButton>
  )
}

export type { NumberFieldProps }
