import { cn } from "@/lib/utils";

/**
 * A thick white floating shelf seen from a little above: a top face that narrows toward the wall,
 * a deep front face, and the shadows it casts on the wall. Packs stand on the middle of the top face.
 */
export function FloatingShelf({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none relative [--front:20px] [--top:14px] sm:[--front:30px] sm:[--top:22px]", className)}>
      {/* cast shadow: a wide soft one falling down and to the right, and a tight one under the edge */}
      <div className="absolute top-[calc(var(--top)+var(--front)*0.45)] right-[-1.2%] left-[2%] h-[calc(var(--front)+10px)] rounded-[40%/50%] bg-[rgb(0_0_0/0.22)] blur-[14px]" />
      <div className="absolute top-[calc(var(--top)+var(--front)-5px)] right-[0.2%] left-[0.8%] h-[9px] bg-[rgb(0_0_0/0.3)] blur-[4px]" />
      {/* top face: shaded where it meets the wall, brighter toward the front */}
      <div className="relative h-(--top) bg-[linear-gradient(to_bottom,#d4d4d8,#e8e8ec_40%,#f7f7f9)] [clip-path:polygon(2.2%_0,97.8%_0,100%_100%,0_100%)]">
        {/* a little darker toward the ends */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(0_0_0/0.06),transparent_14%,transparent_86%,rgb(0_0_0/0.08))]" />
      </div>
      {/* front face, with a lit edge along the top and a shaded one along the bottom */}
      <div className="relative h-(--front) bg-[linear-gradient(105deg,#fcfcfd_0%,#f4f4f6_55%,#e6e6ea_100%)] shadow-[inset_0_1px_0_#fff,inset_0_-1px_0_#d8d8dc,inset_0_-7px_10px_-8px_rgb(0_0_0/0.16),inset_-1px_0_0_#dcdce0]" />
    </div>
  );
}
