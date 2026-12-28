"use client";

import { useId } from "react";

import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export function ObserversOpenSwitch({
  checked,
  disabled,
  onCheckedChange,
}: {
  checked: boolean;
  disabled?: boolean;
  onCheckedChange: (open: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2">
      <Label
        htmlFor={id}
        className="cursor-pointer text-sm font-normal text-foreground"
      >
        Observers
      </Label>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
      />
    </div>
  );
}
