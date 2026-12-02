import { cn } from "@/lib/utils";

/**
 * A strip of wall behind the top bar, so whatever scrolls up passes under it.
 * The wall inside is as tall as the screen, which keeps its light the same as the page behind.
 */
export function HeaderWall({ className, width }: { className: string; /** A patch this wide from the left edge, fading out sideways, instead of the full width. */ width?: number }) {
  const patch = width === undefined ? undefined : {
    width,
    maskImage: `linear-gradient(#000 60px, transparent), linear-gradient(to right, #000 ${Math.round(width * 0.65)}px, transparent)`,
    WebkitMaskImage: `linear-gradient(#000 60px, transparent), linear-gradient(to right, #000 ${Math.round(width * 0.65)}px, transparent)`,
    maskComposite: "intersect",
    WebkitMaskComposite: "source-in",
  };
  return (
    <div aria-hidden style={patch} className={cn("fixed top-0 left-0 h-[72px] overflow-hidden [mask-image:linear-gradient(#000_60px,transparent)]", width === undefined && "right-0", className)}>
      <div className="store-wall h-dvh" />
    </div>
  );
}
