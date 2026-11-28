"use client";

/**
 * A horizontal product card in three columns: picture, details and price.
 * Ratings, the assured badge and the offer lines only appear when real values are passed.
 */
import * as React from "react";
import { motion, type HTMLMotionProps } from "motion/react";
import { Heart, ShieldCheck, Star } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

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
  /** Controls under the price, such as a quantity stepper. */
  actions?: React.ReactNode;
  /** The checkbox under the picture. */
  checkLabel: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  wishlisted: boolean;
  onWishlistChange: (wishlisted: boolean) => void;
  wishlistLabel: string;
}

const ProductCard = React.forwardRef<HTMLDivElement, ProductCardProps>(
  (
    {
      className, media, title, subtitle, rating, ratingText, specifications, price, originalPrice, discount, isAssured,
      assuredLabel, priceNote, offer, actions, checkLabel, checked, onCheckedChange, wishlisted, onWishlistChange,
      wishlistLabel, ...props
    },
    ref,
  ) => {
    const checkId = React.useId();

    return (
      <motion.div
        ref={ref}
        className={cn("w-full overflow-hidden rounded-lg border bg-background p-4 text-foreground md:p-6", className)}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        whileHover={{ boxShadow: "0px 10px 30px -5px rgba(0, 0, 0, 0.1)", y: -5 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        {...props}
      >
        <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-[1fr_2fr_1.5fr]">
          {/* Column 1: picture and checkbox */}
          <div className="flex flex-col items-center gap-4">
            <div className="relative mx-auto flex aspect-square w-full max-w-[200px] items-center justify-center">
              {media}
              <Button
                variant="ghost"
                size="icon-lg"
                className="absolute top-0 right-0 rounded-full"
                onClick={() => onWishlistChange(!wishlisted)}
                aria-label={wishlistLabel}
                aria-pressed={wishlisted}
              >
                <Heart className={cn("size-5 text-muted-foreground transition-colors", wishlisted && "fill-red-500 text-red-500")} />
              </Button>
            </div>
            <div className="flex items-center gap-2 self-start md:self-center">
              <Checkbox id={checkId} checked={checked} onCheckedChange={(value) => onCheckedChange(value === true)} />
              <label htmlFor={checkId} className="cursor-pointer text-sm leading-none font-medium">
                {checkLabel}
              </label>
            </div>
          </div>

          {/* Column 2: details */}
          <div className="flex flex-col gap-3">
            <div>
              <h3 className="text-lg font-semibold text-foreground">{title}</h3>
              {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
            </div>
            {rating !== undefined && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="flex items-center gap-1 rounded-md bg-green-600 px-2 py-0.5 text-white">
                  <span>{rating.toFixed(1)}</span>
                  <Star className="size-3 fill-white" />
                </div>
                {ratingText && <span>{ratingText}</span>}
              </div>
            )}
            <ul className="list-inside list-disc space-y-2 pt-2 text-sm text-muted-foreground">
              {specifications.map((spec) => (
                <li key={spec}>{spec}</li>
              ))}
            </ul>
          </div>

          {/* Column 3: price */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <p className="text-3xl font-bold tabular-nums">{price}</p>
              {isAssured && <ShieldCheck className="size-6 text-primary" strokeWidth={1.5} role="img" aria-label={assuredLabel} />}
            </div>
            {(originalPrice || discount) && (
              <div className="flex items-center gap-3 text-sm">
                {originalPrice && <span className="text-muted-foreground line-through">{originalPrice}</span>}
                {discount && <span className="font-semibold text-green-600">{discount}</span>}
              </div>
            )}
            {priceNote && <div className="mt-2 text-sm font-medium">{priceNote}</div>}
            {offer && <div className="text-sm font-medium text-green-600">{offer}</div>}
            {actions && <div className="mt-4">{actions}</div>}
          </div>
        </div>
      </motion.div>
    );
  },
);

ProductCard.displayName = "ProductCard";

export { ProductCard };
