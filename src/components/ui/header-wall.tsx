import { cn } from "@/lib/utils";

/**
 * A strip of wall behind the top bar, so whatever scrolls up passes under it.
 * The wall inside is as tall as the screen, which keeps its light the same as the page behind.
 */
export function HeaderWall({ className }: { className: string }) {
  return (
    <div aria-hidden className={cn("fixed inset-x-0 top-0 h-[72px] overflow-hidden [mask-image:linear-gradient(#000_60px,transparent)]", className)}>
      <div className="store-wall h-dvh" />
    </div>
  );
}
