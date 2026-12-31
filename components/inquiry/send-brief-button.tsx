"use client";

import { SAMPLE_ENQUIRY_NOTICE } from "@/lib/sample-profile";
import { useState } from "react";
import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SendBriefDialog } from "@/components/inquiry/send-brief-dialog";
import type { BriefPrefill } from "@/lib/brief-prefill";
import type { BriefType, CreatorCardModel } from "@/lib/types";
import { cn } from "@/lib/utils";

type SendBriefButtonProps = {
  creator: CreatorCardModel;
  defaultBriefType?: BriefType;
  presetEventDate?: string;
  prefill?: BriefPrefill;
  surface?: "shoot" | "edit";
  size?: "default" | "sm" | "lg";
  className?: string;
  label?: string;
  variant?: "default" | "outline" | "secondary";
};

export function SendBriefButton({
  creator,
  defaultBriefType,
  presetEventDate,
  prefill,
  surface,
  size = "sm",
  className,
  label = "Send enquiry",
  variant = "outline",
}: SendBriefButtonProps) {
  const [open, setOpen] = useState(false);

  if (creator.is_sample) {
    return <Button type="button" size={size} variant="outline" className={className} disabled>{SAMPLE_ENQUIRY_NOTICE}</Button>;
  }

  return (
    <>
      <Button
        type="button"
        size={size}
        variant={variant}
        className={cn("font-semibold", className)}
        onClick={() => setOpen(true)}
      >
        <FileText className="h-4 w-4" />
        {label}
      </Button>
      <SendBriefDialog
        creator={creator}
        open={open}
        onOpenChange={setOpen}
        defaultBriefType={defaultBriefType}
        presetEventDate={presetEventDate}
        prefill={prefill}
        surface={surface}
      />
    </>
  );
}
