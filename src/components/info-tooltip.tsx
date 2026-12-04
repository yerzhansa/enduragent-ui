"use client";

import * as React from "react";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { Info } from "lucide-react";

interface InfoTooltipProps {
  readonly label: string;
  readonly title?: React.ReactNode;
  readonly children: React.ReactNode;
  readonly trigger?: React.ReactElement<React.AnchorHTMLAttributes<HTMLAnchorElement>>;
  readonly triggerContent?: React.ReactNode;
  readonly side?: "top" | "bottom" | "left" | "right";
}

const defaultTriggerClasses =
  "grid size-6 shrink-0 appearance-none place-items-center bg-transparent p-0 text-ink-2 transition-colors hover:text-ink focus-visible:text-ink motion-reduce:transition-none";
const contentClasses =
  "w-[252px] rounded-ctl border border-line-2 bg-surface px-3 py-2.5 text-xs leading-relaxed text-ink-2 shadow-elev-3";

function InfoTooltip({
  label,
  title,
  children,
  trigger,
  triggerContent,
  side = "top",
}: InfoTooltipProps) {
  const [open, setOpen] = React.useState(false);
  const pointerFocus = React.useRef(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const popupRef = React.useRef<HTMLDivElement>(null);

  function handleOpenChange(next: boolean) {
    if (!next && popupRef.current?.contains(document.activeElement)) triggerRef.current?.focus();
    setOpen(next);
  }

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={handleOpenChange}>
      <PopoverPrimitive.Trigger
        data-slot="info-tooltip-trigger"
        render={trigger === undefined ? undefined : React.cloneElement(trigger, { role: "link" })}
        nativeButton={trigger === undefined}
        openOnHover
        aria-label={trigger === undefined ? label : undefined}
        className={trigger === undefined ? defaultTriggerClasses : undefined}
        ref={triggerRef}
        onPointerDown={() => {
          pointerFocus.current = true;
        }}
        onPointerUp={() => {
          pointerFocus.current = false;
        }}
        onFocus={() => {
          if (!pointerFocus.current) setOpen(true);
          pointerFocus.current = false;
        }}
      >
        {triggerContent}
        <Info className="flex-none" size={14} strokeWidth={2.25} aria-hidden="true" />
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Positioner side={side} sideOffset={8} className="isolate z-50">
          <PopoverPrimitive.Popup
            ref={popupRef}
            data-slot="info-tooltip-content"
            aria-label={title === undefined ? label : undefined}
            className={contentClasses}
            initialFocus={false}
            finalFocus={false}
          >
            {title === undefined ? null : (
              <PopoverPrimitive.Title render={<b />} className="mb-1 block font-medium text-ink">
                {title}
              </PopoverPrimitive.Title>
            )}
            <PopoverPrimitive.Description render={<div />}>{children}</PopoverPrimitive.Description>
          </PopoverPrimitive.Popup>
        </PopoverPrimitive.Positioner>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

export { InfoTooltip, type InfoTooltipProps };
