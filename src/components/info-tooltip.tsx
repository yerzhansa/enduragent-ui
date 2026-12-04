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

type Reveal = "closed" | "peek" | "pinned";

function nextReveal(reveal: Reveal, open: boolean, reason: string, navigates: boolean): Reveal {
  if (reason === "trigger-press") {
    if (navigates) return "closed";
    return open || reveal === "peek" ? "pinned" : "closed";
  }
  if (reason === "trigger-hover") {
    if (open) return reveal === "closed" ? "peek" : reveal;
    return reveal === "peek" ? "closed" : reveal;
  }
  return open ? "peek" : "closed";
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
  const [reveal, setReveal] = React.useState<Reveal>("closed");
  const pointerFocus = React.useRef(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const popupRef = React.useRef<HTMLDivElement>(null);
  const customTrigger = trigger !== undefined;

  function close() {
    if (popupRef.current?.contains(document.activeElement) === true) triggerRef.current?.focus();
    setReveal("closed");
  }

  function closeOnEscape(event: React.KeyboardEvent) {
    if (event.key !== "Escape" || reveal === "closed") return;
    event.stopPropagation();
    close();
  }

  return (
    <PopoverPrimitive.Root
      open={reveal !== "closed"}
      onOpenChange={(open, details) => {
        const next = nextReveal(reveal, open, details.reason, customTrigger);
        if ((next !== "closed") !== open) details.cancel();
        if (next === "closed") close();
        else setReveal(next);
      }}
    >
      <PopoverPrimitive.Trigger
        ref={triggerRef}
        render={trigger === undefined ? undefined : React.cloneElement(trigger, { role: "link" })}
        nativeButton={!customTrigger}
        openOnHover
        data-slot="info-tooltip-trigger"
        aria-label={customTrigger ? undefined : label}
        className={customTrigger ? undefined : defaultTriggerClasses}
        onPointerDown={() => {
          pointerFocus.current = true;
        }}
        onPointerUp={() => {
          pointerFocus.current = false;
        }}
        onFocus={() => {
          if (!pointerFocus.current) {
            setReveal((current) => (current === "closed" ? "peek" : current));
          }
          pointerFocus.current = false;
        }}
        onKeyDown={closeOnEscape}
      >
        {triggerContent}
        <Info className="flex-none" size={14} strokeWidth={2.25} aria-hidden="true" />
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Positioner
          side={side}
          sideOffset={8}
          collisionPadding={8}
          className="isolate z-50"
        >
          <PopoverPrimitive.Popup
            ref={popupRef}
            data-slot="info-tooltip-content"
            aria-label={title === undefined ? label : undefined}
            className={contentClasses}
            initialFocus={false}
            finalFocus={false}
            onKeyDown={closeOnEscape}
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
