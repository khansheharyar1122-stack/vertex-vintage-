"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";

export function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(code).then(() => setCopied(true), () => {});
        setTimeout(() => setCopied(false), 2500);
      }}
      className="inline-flex min-h-12 items-center gap-3 rounded-[2px] border border-dashed border-current px-5 font-display font-bold tracking-wide"
    >
      <span className="sr-only">Copy promo code </span>
      {code}
      <Icon name={copied ? "check" : "copy"} size={18} />
      <span role="status" className="text-sm font-medium tracking-normal">
        {copied ? "Copied" : ""}
      </span>
    </button>
  );
}
