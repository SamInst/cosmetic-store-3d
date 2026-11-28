import { cn } from "@/lib/utils";

/**
 * A thick white floating shelf seen from a little above: a top face that narrows toward the wall,
 * a deep front face, and the shadows it casts on the wall. Packs stand on the middle of the top face.
 */
export function FloatingShelf({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none relative [--front:20px] [--top:14px] sm:[--front:30px] sm:[--top:22px]", className)}>
      {/* cast shadow: a wide soft one falling down and to the right, and a tight one under the edge */}
      <div className="absolute top-[calc(var(--top)+var(--front)*0.45)] right-[-1.2%] left-[2%] h-[calc(var(--front)+10px)] rounded-[40%/50%] bg-[rgb(62_45_28/0.34)] blur-[14px]" />
      <div className="absolute top-[calc(var(--top)+var(--front)-5px)] right-[0.2%] left-[0.8%] h-[9px] bg-[rgb(55_40_25/0.38)] blur-[4px]" />
      {/* top face: shaded where it meets the wall, brighter toward the front */}
      <div className="relative h-(--top) bg-[linear-gradient(to_bottom,#d6d0c7,#ebe7e0_40%,#f8f6f2)] [clip-path:polygon(2.2%_0,97.8%_0,100%_100%,0_100%)]">
        {/* a little darker toward the ends */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(80_60_40/0.1),transparent_14%,transparent_86%,rgb(80_60_40/0.14))]" />
      </div>
      {/* front face, with a lit edge along the top and a shaded one along the bottom */}
      <div className="relative h-(--front) bg-[linear-gradient(105deg,#fbfaf7_0%,#f4f2ed_55%,#e9e5de_100%)] shadow-[inset_0_1px_0_#fff,inset_0_-1px_0_#d9d3c9,inset_0_-7px_10px_-8px_rgb(90_70_48/0.28),inset_-1px_0_0_#ddd7cd]" />
    </div>
  );
}
