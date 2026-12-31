import { SAMPLE_PROFILE_LABEL } from "@/lib/sample-profile";

export function SampleProfileLabel() {
  return (
    <span className="inline-flex w-fit rounded-full border border-line bg-ink px-2 py-0.5 font-mono text-xs text-amber">
      {SAMPLE_PROFILE_LABEL}
    </span>
  );
}
