import { motion } from 'motion/react'

import { GlassVideo } from '@/components/ui/glass-video'

/**
 * The first screen: the name of the store and what it does, with a softened video of a glass sphere in water behind the name.
 * (Two other versions are in the project: a simple CSS water sphere with ripples, components/ui/water-bubble.tsx, and
 * the glass cube, components/ui/glass-cube.tsx. Swap the component below to use one of them.)
 */
export function StoreIntro({ count }: { count: number }) {
  const line = (text: string, delay: number, className?: string) => (
    <motion.span
      className={`block ${className ?? ''}`}
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {text}
    </motion.span>
  )

  return (
    <section aria-labelledby="intro-title" className="relative isolate overflow-hidden">
      <div className="mx-auto flex w-full max-w-[1200px] flex-col justify-center px-6 pt-[76px] pb-6 md:px-10">
        {/* the video is centred past the right end of the name and as wide as the name, or wider */}
        <div className="relative isolate w-fit">
          <GlassVideo src="/media/glass-sphere-soft.mp4" className="absolute top-1/2 left-[86%] -z-10 w-[max(190%,540px)] -translate-x-1/2 -translate-y-1/2" />
          <h1 id="intro-title" className="w-fit text-[clamp(64px,13vw,184px)] leading-[0.9] font-bold tracking-[-0.045em] text-[#111111]">
            {line('3D', 0)}
            {line('Product', 0.08)}
            {line('Store.', 0.16, 'text-[#4d5457]')}
          </h1>
        </div>
        <motion.p
          className="mt-8 max-w-[34ch] text-[17px] leading-[1.6] text-[#4d5457] sm:text-[18px]"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          Uma vitrine de perfumes, cuidados com a pele e maquiagem. São {count} produtos em 3D: gire cada embalagem, aproxime e veja todos os ângulos antes de escolher.
        </motion.p>
      </div>
    </section>
  )
}
