"use client";

/**
 * A horizontal product card: the picture on the left; beside it the title and details at the top, and the amount and the price at the bottom, level with the bottom of the picture.
 * Ratings, the assured badge and the offer lines only appear when real values are passed.
 */
import * as React from "react";
import { motion, type HTMLMotionProps } from "motion/react";
import { ShieldCheck, Star, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export interface ProductCardProps extends Omit<HTMLMotionProps<"div">, "title" | "children"> {
  /** The picture: an image, a 3D view or any other element. */
  media: React.ReactNode;
  title: string;
  subtitle?: string;
  rating?: number;
  /** For example "19.106 avaliações". */
  ratingText?: string;
  specifications: string[];
  /** Already formatted, such as "R$ 20,00" or "Preço sob consulta". */
  price: string;
  originalPrice?: string;
  /** For example "19% off". */
  discount?: string;
  isAssured?: boolean;
  assuredLabel?: string;
  /** Extra lines under the price. */
  priceNote?: React.ReactNode;
  offer?: React.ReactNode;
  /** Controls at the left of the price, such as a quantity stepper. */
  actions?: React.ReactNode;
  /** The trash button beside the title. */
  onRemove: (event: React.MouseEvent<HTMLButtonElement>) => void;
  removeLabel: string;
}

const ProductCard = React.forwardRef<HTMLDivElement, ProductCardProps>(
  (
    {
      className, media, title, subtitle, rating, ratingText, specifications, price, originalPrice, discount, isAssured,
      assuredLabel, priceNote, offer, actions, onRemove,
      removeLabel, ...props
    },
    ref,
  ) => {
    return (
      <motion.div
        ref={ref}
        className={cn("glass w-full overflow-hidden rounded-3xl p-4 text-foreground md:p-6", className)}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        whileHover={{ y: -4 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        {...props}
      >
        {/* the picture on the left; on the right the title and size at the top, and the amount and the price at the bottom, level with the bottom of the picture */}
        <div className="grid grid-cols-[72px_1fr] items-start gap-4 md:grid-cols-[140px_1fr] md:gap-8">
          {/* left: the picture */}
          <div className="relative flex aspect-[3/4] w-full items-center justify-center">{media}</div>

          <div className="flex min-w-0 flex-col gap-2">
            {/* top: the title and the trash button, then the size close under the title */}
            <div className="flex flex-col gap-0.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-foreground sm:text-lg">{title}</h3>
                  {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
                </div>
                <Button variant="ghost" size="icon-lg" className="-mt-2 -mr-2 shrink-0 rounded-full hover:bg-red-800/10" onClick={onRemove} aria-label={removeLabel}>
                  <Trash2 className="size-5 text-red-800" />
                </Button>
              </div>
              {rating !== undefined && (
                <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1 rounded-md bg-green-600 px-2 py-0.5 text-white">
                    <span>{rating.toFixed(1)}</span>
                    <Star className="size-3 fill-white" />
                  </div>
                  {ratingText && <span>{ratingText}</span>}
                </div>
              )}
              <ul className="space-y-1 text-sm text-muted-foreground">
                {specifications.map((spec) => (
                  <li key={spec}>{spec}</li>
                ))}
              </ul>
            </div>

            {/* under the size: the amount at the left and the price at the right */}
            <div className="flex flex-wrap items-end justify-between gap-x-2 gap-y-2 pt-0.5">
              {actions && <div>{actions}</div>}
              <div className="ml-auto flex flex-col items-end gap-0.5 text-right">
                <div className="flex items-center gap-2">
                  <p className="text-base font-bold tabular-nums min-[420px]:text-xl md:text-2xl">{price}</p>
                  {isAssured && <ShieldCheck className="size-6 text-primary" strokeWidth={1.5} role="img" aria-label={assuredLabel} />}
                </div>
                {(originalPrice || discount) && (
                  <div className="flex items-center gap-3 text-sm">
                    {originalPrice && <span className="text-muted-foreground line-through">{originalPrice}</span>}
                    {discount && <span className="font-semibold text-green-600">{discount}</span>}
                  </div>
                )}
                {priceNote && <div className="text-xs font-medium sm:text-sm">{priceNote}</div>}
                {offer && <div className="text-sm font-medium text-green-600">{offer}</div>}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    );
  },
);

ProductCard.displayName = "ProductCard";

export { ProductCard };
