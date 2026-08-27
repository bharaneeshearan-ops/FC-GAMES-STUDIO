import { useState } from "react";
import { Gamepad2 } from "lucide-react";
import { cn } from "@/lib/cn";

// Drop your real logo file into the `public/` folder as one of these names
// (any one is fine — whichever is found first wins) and it will be picked up
// automatically, no code changes needed.
const candidates = ["/logo.png", "/logo.svg", "/logo.jpg"];

export function Logo({ size = 32, className }: { size?: number; className?: string }) {
  const [index, setIndex] = useState(0);
  const src = candidates[index];

  if (!src) {
    // None of the candidate files were found — fall back to the default mark.
    return (
      <div
        className={cn("rounded-lg bg-accent flex items-center justify-center shrink-0", className)}
        style={{ width: size, height: size }}
      >
        <Gamepad2 size={size * 0.55} className="text-white" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt="Studio logo"
      className={cn("object-contain shrink-0 rounded-lg", className)}
      style={{ width: size, height: size }}
      onError={() => setIndex((i) => i + 1)}
    />
  );
}
