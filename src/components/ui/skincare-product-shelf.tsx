/**
 * Product Shelf.
 *
 * A store wall of three floating shelves with twelve cosmetics, drawn to look like studio product
 * shots: cylinder shading with softbox reflections, printed type, ridged caps, thick glass bases,
 * visible liquid and dip tubes. Click one and it moves from its place on the shelf to the left of a
 * product page and turns once, its print wrapping round the body. Drag it to turn it yourself; let go
 * and it carries your speed, then settles facing front. The page has the name, rating, price, sizes,
 * quantity, Add to Bag, delivery and the details, ingredients and how-to sections. Add to Bag updates
 * the bag in the header, which opens the bag page (see cart-view). Back or Escape returns the product to the same spot on the shelf.
 *
 * Motion follows Apple's fluid-interface rules: critically damped springs, symmetric enter and exit,
 * velocity handed off on release, and a cross-fade under prefers-reduced-motion.
 */
"use client";

import { useCallback, useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from "react";
import { AnimatePresence, LayoutGroup, MotionConfig, animate, motion, useMotionValue, useIsPresent, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Minus, Plus, ShoppingBag, Star, X, ZoomIn, ZoomOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { FloatingShelf } from "@/components/ui/floating-shelf";
import { CartView, MAX_QUANTITY, type CartEntry, type CartLine } from "@/components/ui/cart-view";
import { ProductModel, packCentre } from "@/components/ui/product-model";
import { PaymentTicket, type Ticket } from "@/components/ui/payment-ticket";
import { GlassSearch, type SortOrder } from "@/components/ui/glass-search";
import { ReviewsView, type Review } from "@/components/ui/reviews-view";
import { NO_ZOOM, useOrbit, type Lens, type ViewName } from "@/hooks/use-orbit";

type Kind = "jar" | "tube" | "pump" | "dropper" | "perfume" | "mist" | "bottle" | "stick" | "lip";

export type Product = {
  id: string;
  kind: Kind;
  name: string;
  /** Name printed on the pack, with an optional second line. */
  short: string;
  sub?: string;
  category: string;
  /** Body colour, cap colour, label colour, print colour. */
  color: string;
  cap: string;
  label: string;
  ink: string;
  /** See-through glass, and the colour of what is inside. */
  glass?: boolean;
  liquid?: string;
  /** A .glb pack. When set it is shown instead of the drawing. */
  model?: { src: string; yaw?: number; height?: number; tilt?: number };
  /** Leave out while the price is not set: the store then says it is on request. */
  price?: number;
  compareAt?: number;
  sizes: string[];
  /** Leave both out until the product has real ratings. */
  rating?: number;
  reviews?: number;
  /** Marks the ratings and reviews as made up; the reviews page says so. */
  sampleRating?: boolean;
  /** Written reviews, opened by clicking the rating. */
  testimonials?: Review[];
  tagline: string;
  description: string;
  benefits: string[];
  ingredients: string;
  howTo: string;
};

export const DEFAULT_PRODUCTS: Product[] = [
  {
    id: "barrier-cream", kind: "jar", name: "Barrier Restore Cream", short: "Barrier Restore", sub: "Cream", category: "Moisturizer",
    color: "#f3f1ec", cap: "#f6f5f1", label: "#f3f1ec", ink: "#1a1a1a", price: 29, sizes: ["50 ml", "100 ml"], rating: 4.8, reviews: 3284,
    tagline: "A cushiony cream for a stronger skin barrier.",
    description: "A rich but weightless moisturizer with ceramides, cholesterol and fatty acids in skin-identical ratios, so a compromised barrier recovers and stays calm.",
    benefits: ["Ceramide complex 3%", "Fragrance free", "For dry and sensitive skin"],
    ingredients: "Aqua, Squalane, Glycerin, Ceramide NP, Ceramide AP, Cholesterol, Phytosphingosine, Panthenol, Niacinamide.",
    howTo: "Warm a small amount between fingertips and press into clean skin, morning and night.",
  },
  {
    id: "niacinamide", kind: "dropper", name: "Niacinamide 10% + Zinc 1%", short: "Niacinamide", sub: "10% + Zinc 1%", category: "Serum",
    color: "#e9eef0", cap: "#f7f7f5", label: "#ffffff", ink: "#111111", glass: true, liquid: "#f4efe2", price: 12, sizes: ["30 ml", "60 ml"], rating: 4.6, reviews: 18420,
    tagline: "A high-strength serum for blemishes and shine.",
    description: "A water-based serum that visibly reduces blemishes and congestion, balances oil and refines the look of pores with 10% niacinamide and 1% zinc PCA.",
    benefits: ["Reduces the look of pores", "Balances oil", "Vegan, cruelty free"],
    ingredients: "Aqua, Niacinamide, Pentylene Glycol, Zinc PCA, Dimethyl Isosorbide, Tamarindus Indica Seed Gum.",
    howTo: "Apply a few drops to the face morning and evening before heavier creams.",
  },
  {
    id: "mineral-spf", kind: "tube", name: "Mineral UV Filters SPF 30", short: "Mineral UV Filters", sub: "SPF 30 with antioxidants", category: "Sunscreen",
    color: "#f6f6f3", cap: "#efeee9", label: "#f6f6f3", ink: "#111111", price: 14, sizes: ["50 ml"], rating: 4.4, reviews: 2150,
    tagline: "Broad-spectrum mineral protection, no white cast.",
    description: "A lightweight mineral sunscreen with zinc oxide and titanium dioxide, plus antioxidants to help defend against daily stressors. Sheer on all skin tones.",
    benefits: ["SPF 30 broad spectrum", "Mineral filters only", "Wears well under makeup"],
    ingredients: "Aqua, Zinc Oxide, Titanium Dioxide, Caprylic Triglyceride, Tocopherol, Squalane, Glycerin.",
    howTo: "Apply generously as the last step of your morning routine. Reapply every two hours in sun.",
  },
  {
    id: "glazing-milk", kind: "pump", name: "Glazing Milk", short: "glazing milk", sub: "ceramide essence", category: "Essence",
    color: "#ebe3d9", cap: "#e6ddd2", label: "#ebe3d9", ink: "#6b5a4c", price: 30, sizes: ["150 ml"], rating: 4.7, reviews: 5210,
    tagline: "A milky essence that preps skin for glow.",
    description: "A silky, milky essence with ceramides and peptides that softens and hydrates as the first step, leaving skin plump and glazed.",
    benefits: ["Ceramides and peptides", "Lightweight milk texture", "Layers under everything"],
    ingredients: "Aqua, Glycerin, Ceramide NP, Palmitoyl Tripeptide-1, Beta Glucan, Squalane, Panthenol.",
    howTo: "Pump into palms and press over clean skin before serum and moisturizer.",
  },
  {
    id: "hyaluronic", kind: "dropper", name: "Hyaluronic Acid 2% + B5", short: "Hyaluronic Acid", sub: "2% + B5", category: "Serum",
    color: "#e9eef0", cap: "#f7f7f5", label: "#ffffff", ink: "#111111", glass: true, liquid: "#eef3f6", price: 11, sizes: ["30 ml", "60 ml"], rating: 4.6, reviews: 21870,
    tagline: "Multi-depth hydration with vitamin B5.",
    description: "Low, medium and high molecular weight hyaluronic acid with vitamin B5 for hydration at every layer of the skin, leaving it plump and smooth.",
    benefits: ["Three weights of HA", "Oil free", "Suits all skin types"],
    ingredients: "Aqua, Sodium Hyaluronate, Pentylene Glycol, Propanediol, Sodium Hyaluronate Crosspolymer, Panthenol.",
    howTo: "Apply a few drops to damp skin morning and evening, then seal with moisturizer.",
  },
  {
    id: "invisible-spf", kind: "pump", name: "Invisible Fluid SPF 50", short: "Invisible Fluid", sub: "SPF 50 PA++++", category: "Sunscreen",
    color: "#f1ede6", cap: "#2b2b2b", label: "#f1ede6", ink: "#3c342d", price: 24, sizes: ["50 ml", "100 ml"], rating: 4.7, reviews: 1608,
    tagline: "A weightless daily fluid with high protection.",
    description: "A clear-finish chemical sunscreen fluid with SPF 50 that disappears into skin, never pills and doubles as a hydrating primer.",
    benefits: ["SPF 50 PA++++", "Invisible finish", "Water resistant 40 min"],
    ingredients: "Aqua, Homosalate, Ethylhexyl Salicylate, Bis-Ethylhexyloxyphenol Methoxyphenyl Triazine, Glycerin, Niacinamide.",
    howTo: "Apply two finger lengths to face and neck each morning. Reapply after swimming or sweating.",
  },
  {
    id: "lip-treatment", kind: "lip", name: "Peptide Lip Treatment", short: "peptide lip", sub: "treatment", category: "Lip care",
    color: "#e7c3bb", cap: "#e7c3bb", label: "#e7c3bb", ink: "#7d4740", price: 18, sizes: ["10 ml"], rating: 4.8, reviews: 9420,
    tagline: "A glossy, cushiony balm with peptides.",
    description: "A thick, high-shine treatment with peptides and shea that smooths and plumps the look of lips, with a sheer wash of colour.",
    benefits: ["Peptide complex", "Glossy, non-sticky finish", "Sheer ribbon tint"],
    ingredients: "Polybutene, Shea Butter, Palmitoyl Tripeptide-1, Babassu Oil, Cupuacu Butter, Tocopherol.",
    howTo: "Apply to bare lips or over liner. Reapply whenever you like.",
  },
  {
    id: "squalane-cleanser", kind: "tube", name: "Squalane Cleanser", short: "Squalane", sub: "Cleanser", category: "Cleanser",
    color: "#f6f6f3", cap: "#f6f6f3", label: "#f6f6f3", ink: "#111111", price: 10, sizes: ["50 ml", "150 ml"], rating: 4.7, reviews: 12040,
    tagline: "A balm-to-oil cleanser that lifts makeup.",
    description: "A gentle balm that melts into an oil as you massage, dissolving makeup and sunscreen without leaving skin tight or dry.",
    benefits: ["Removes makeup", "Never stripping", "Rinses clean"],
    ingredients: "Squalane, Aqua, Coco-Caprylate/Caprate, Glycerin, Sucrose Stearate, Ethyl Macadamiate.",
    howTo: "Massage onto dry skin, add water to emulsify, then rinse.",
  },
  {
    id: "malt-shampoo", kind: "bottle", name: "Malt & Hops Volumising Shampoo", short: "Malt & Hops", sub: "Volumising shampoo", category: "Hair care",
    color: "#7a3f14", cap: "#141414", label: "#f6f2ea", ink: "#111111", glass: true, liquid: "#b8752a", price: 18, compareAt: 22, sizes: ["250 ml", "500 ml"], rating: 4.6, reviews: 611,
    tagline: "Brewed for body and shine.",
    description: "Made with brewer's hops, malt protein and biotin, this lather lifts flat hair at the root and leaves a glassy shine from root to tip.",
    benefits: ["Volume at the root", "Sulfate free", "Colour safe"],
    ingredients: "Aqua, Humulus Lupulus Extract, Hydrolyzed Barley Protein, Coco-Glucoside, Biotin, Citric Acid.",
    howTo: "Massage into wet hair, leave for one minute, rinse. Follow with conditioner.",
  },
  {
    id: "glycolic-toner", kind: "bottle", name: "Glycolic Acid 7% Toning Solution", short: "Glycolic Acid 7%", sub: "Toning solution", category: "Exfoliant",
    color: "#e8eef0", cap: "#f4f4f1", label: "#ffffff", ink: "#111111", glass: true, liquid: "#f2e9ee", price: 13, sizes: ["100 ml", "240 ml"], rating: 4.5, reviews: 15530,
    tagline: "Exfoliates for brighter, smoother skin.",
    description: "A 7% glycolic acid toner with amino acids, aloe and ginseng that gently resurfaces for improved radiance and a more even texture.",
    benefits: ["7% glycolic acid", "Improves radiance", "Use in the evening"],
    ingredients: "Aqua, Glycolic Acid, Rosa Damascena Flower Water, Aloe Barbadensis Leaf Water, Panax Ginseng Root Extract.",
    howTo: "Sweep over the face with a cotton pad in the evening. Use sunscreen the next day.",
  },
  {
    id: "barrier-butter", kind: "jar", name: "Barrier Butter Night Cream", short: "barrier butter", sub: "night cream", category: "Night cream",
    color: "#e8dbd1", cap: "#e8dbd1", label: "#e8dbd1", ink: "#6b4f44", price: 28, sizes: ["50 ml"], rating: 4.8, reviews: 2710,
    tagline: "A buttery overnight cream for soft mornings.",
    description: "A dense, cocooning night cream with shea, peptides and bakuchiol that restores moisture and smooths the look of fine lines while you sleep.",
    benefits: ["Bakuchiol and peptides", "Rich, non-greasy", "Barrier repair overnight"],
    ingredients: "Aqua, Shea Butter, Squalane, Bakuchiol, Palmitoyl Tripeptide-1, Ceramide NP, Cholesterol.",
    howTo: "Apply as the last step of your evening routine.",
  },
  {
    id: "no1-parfum", kind: "perfume", name: "No. 1 Eau de Parfum", short: "No. 1", sub: "Eau de parfum", category: "Fragrance",
    color: "#eeece8", cap: "#151515", label: "#eeece8", ink: "#1a1a1a", glass: true, liquid: "#f1e2cd", price: 68, sizes: ["50 ml", "100 ml"], rating: 4.9, reviews: 812,
    tagline: "Skin musk, white tea and a little fig.",
    description: "A quiet, close-to-skin scent that smells like freshly washed skin, warmed with musk and lifted with white tea and green fig.",
    benefits: ["8 hour wear", "Vegan formula", "Refillable bottle"],
    ingredients: "Alcohol Denat., Parfum, Aqua, Ambrettolide, Iso E Super, Fig Leaf Absolute.",
    howTo: "Spray once on the wrist and once on the neck. Layer for more.",
  },
];

// ---------- colour ----------

type RGB = [number, number, number];
const hexRgb = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mixRgb = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: RGB, k = 1, a = 1) => `rgba(${[0, 1, 2].map((i) => Math.round(Math.min(255, Math.max(0, c[i] * k)))).join(",")},${a})`;
const WHITE: RGB = [255, 255, 255];
const lum = (c: RGB) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;

// ---------- packaging (viewBox 200 x 300, everything stands on y = 286) ----------

type Box = { x: number; y: number; w: number; h: number };
type Shape = {
  body: string;
  box: Box;
  /** Where the print sits. `paper` puts it on a paper label instead of straight on the pack. */
  print: Box & { paper?: boolean };
  /** Liquid top for see-through packs. */
  fill?: number;
  /** Dip tube for see-through pumps and mists. */
  tube?: boolean;
  cap: (id: string) => ReactNode;
};

const rr = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`;

// knurled grip: fine vertical ridges across a cap
const ridges = (x: number, y: number, w: number, h: number, step = 2.6) =>
  Array.from({ length: Math.floor(w / step) }, (_, i) => (
    <line key={i} x1={x + 1 + i * step} y1={y + 1.5} x2={x + 1 + i * step} y2={y + h - 1.5} stroke="#000" strokeOpacity={i % 2 ? 0.14 : 0.06} strokeWidth="1" />
  ));

const SHAPES: Record<Kind, Shape> = {
  jar: {
    body: "M42 208 H158 Q162 208 162 214 V276 Q162 286 150 286 H50 Q38 286 38 276 V214 Q38 208 42 208 Z",
    box: { x: 38, y: 208, w: 124, h: 78 },
    print: { x: 38, y: 226, w: 124, h: 46 },
    cap: (id) => (
      <>
        <path d={rr(36, 172, 128, 38, 6)} fill={`url(#${id}-cap)`} />
        <g>{ridges(36, 178, 128, 30, 2.2)}</g>
        <path d={rr(36, 172, 128, 38, 6)} fill={`url(#${id}-capv)`} />
        <path d="M42 173.2 H158" stroke="#fff" strokeOpacity="0.7" strokeWidth="1.2" />
        <rect x="38" y="208" width="124" height="3" fill="#000" opacity="0.22" />
      </>
    ),
  },
  tube: {
    body: "M80 250 L67 74 Q66 60 74 58 L126 58 Q134 60 133 74 L120 250 Z",
    box: { x: 66, y: 58, w: 68, h: 192 },
    print: { x: 66, y: 104, w: 68, h: 110 },
    cap: (id) => (
      <>
        {/* flat, crimped end with its sealing teeth */}
        <path d={`M62 40 H138 V58 H62 Z`} fill={`url(#${id}-body)`} />
        <path d={`M62 40 ${Array.from({ length: 19 }, (_, i) => `L${64 + i * 4} ${i % 2 ? 40 : 37.5}`).join(" ")} L138 40`} fill={`url(#${id}-body)`} />
        {Array.from({ length: 18 }, (_, i) => (
          <line key={i} x1={64 + i * 4.1} y1="42" x2={64 + i * 4.1} y2="56" stroke="#000" strokeOpacity="0.09" />
        ))}
        <text x="132" y="53" fontSize="3.4" textAnchor="end" fill="#000" fillOpacity="0.35">L2611 EXP 06/28</text>
        <path d={rr(73, 248, 54, 38, 7)} fill={`url(#${id}-cap)`} />
        <g>{ridges(73, 256, 54, 28, 2.4)}</g>
        <path d={rr(73, 248, 54, 38, 7)} fill={`url(#${id}-capv)`} />
        <path d="M75 251 H125" stroke="#000" strokeOpacity="0.2" />
      </>
    ),
  },
  pump: {
    body: "M58 136 Q58 110 84 108 L116 108 Q142 110 142 136 L142 272 Q142 286 128 286 L72 286 Q58 286 58 272 Z",
    box: { x: 58, y: 108, w: 84, h: 178 },
    print: { x: 58, y: 160, w: 84, h: 90 },
    tube: true,
    fill: 132,
    cap: (id) => (
      <>
        <rect x="95.5" y="60" width="9" height="32" fill={`url(#${id}-cap)`} />
        <path d="M82 50 H126 Q132 50 132 55 V64 H78 V55 Q78 50 82 50 Z" fill={`url(#${id}-cap)`} />
        <path d="M126 53 H153 Q157 53 157 56.5 V60 H126 Z" fill={`url(#${id}-cap)`} />
        <path d="M80 51.5 H128" stroke="#fff" strokeOpacity="0.7" />
        <path d={rr(80, 88, 40, 22, 3)} fill={`url(#${id}-cap)`} />
        <g>{ridges(80, 88, 40, 22, 2.2)}</g>
        <path d={rr(80, 88, 40, 22, 3)} fill={`url(#${id}-capv)`} />
      </>
    ),
  },
  dropper: {
    body: "M64 170 Q64 152 86 150 L86 140 L114 140 L114 150 Q136 152 136 170 L136 272 Q136 286 122 286 L78 286 Q64 286 64 272 Z",
    box: { x: 64, y: 140, w: 72, h: 146 },
    print: { x: 64, y: 192, w: 72, h: 70, paper: true },
    fill: 168,
    cap: (id) => (
      <>
        <path d="M86 118 V86 Q86 62 100 62 Q114 62 114 86 V118 Z" fill={`url(#${id}-bulb)`} />
        <path d="M91 74 Q93 66 100 65" stroke="#fff" strokeOpacity="0.4" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d={rr(80, 114, 40, 28, 3)} fill={`url(#${id}-cap)`} />
        <g>{ridges(80, 114, 40, 28, 2)}</g>
        <path d={rr(80, 114, 40, 28, 3)} fill={`url(#${id}-capv)`} />
      </>
    ),
  },
  perfume: {
    body: "M58 166 H142 Q154 166 156 178 L158 270 Q158 286 142 286 H58 Q42 286 42 270 L44 178 Q46 166 58 166 Z",
    box: { x: 42, y: 166, w: 116, h: 120 },
    print: { x: 66, y: 204, w: 68, h: 44 },
    fill: 178,
    cap: (id) => (
      <>
        <rect x="88" y="150" width="24" height="18" fill={`url(#${id}-cap)`} />
        <path d={rr(70, 96, 60, 56, 4)} fill={`url(#${id}-cap)`} />
        <path d={rr(70, 96, 60, 56, 4)} fill={`url(#${id}-capv)`} />
        <path d="M72 97.5 H128" stroke="#fff" strokeOpacity="0.8" />
      </>
    ),
  },
  mist: {
    body: "M62 154 Q62 130 86 128 L114 128 Q138 130 138 154 L138 272 Q138 286 124 286 L76 286 Q62 286 62 272 Z",
    box: { x: 62, y: 128, w: 76, h: 158 },
    print: { x: 62, y: 178, w: 76, h: 78 },
    tube: true,
    fill: 168,
    cap: (id) => (
      <>
        <path d={rr(82, 110, 36, 22, 3)} fill={`url(#${id}-cap)`} />
        <g>{ridges(82, 110, 36, 22, 2.2)}</g>
        <path d={rr(86, 82, 28, 30, 6)} fill={`url(#${id}-cap)`} />
        <path d={rr(86, 82, 28, 30, 6)} fill={`url(#${id}-capv)`} />
        <circle cx="111" cy="94" r="2.2" fill="#000" opacity="0.45" />
      </>
    ),
  },
  bottle: {
    body: "M62 114 Q62 86 86 82 L114 82 Q138 86 138 114 L141 268 Q141 286 122 286 L78 286 Q59 286 59 268 Z",
    box: { x: 59, y: 82, w: 82, h: 204 },
    print: { x: 59, y: 140, w: 82, h: 100, paper: true },
    fill: 110,
    cap: (id) => (
      <>
        <path d={rr(78, 50, 44, 34, 6)} fill={`url(#${id}-cap)`} />
        <path d={rr(78, 50, 44, 34, 6)} fill={`url(#${id}-capv)`} />
        <path d="M80 63 H120" stroke="#000" strokeOpacity="0.45" />
        <path d="M80 51.5 H120" stroke="#fff" strokeOpacity="0.4" />
      </>
    ),
  },
  lip: {
    body: "M89 250 L85 152 Q85 144 91 143 L109 143 Q115 144 115 152 L111 250 Z",
    box: { x: 85, y: 143, w: 30, h: 107 },
    print: { x: 85, y: 166, w: 30, h: 60 },
    cap: (id) => (
      <>
        <path d={`M83 128 H117 V143 H83 Z`} fill={`url(#${id}-body)`} />
        {Array.from({ length: 8 }, (_, i) => (
          <line key={i} x1={85 + i * 4.2} y1="130" x2={85 + i * 4.2} y2="141" stroke="#000" strokeOpacity="0.08" />
        ))}
        <path d={rr(86, 248, 28, 38, 5)} fill={`url(#${id}-cap)`} />
        <path d={rr(86, 248, 28, 38, 5)} fill={`url(#${id}-capv)`} />
      </>
    ),
  },
  stick: {
    body: rr(81, 224, 38, 62, 4),
    box: { x: 81, y: 224, w: 38, h: 62 },
    print: { x: 81, y: 236, w: 38, h: 38 },
    cap: (id) => (
      <>
        <path d={rr(81, 168, 38, 58, 5)} fill={`url(#${id}-cap)`} />
        <path d={rr(81, 168, 38, 58, 5)} fill={`url(#${id}-capv)`} />
        <rect x="81" y="222" width="38" height="2.5" fill="#000" opacity="0.3" />
      </>
    ),
  },
};

// How tall and wide each pack is (cap included), so small ones can be zoomed to fill the product page.
const EXTENT: Record<Kind, { top: number; w: number }> = {
  jar: { top: 172, w: 128 }, tube: { top: 37, w: 76 }, pump: { top: 50, w: 101 }, dropper: { top: 60, w: 72 },
  perfume: { top: 96, w: 116 }, mist: { top: 80, w: 76 }, bottle: { top: 48, w: 84 }, stick: { top: 166, w: 38 }, lip: { top: 128, w: 34 },
};
const pageZoom = (k: Kind) => Math.min(2.2, 262 / (290 - EXTENT[k].top), 190 / EXTENT[k].w);

// ---------- the product drawing ----------

function ProductArt({ p, spin, pitch, lens, className }: {
  p: Product; spin?: MotionValue<number>; pitch?: MotionValue<number>; lens?: MotionValue<Lens>; className?: string;
}) {
  if (p.model) {
    const { src, yaw, height, tilt } = p.model;
    return <ProductModel src={src} yaw={yaw} height={height} tilt={tilt} spin={spin} pitch={pitch} lens={lens} className={className} />;
  }
  return <ProductDrawing p={p} spin={spin} className={className} />;
}

function ProductDrawing({ p, spin, className }: { p: Product; spin?: MotionValue<number>; className?: string }) {
  const id = "ps" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const s = SHAPES[p.kind];
  const c = hexRgb(p.color);
  const k = hexRgb(p.cap);
  const lab = hexRgb(p.label);
  const a = p.glass ? (lum(c) > 200 ? 0.28 : 0.8) : 1;
  const liq = hexRgb(p.liquid ?? p.color);
  const { print: P, box: B } = s;
  const period = P.w * 2.6; // the print covers the front, then the back of the pack goes by
  const fallback = useMotionValue(0);
  const x = useTransform(spin ?? fallback, (v) => -((((v * period) % period) + period) % period));
  const nameSize = Math.min(10.5, P.w * 0.12, (P.w * 1.12) / p.short.length);
  const subSize = Math.min(7, P.w * 0.08, (P.w * 1.25) / (p.sub ?? "").length);
  const printArt = (dx: number) => (
    <g transform={`translate(${dx} 0)`}>
      {P.paper && <rect x={P.x} y={P.y} width={P.w} height={P.h} fill={css(lab)} />}
      <text x={P.x + P.w / 2} y={P.y + P.h * 0.2} fill={p.ink} fontSize={Math.min(6.5, P.w * 0.075)} fontWeight="600" letterSpacing={Math.min(1.6, P.w * 0.02)} textAnchor="middle">SKASMAN</text>
      <text x={P.x + P.w / 2} y={P.y + P.h * 0.46} fill={p.ink} fontSize={nameSize} fontWeight="500" letterSpacing="-0.15" textAnchor="middle">{p.short}</text>
      {p.sub && <text x={P.x + P.w / 2} y={P.y + P.h * 0.62} fill={p.ink} fontSize={subSize} opacity="0.8" textAnchor="middle">{p.sub}</text>}
      <text x={P.x + P.w / 2} y={P.y + P.h * 0.86} fill={p.ink} opacity="0.6" fontSize={Math.min(5.8, P.w * 0.07)} textAnchor="middle">{p.sizes[0]}</text>
    </g>
  );
  return (
    <svg viewBox="0 0 200 300" className={className} aria-hidden overflow="visible">
      <defs>
        {/* cylinder shading lit by a big softbox from the front left, with a bounce on the right */}
        <linearGradient id={`${id}-body`} x1="0" x2="1">
          <stop offset="0" stopColor={css(c, 0.42, a)} />
          <stop offset="0.06" stopColor={css(c, 0.64, a)} />
          <stop offset="0.1" stopColor={css(c, 0.92, a)} />
          <stop offset="0.16" stopColor={css(mixRgb(c, WHITE, 0.16), 1, a)} />
          <stop offset="0.36" stopColor={css(c, 1.02, a)} />
          <stop offset="0.55" stopColor={css(c, 0.93, a)} />
          <stop offset="0.76" stopColor={css(c, 0.78, a)} />
          <stop offset="0.9" stopColor={css(c, 0.6, a)} />
          <stop offset="0.95" stopColor={css(mixRgb(c, WHITE, 0.14), 0.9, a)} />
          <stop offset="1" stopColor={css(c, 0.5, a)} />
        </linearGradient>
        <linearGradient id={`${id}-cap`} x1="0" x2="1">
          <stop offset="0" stopColor={css(k, 0.4)} />
          <stop offset="0.1" stopColor={css(k, 0.7)} />
          <stop offset="0.22" stopColor={css(mixRgb(k, WHITE, 0.6))} />
          <stop offset="0.3" stopColor={css(k, 1.02)} />
          <stop offset="0.6" stopColor={css(k, 0.86)} />
          <stop offset="0.85" stopColor={css(k, 0.62)} />
          <stop offset="0.93" stopColor={css(mixRgb(k, WHITE, 0.2), 0.9)} />
          <stop offset="1" stopColor={css(k, 0.4)} />
        </linearGradient>
        <linearGradient id={`${id}-capv`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.3" />
          <stop offset="0.2" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.16" />
        </linearGradient>
        <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.14" />
          <stop offset="0.18" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.86" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.2" />
        </linearGradient>
        <linearGradient id={`${id}-wrap`} x1="0" x2="1">
          <stop offset="0" stopColor={css(c, 0.42)} stopOpacity="1" />
          <stop offset="0.14" stopColor={css(c, 0.42)} stopOpacity="0" />
          <stop offset="0.86" stopColor={css(c, 0.42)} stopOpacity="0" />
          <stop offset="1" stopColor={css(c, 0.42)} stopOpacity="1" />
        </linearGradient>
        <linearGradient id={`${id}-liquid`} x1="0" x2="1">
          <stop offset="0" stopColor={css(liq, 0.7)} />
          <stop offset="0.3" stopColor={css(liq, 1)} />
          <stop offset="0.7" stopColor={css(liq, 0.92)} />
          <stop offset="1" stopColor={css(liq, 0.7)} />
        </linearGradient>
        <filter id={`${id}-soft`} x="-50%" y="-10%" width="200%" height="120%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
        <clipPath id={`${id}-clip`}>
          <path d={s.body} />
        </clipPath>
        <radialGradient id={`${id}-bulb`} cx="0.35" cy="0.25" r="0.9">
          <stop offset="0" stopColor={css(mixRgb(k, WHITE, 0.4))} />
          <stop offset="0.55" stopColor={css(k, 0.9)} />
          <stop offset="1" stopColor={css(k, 0.55)} />
        </radialGradient>
        <radialGradient id={`${id}-floor`}>
          <stop offset="0" stopColor="#000" stopOpacity="0.28" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* contact shadow: a tight dark line where it touches, a soft spread around it */}
      <ellipse cx="100" cy="287" rx={B.w * 0.7} ry="6" fill={`url(#${id}-floor)`} />
      <ellipse cx="100" cy="286.3" rx={B.w * 0.47} ry="1.4" fill="#000" opacity="0.35" />

      <path d={s.body} fill={`url(#${id}-body)`} />
      <g clipPath={`url(#${id}-clip)`}>
        {p.glass && s.fill !== undefined && (
          <>
            <rect x={B.x + 3} y={s.fill} width={B.w - 6} height={286 - s.fill - 9} fill={`url(#${id}-liquid)`} opacity="0.75" />
            <rect x={B.x + 3} y={s.fill} width={B.w - 6} height="1.6" fill="#fff" opacity="0.45" />
            {s.tube && <rect x="98.6" y={B.y - 4} width="2.8" height={286 - B.y - 4} fill="#fff" opacity="0.4" />}
            {/* thick glass base */}
            <rect x={B.x} y="274" width={B.w} height="12" fill={css(c, 0.5, 0.55)} />
            <path d={`M${B.x + 6} 275 H${B.x + B.w - 6}`} stroke="#fff" strokeOpacity="0.5" strokeWidth="0.8" />
          </>
        )}
        <motion.g style={{ x }}>
          {printArt(0)}
          {printArt(period)}
        </motion.g>
        {/* the print fades into shadow as it curves round the sides */}
        <rect x={B.x} y={P.y - 2} width={B.w} height={P.h + 4} fill={`url(#${id}-wrap)`} opacity="0.5" />
        <rect x={B.x} y={B.y} width={B.w} height={B.h} fill={`url(#${id}-shade)`} />
        {/* softbox reflections: one broad and soft, one crisp, a faint kicker on the right */}
        <rect x={B.x + B.w * 0.07} y={B.y + 4} width={B.w * 0.11} height={B.h - 8} rx="3" fill="#fff" opacity={lum(c) > 200 ? 0.45 : 0.3} filter={`url(#${id}-soft)`} />
        <rect x={B.x + B.w * 0.11} y={B.y + 6} width={B.w * 0.028} height={B.h - 12} rx="1" fill="#fff" opacity="0.85" />
        <rect x={B.x + B.w * 0.86} y={B.y + 8} width={B.w * 0.025} height={B.h - 16} rx="1" fill="#fff" opacity="0.3" />
      </g>
      <path d={s.body} fill="none" stroke={css(c, 0.45, 0.45)} strokeWidth="0.7" />
      {s.cap(id)}
    </svg>
  );
}

// ---------- interface text ----------

const COPY = {
  en: {
    bag: (n: number) => `Bag, ${n} ${n === 1 ? "item" : "items"}`,
    onRequest: "Price on request",
    rows: ["Skincare", "Treatments and fragrance", "Body and lips"],
    noResults: "No products match your search.", clearSearch: "Clear search",
    back: "Shelf", drag: "Drag to turn",
    orbit: "Drag any way to rotate. Scroll or pinch to zoom; two fingers move it.", viewer: "3D view. Arrow keys rotate, plus and minus zoom, 0 resets.",
    views: { front: "Front", side: "Side", back: "Back", top: "Top", bottom: "Bottom" } as Record<ViewName, string>,
    viewsLabel: "Choose a view", zoomIn: "Zoom in", zoomOut: "Zoom out", closeZoom: "Close the zoom", move: { up: "Move up", down: "Move down", left: "Move left", right: "Move right" }, rated: (r: number) => `Rated ${r} out of 5`, ratings: "ratings", sample: "sample",
    size: "Size", less: "Decrease quantity", more: "Increase quantity", add: "Add to Bag", added: "Added to Bag",
    details: "Details", ingredients: "Ingredients", howTo: "How to use",
    fulfilment: [["Delivery", "Free, arrives in 2 to 3 days"], ["Pickup", "Ready today at most stores"]] as [string, string][],
  },
  "pt-BR": {
    bag: (n: number) => `Sacola, ${n} ${n === 1 ? "item" : "itens"}`,
    onRequest: "Preço sob consulta",
    rows: ["Prateleira 1", "Prateleira 2", "Prateleira 3"],
    noResults: "Nenhum produto encontrado.", clearSearch: "Limpar busca",
    back: "Prateleira", drag: "Arraste para girar",
    orbit: "Arraste em qualquer direção para girar. Role ou use dois dedos para aproximar e mover.",
    viewer: "Visualização 3D. As setas giram, mais e menos aproximam, 0 volta ao início.",
    views: { front: "Frente", side: "Lado", back: "Verso", top: "Topo", bottom: "Base" } as Record<ViewName, string>,
    viewsLabel: "Escolher vista", zoomIn: "Aproximar", zoomOut: "Afastar", closeZoom: "Sair do zoom", move: { up: "Mover para cima", down: "Mover para baixo", left: "Mover para a esquerda", right: "Mover para a direita" }, rated: (r: number) => `Nota ${r} de 5`, ratings: "avaliações", sample: "exemplo",
    size: "Tamanho", less: "Diminuir quantidade", more: "Aumentar quantidade", add: "Adicionar à sacola", added: "Adicionado à sacola",
    details: "Detalhes", ingredients: "Ingredientes", howTo: "Modo de usar",
    fulfilment: [] as [string, string][],
  },
};
export type Locale = keyof typeof COPY;
const money = (n: number | undefined, currency: string, locale: Locale) =>
  n === undefined ? COPY[locale].onRequest : currency + n.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** Price of one unit: sizes after the first cost more. */
const priceOf = (p: Product, size: string) => (p.price === undefined ? undefined : p.price * (p.sizes.indexOf(size) > 0 ? 1.7 : 1));
const sameLine = (a: CartLine, b: CartLine) => a.id === b.id && a.size === b.size;

// ---------- component ----------

const FEW = [
  { columns: "grid-cols-1", wall: "max-w-[600px]" },
  { columns: "grid-cols-2", wall: "max-w-[760px]" },
  { columns: "grid-cols-3", wall: "max-w-[920px]" },
  { columns: "grid-cols-4", wall: "max-w-[1080px]" },
];

export type ProductShelfProps = {
  products?: Product[];
  currency?: string;
  /** Wordmark in the top left corner. */
  brand?: string;
  locale?: Locale;
  /** Delivery and pickup lines. Pass [] to hide them. */
  fulfilment?: [string, string][];
  className?: string;
  children?: ReactNode;
  /** Goes under the shelves. It is given the way to open a product. */
  footer?: (openProduct: (id: string) => void) => ReactNode;
  /** Goes above the shelves. It is given the way to scroll down to them. */
  intro?: (toShelves: () => void) => ReactNode;
};

/** Lower case and without accents, so "sabonete" finds "Sabonete" and "serum" finds "Sérum". */
const fold = (text: string) => [...text.normalize("NFD")].filter((ch) => ch.charCodeAt(0) < 0x300 || ch.charCodeAt(0) > 0x36f).join("").toLowerCase();

const SPRING = { type: "spring" as const, bounce: 0, duration: 0.55 };

/**
 * The product flies to the bag: a picture of the pack, as it stands now, rises in an arc, shrinks and lands on the bag.
 * It starts from the pack. On a small screen the pack can be scrolled out of sight by the time the button is
 * reached, and then the picture starts from the button instead.
 * Returns false when there is nothing to fly (a drawn pack, or a zoomed-in model), and the caller carries on at once.
 */
function flyToBag(canvas: HTMLCanvasElement | null | undefined, bag: HTMLElement | null, button: HTMLElement, landed: () => void) {
  // zoomed in, the canvas covers the whole screen: there is no pack to lift
  if (!canvas || !bag || canvas.style.width) return false;
  const pack = canvas.getBoundingClientRect();
  const to = bag.getBoundingClientRect();
  if (!pack.width || !pack.height) return false;
  const shown = Math.min(pack.bottom, window.innerHeight) - Math.max(pack.top, 0);
  const inSight = shown > pack.height * 0.5 && pack.right > 0 && pack.left < window.innerWidth;
  let from = { left: pack.left, top: pack.top, width: pack.width, height: pack.height };
  if (!inSight) {
    const origin = button.getBoundingClientRect();
    const width = 84;
    const height = (width * pack.height) / pack.width;
    from = { left: origin.left + origin.width / 2 - width / 2, top: origin.top + origin.height / 2 - height / 2, width, height };
  }
  const picture = new Image();
  picture.src = canvas.toDataURL();
  picture.alt = "";
  picture.setAttribute("aria-hidden", "true");
  Object.assign(picture.style, {
    position: "fixed", left: from.left + "px", top: from.top + "px", width: from.width + "px", height: from.height + "px",
    zIndex: "60", pointerEvents: "none", transformOrigin: "50% 50%", willChange: "transform, opacity",
    filter: "drop-shadow(0 12px 18px rgba(0,0,0,0.25))",
  });
  document.body.append(picture);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const flight = picture.animate(
    [
      { transform: "translate(0px, 0px) scale(1)", opacity: 1 },
      { transform: `translate(${dx * 0.38}px, ${Math.min(dy * 0.38, 0) - 70}px) scale(0.62)`, opacity: 1, offset: 0.4 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.08)`, opacity: 0.35 },
    ],
    { duration: 820, easing: "cubic-bezier(0.4, 0, 0.7, 0.4)", fill: "forwards" },
  );
  const done = () => {
    picture.remove();
    landed();
  };
  flight.finished.then(done, () => picture.remove());
  return true;
}
const INK = "#111111";

export function ProductShelf({ products = DEFAULT_PRODUCTS, currency = "$", locale = "en", fulfilment, className, children, footer, intro }: ProductShelfProps) {
  const t = COPY[locale];
  // the search and the filters decide which products are on the shelves
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(null as string | null);
  const [sort, setSort] = useState("default" as SortOrder);
  const categories = [...new Set(products.map((p) => p.category))];
  const words = fold(query).split(" ").filter(Boolean);
  const matching = products
    .filter((p) => category === null || p.category === category)
    .filter((p) => {
      const text = fold([p.name, p.short, p.category, p.tagline, ...p.benefits].join(" "));
      return words.every((word) => text.includes(word));
    });
  const visible = sort === "default" ? matching : [...matching].sort((a, b) => ((a.price ?? Infinity) - (b.price ?? Infinity)) * (sort === "asc" ? 1 : -1));
  const clearSearch = () => {
    setQuery("");
    setCategory(null);
    setSort("default");
  };
  // a single row sits in the middle of the wall, with bigger packs and a shelf cut to fit
  const few = visible.length <= FEW.length ? FEW[Math.max(visible.length, 1) - 1] : null;
  // with several shelves, flex rows keep a shorter shelf centred under a full one
  const rowLayout = few ? cn("grid", few.columns) : "flex justify-center";
  const cell = few ? "" : "min-w-0";
  const packWidth = few ? "max-w-[min(280px,38dvh)]" : "max-w-[min(170px,23dvh)]";
  const [openId, setOpenId] = useState(null as string | null);
  const [lines, setLines] = useState([] as CartLine[]);
  const [cartOpen, setCartOpen] = useState(false);
  const [reviewsOpen, setReviewsOpen] = useState(false);
  const [ticket, setTicket] = useState(null as Ticket | null);
  // set by the product page while it is zoomed in: the way out of the zoom
  const [zoomExit, setZoomExit] = useState<(() => void) | null>(null);
  const trackZoom = useCallback((exit: (() => void) | null) => setZoomExit(() => exit), []);
  const bag = lines.reduce((total, line) => total + line.qty, 0);
  const [bump, setBump] = useState(0);
  const bagRef = useRef(null as HTMLButtonElement | null);
  // up to three shelves of four, shared out evenly: five products make shelves of three and two
  const shown = visible.slice(0, 12);
  const perShelf = Math.ceil(shown.length / Math.ceil(shown.length / 4));
  const rows = Array.from({ length: Math.ceil(shown.length / perShelf) || 0 }, (_, i) => shown.slice(i * perShelf, (i + 1) * perShelf));
  // every pack gets the same share of the fullest shelf, so phones are not left with spare width
  const cellStyle = few ? undefined : { flexBasis: `${100 / perShelf}%` };
  const open = products.find((p) => p.id === openId) ?? null;

  const toShelves = useCallback(() => document.getElementById("vitrine")?.scrollIntoView({ behavior: "smooth", block: "start" }), []);
  const searching = query !== "" || category !== null || sort !== "default";
  useEffect(() => {
    if (searching) document.getElementById("vitrine")?.scrollIntoView({ block: "start" });
  }, [searching, query, category, sort]);

  // history.back() is not immediate: this stops a second press from leaving the site
  const closing = useRef(false);

  const openProduct = (id: string) => {
    window.history.pushState({ product: id }, "");
    setOpenId(id);
  };
  const closeProduct = useCallback(() => {
    if (closing.current) return;
    if (!window.history.state?.product) return setOpenId(null);
    closing.current = true;
    window.history.back(); // the popstate listener closes the page
  }, []);
  // the reviews open over a product page, with a history entry of their own
  const openReviews = () => {
    if (reviewsOpen) return;
    window.history.pushState({ ...window.history.state, reviews: true }, "");
    setReviewsOpen(true);
  };
  const closeReviews = useCallback(() => {
    if (closing.current) return;
    if (!window.history.state?.reviews) return setReviewsOpen(false);
    closing.current = true;
    window.history.back();
  }, []);
  // no payments here: buying only takes the lines out of the bag and shows a demo ticket over it
  const buy = (bought: CartEntry[]) => {
    if (ticket || bought.length === 0) return;
    const now = new Date();
    window.history.pushState({ ...window.history.state, ticket: true }, "");
    setTicket({
      id: String(now.getTime()),
      amount: bought.reduce((total, e) => total + (e.unitPrice ?? 0) * e.qty, 0),
      items: bought.reduce((total, e) => total + e.qty, 0),
      issuedAt: now,
    });
    setLines((all) => all.filter((line) => !bought.some((e) => sameLine(e, line))));
  };
  const closeTicket = useCallback(() => {
    if (closing.current) return;
    if (!window.history.state?.ticket) return setTicket(null);
    closing.current = true;
    window.history.back();
  }, []);
  // the bag opens over the shelf or a product page, and going back returns there
  const openCart = () => {
    if (cartOpen) return;
    window.history.pushState({ ...window.history.state, cart: true }, "");
    setCartOpen(true);
  };
  const closeCart = useCallback(() => {
    if (closing.current) return;
    if (!window.history.state?.cart) return setCartOpen(false);
    closing.current = true;
    window.history.back();
  }, []);

  useEffect(() => {
    // a reload keeps the entry of a product that is no longer open
    if (window.history.state?.product || window.history.state?.cart || window.history.state?.reviews || window.history.state?.ticket) window.history.replaceState(null, "");
    const onPop = (e: PopStateEvent) => {
      closing.current = false;
      setOpenId(e.state?.product ?? null);
      setCartOpen(!!e.state?.cart);
      setReviewsOpen(!!e.state?.reviews);
      if (!e.state?.ticket) setTicket(null);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (!openId && !cartOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && (ticket ? closeTicket() : reviewsOpen ? closeReviews() : cartOpen ? closeCart() : closeProduct());
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openId, cartOpen, reviewsOpen, ticket, closeProduct, closeCart, closeReviews, closeTicket]);

  const addToBag = (id: string, size: string, qty: number) => {
    const added: CartLine = { id, size, qty: Math.min(MAX_QUANTITY, qty) };
    setLines((all) => all.some((line) => sameLine(line, added))
      ? all.map((line) => (sameLine(line, added) ? { ...line, qty: Math.min(MAX_QUANTITY, line.qty + qty) } : line))
      : [...all, added]);
    setBump((n) => n + 1);
  };
  const entries: CartEntry[] = lines.flatMap((line) => {
    const product = products.find((p) => p.id === line.id);
    return product ? [{ ...line, product, unitPrice: priceOf(product, line.size) }] : [];
  });

  return (
    <div
      className={cn("store-wall relative min-h-dvh w-full overflow-x-hidden font-sans text-[#111] antialiased", className)}
    >
      <GlassSearch
        query={query}
        onQueryChange={setQuery}
        categories={categories}
        category={category}
        onCategoryChange={setCategory}
        sort={sort}
        onSortChange={setSort}
        count={visible.length}
        total={products.length}
        locale={locale}
        hidden={!!open}
      />
      <button
        ref={bagRef}
        type="button"
        aria-label={zoomExit ? t.closeZoom : t.bag(bag)}
        onClick={zoomExit ? zoomExit : openCart}
        className={cn(
          "fixed top-4 z-30 grid size-11 cursor-pointer place-items-center text-[#111111] transition-[transform,opacity] duration-100 hover:opacity-60 active:scale-[0.94] focus-visible:outline-2 focus-visible:outline-[#111111]",
          // on a product page the bag has a glass circle of its own; otherwise it sits in the search's capsule
          open
            ? "right-4 glass rounded-full"
            : "right-4 md:right-auto md:left-[calc(50%_+_min(220px,_(100vw_-_520px)_/_2))]",
        )}
      >
        {zoomExit ? <X className="size-[19px]" strokeWidth={1.8} aria-hidden /> : <ShoppingBag className="size-[19px]" strokeWidth={1.8} />}
        {bag > 0 && !zoomExit && (
          <motion.span
            key={bump}
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={SPRING}
            className="absolute -top-1.5 -right-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-[9px] bg-[#111111] px-1 text-[11px] font-semibold text-white tabular-nums"
          >
            {bag}
          </motion.span>
        )}
      </button>

      <MotionConfig reducedMotion="user">
      <LayoutGroup>
        {intro?.(toShelves)}
        <main id="vitrine" className={cn("mx-auto flex w-full scroll-mt-16 flex-col justify-start px-5 pt-6 pb-12", few ? few.wall : "max-w-[920px]")}>

          {shown.length === 0 && (
            <div role="status" className="flex flex-col items-center gap-4 py-24 text-center">
              <p className="text-[17px] text-[#4d5457]">{t.noResults}</p>
              <button type="button" onClick={clearSearch} className="glass glass-dark h-11 cursor-pointer rounded-full px-5 text-[15px] font-medium text-white transition-transform active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]">
                {t.clearSearch}
              </button>
            </div>
          )}

          {rows.map((row, r) => (
            <section key={r} aria-label={t.rows[r]} className="relative mb-14">
              <div className={cn("relative z-10 items-end gap-3 px-3 sm:gap-8 sm:px-8", rowLayout)}>
                {row.map((p) => (
                  <div key={p.id} className={cn("flex flex-col items-center", cell)} style={cellStyle}>
                    {openId === p.id ? (
                      <div className={cn("aspect-[2/3] w-full", packWidth)} />
                    ) : (
                      <motion.button
                        layoutId={`product-${p.id}`}
                        type="button"
                        onClick={() => openProduct(p.id)}
                        aria-label={`${p.name}, ${money(p.price, currency, locale)}`}
                        transition={SPRING}
                        className={cn("group/pack relative aspect-[2/3] w-full cursor-pointer rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[#111111]", packWidth)}
                      >
                        <ProductArt p={p} className="size-full" />
                      </motion.button>
                    )}
                  </div>
                ))}
              </div>
              {/* pulled up so the packs stand in the middle of the shelf's top face */}
              <FloatingShelf className="-mt-[15px] sm:-mt-[22px]" />
              <div className={cn("relative mt-8 gap-3 px-3 sm:gap-8 sm:px-8", rowLayout)}>
                {row.map((p) => (
                  <div key={p.id} className={cn("text-center", cell)} style={cellStyle}>
                    <div className="text-[13px] leading-tight font-medium sm:text-[14px]">{p.short}</div>
                    <div className="mt-0.5 text-[12px] text-[#4d5457] tabular-nums sm:text-[13px]">{money(p.price, currency, locale)}</div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </main>
        {footer?.(openProduct)}

        <AnimatePresence>
          {open && <ProductPage key={open.id} p={open} currency={currency} locale={locale} fulfilment={fulfilment ?? t.fulfilment} onClose={closeProduct} onReviews={openReviews} onAdd={(size, qty) => addToBag(open.id, size, qty)} bagRef={bagRef} onZoom={trackZoom} />}
        </AnimatePresence>

        <AnimatePresence>
          {reviewsOpen && open?.testimonials && (
            <ReviewsView reviews={open.testimonials} productName={open.name} sample={open.sampleRating} locale={locale} onClose={closeReviews} />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {ticket && <PaymentTicket ticket={ticket} locale={locale} formatPrice={(value) => money(value, currency, locale)} onClose={closeTicket} />}
        </AnimatePresence>

        <AnimatePresence>
          {cartOpen && (
            <CartView
              entries={entries}
              locale={locale}
              formatPrice={(value) => money(value, currency, locale)}
              renderMedia={(p) => <ProductArt p={p} className="aspect-[2/3] h-full" />}
              onChange={(target, changes) => setLines((all) => all.map((line) => (sameLine(line, target) ? { ...line, ...changes } : line)))}
              onRemove={(target) => setLines((all) => all.filter((line) => !sameLine(line, target)))}
              onBuy={buy}
              onClose={closeCart}
            />
          )}
        </AnimatePresence>
      </LayoutGroup>
      </MotionConfig>
      {children}
    </div>
  );
}

/**
 * Four arrows to move around a zoomed-in pack. A press moves the view a little, and holding repeats it.
 */
function PanPad({ onPan, labels, className }: { onPan: (dx: number, dy: number) => void; labels: { up: string; down: string; left: string; right: string }; className?: string }) {
  const timer = useRef(0);
  const stop = () => window.clearInterval(timer.current);
  useEffect(() => stop, []);
  const press = (dx: number, dy: number) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      onPan(dx, dy);
      stop();
      timer.current = window.setInterval(() => onPan(dx, dy), 60);
    },
    onPointerUp: stop,
    onPointerCancel: stop,
    // a key press, which has no pointer
    onClick: (e: { detail: number }) => e.detail === 0 && onPan(dx, dy),
  });
  const button = "glass grid size-10 touch-none place-items-center rounded-full text-[#111111] transition-transform active:scale-[0.92] focus-visible:outline-2 focus-visible:outline-[#111111]";
  return (
    <div className={cn("grid grid-cols-3 grid-rows-3 gap-1", className)}>
      <button type="button" aria-label={labels.up} className={cn(button, "col-start-2 row-start-1")} {...press(0, -0.06)}><ChevronUp className="size-5" /></button>
      <button type="button" aria-label={labels.left} className={cn(button, "col-start-1 row-start-2")} {...press(-0.06, 0)}><ChevronLeft className="size-5" /></button>
      <button type="button" aria-label={labels.right} className={cn(button, "col-start-3 row-start-2")} {...press(0.06, 0)}><ChevronRight className="size-5" /></button>
      <button type="button" aria-label={labels.down} className={cn(button, "col-start-2 row-start-3")} {...press(0, 0.06)}><ChevronDown className="size-5" /></button>
    </div>
  );
}

/** Five stars, filled as far as the rating goes, so 4.6 does not look like 5. */
function Stars({ value, label }: { value: number; label: string }) {
  const row = (fill: string) => [0, 1, 2, 3, 4].map((i) => <Star key={i} className="size-[15px] shrink-0" fill={fill} strokeWidth={1.4} />);
  return (
    <span className="relative inline-flex text-[#111111]" role="img" aria-label={label}>
      {row("transparent")}
      <span className="absolute inset-y-0 left-0 flex overflow-hidden" style={{ width: `${(value / 5) * 100}%` }}>{row(INK)}</span>
    </span>
  );
}

function ProductPage({ p, currency, locale, fulfilment, onClose, onReviews, onAdd, bagRef, onZoom }: {
  p: Product; currency: string; locale: Locale; fulfilment: [string, string][]; onClose: () => void; onReviews: () => void; onAdd: (size: string, qty: number) => void; bagRef: RefObject<HTMLButtonElement | null>;
  /** Tells the page whether the pack is zoomed in, and gives the way out of the zoom. Null when it is not zoomed. */
  onZoom: (exit: (() => void) | null) => void;
}) {
  const t = COPY[locale];
  const reduce = useReducedMotion();
  const spin = useMotionValue(0);
  const focusY = useCallback(
    () => (p.model ? packCentre(p.model.src, p.model.yaw, p.model.height, p.model.tilt) : 0.5),
    [p.model],
  );
  const orbit = useOrbit(spin, { reduceMotion: !!reduce, autoRotate: !!p.model, restPitch: p.model?.tilt, focusY });
  // closing while zoomed in: shrink back first, so the full-screen view does not cover the way out
  const present = useIsPresent();
  const { lens } = orbit;
  useEffect(() => {
    if (!present) lens.set(NO_ZOOM);
  }, [present, lens]);
  // zoomed in, the bag button in the corner turns into a close button
  const zoomed = orbit.canZoomOut;
  useEffect(() => {
    if (!zoomed) return;
    onZoom(() => lens.set(NO_ZOOM));
    return () => onZoom(null);
  }, [zoomed, lens, onZoom]);
  const [size, setSize] = useState(p.sizes[0]);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [section, setSection] = useState(COPY[locale].details as string | null);
  const closeRef = useRef(null as HTMLButtonElement | null);
  const drag = useRef(null as { x: number; v: number; samples: { x: number; t: number }[] } | null);

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    if (reduce || p.model) return; // 3D packs keep turning instead, see useOrbit
    // one turn as it arrives, the print wrapping right round
    const c = animate(spin, 1, { duration: 1.1, ease: [0.25, 0.1, 0.25, 1], delay: 0.1 });
    return () => c.stop();
  }, [spin, reduce, p.model]);

  const price = priceOf(p, size);
  const add = (button: HTMLElement) => {
    // the bag takes the product when the picture of it lands, and gives a little bounce
    const landed = () => {
      onAdd(size, qty);
      setAdded(true);
      bagRef.current?.animate([{ transform: "scale(1)" }, { transform: "scale(1.22)" }, { transform: "scale(1)" }], { duration: 360, easing: "ease-out" });
      setTimeout(() => setAdded(false), 1800);
    };
    const pack = button.closest('[role="dialog"]')?.querySelector("canvas");
    if (reduce || !flyToBag(pack, bagRef.current, button, landed)) landed();
  };

  // drag to turn: 1:1 while held, then keep the release speed and settle facing front
  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    spin.stop();
    drag.current = { x: e.clientX, v: spin.get(), samples: [{ x: e.clientX, t: e.timeStamp }] };
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    spin.set(d.v - (e.clientX - d.x) / 380);
    d.samples.push({ x: e.clientX, t: e.timeStamp });
    if (d.samples.length > 5) d.samples.shift();
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const first = d.samples[0];
    const last = d.samples[d.samples.length - 1];
    const vx = last.t > first.t ? ((last.x - first.x) / (last.t - first.t)) * 1000 : 0; // px/s
    const velocity = -vx / 380; // turns/s
    const projected = spin.get() + ((velocity / 1000) * 0.998) / (1 - 0.998); // Apple's momentum projection
    animate(spin, Math.round(projected), { type: "spring", bounce: 0, duration: 0.9, velocity });
  };

  const sections: [string, ReactNode][] = [
    [t.details, <ul key="d" className="list-disc space-y-1 pl-5">{p.benefits.map((b) => <li key={b}>{b}</li>)}</ul>],
    [t.ingredients, <p key="i">{p.ingredients}</p>],
    [t.howTo, <p key="h">{p.howTo}</p>],
  ];

  return (
    <motion.div role="dialog" aria-modal="true" aria-label={p.name} className="fixed inset-0 z-20 overflow-y-auto">
      <motion.div className="store-wall fixed inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} />
      <motion.button
        ref={closeRef}
        type="button"
        aria-label={t.back}
        title={t.back}
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="glass fixed top-4 left-3 z-30 grid size-11 cursor-pointer place-items-center rounded-full text-[#111111] focus-visible:[--glass-opacity:0.45] focus-visible:outline-none"
      >
        <ChevronLeft className="size-[22px]" strokeWidth={2} />
      </motion.button>
      <div className="relative mx-auto grid min-h-full max-w-[1080px] grid-cols-1 items-center gap-8 px-5 pt-20 pb-12 md:grid-cols-[1.05fr_1fr] md:gap-14">
        {/* the product, moved over from the shelf, standing on a white surface */}
        <div className="relative flex flex-col items-center justify-center md:h-[calc(100dvh-7rem)]">
          <motion.div
            layoutId={`product-${p.id}`}
            transition={SPRING}
            className={cn(
              "group/pack relative aspect-[2/3] h-[44vh] cursor-grab touch-none select-none rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[#111111] active:cursor-grabbing md:h-[62vh]",
              // zoomed in, the pack covers the page, but not the view and zoom buttons
              orbit.canZoomOut ? "z-[25]" : "z-10",
            )}
            {...(p.model
              ? { ...orbit.surface, tabIndex: 0, role: "group", "aria-label": t.viewer }
              : { onPointerDown: onDown, onPointerMove: onMove, onPointerUp: onUp, onPointerCancel: onUp })}
          >
            {/* small packs (lip tube, balm, jars) zoom up from where they stand to fill the frame */}
            <motion.div
              className="pointer-events-none size-full"
              style={{ transformOrigin: "50% 96.7%" }}
              initial={{ scale: 1 }}
              animate={{ scale: p.model ? 1 : pageZoom(p.kind) }}
              exit={{ scale: 1 }}
              transition={SPRING}
            >
              <ProductArt p={p} spin={spin} pitch={orbit.pitch} lens={orbit.lens} className="size-full" />
            </motion.div>
          </motion.div>
          <motion.div
            className="w-[86%] -mt-[calc(2.07vh+9px)] md:-mt-[calc(2.9vh+13px)]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <FloatingShelf />
          </motion.div>
          {/* the view and zoom buttons and the hint under them show only while the pack is zoomed in, at the bottom of the screen */}
          {p.model && zoomed && (
            <>
            <motion.div
              {...orbit.region}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="fixed inset-x-0 bottom-5 z-[26] flex flex-col items-center gap-2 px-3"
            >
              <div className="flex flex-wrap items-center justify-center gap-2">
                <div role="group" aria-label={t.viewsLabel} className="glass flex rounded-full p-1">
                  {(Object.keys(t.views) as ViewName[]).map((name) => (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={orbit.view === name}
                      onClick={() => orbit.show(name, true)}
                      className="rounded-full px-3 py-1.5 text-[13px] transition-colors hover:bg-white/50 focus-visible:outline-2 focus-visible:outline-[#111111] aria-pressed:bg-[#060608] aria-pressed:bg-[linear-gradient(180deg,rgb(255_255_255/0.3),rgb(255_255_255/0.06)_47%,transparent_50%)] aria-pressed:text-white aria-pressed:backdrop-blur-md aria-pressed:shadow-[inset_0_0_0_0.75px_rgb(255_255_255/0.3),inset_0_1px_1px_rgb(255_255_255/0.45)]"
                    >
                      {t.views[name]}
                    </button>
                  ))}
                </div>
                <div className="glass flex rounded-full p-1">
                  <button type="button" aria-label={t.zoomOut} onClick={() => orbit.zoomBy(0.8)} disabled={!orbit.canZoomOut} className="grid size-[31.5px] place-items-center rounded-full hover:bg-white/50 focus-visible:outline-2 focus-visible:outline-[#111111] disabled:text-[#a9b4b6] disabled:hover:bg-transparent">
                    <ZoomOut className="size-4" />
                  </button>
                  <button type="button" aria-label={t.zoomIn} onClick={() => orbit.zoomBy(1.25)} disabled={!orbit.canZoomIn} className="grid size-[31.5px] place-items-center rounded-full hover:bg-white/50 focus-visible:outline-2 focus-visible:outline-[#111111] disabled:text-[#a9b4b6] disabled:hover:bg-transparent">
                    <ZoomIn className="size-4" />
                  </button>
                </div>
              </div>
              <p className="max-w-[26rem] px-3 text-center text-[11px] leading-snug text-[#4d5457]">{t.orbit}</p>
            </motion.div>
            <motion.div
              {...orbit.region}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="fixed right-6 bottom-6 z-[26] max-md:hidden"
            >
              <PanPad onPan={orbit.panBy} labels={t.move} />
            </motion.div>
            </>
          )}
          {!p.model && <p className="mt-3 text-center text-[12px] text-[#4d5457]">{t.drag}</p>}
        </div>

        <motion.div
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 24 }}
          transition={{ ...SPRING, delay: 0.05 }}
          className="relative z-20"
        >
          <div className="flex items-center justify-between gap-3 text-[14px] text-[#4d5457]">
            <span>{p.category}</span>
            {p.rating !== undefined && p.reviews !== undefined && (
              <button
                type="button"
                onClick={onReviews}
                disabled={!p.testimonials?.length}
                aria-haspopup="dialog"
                aria-label={`${t.rated(p.rating)}. ${p.reviews.toLocaleString(locale)} ${t.ratings}`}
                className="-my-1 flex min-h-8 items-center gap-x-1.5 text-right tabular-nums focus-visible:outline-2 focus-visible:outline-[#111111] enabled:cursor-pointer enabled:hover:text-[#111111]"
              >
                <Stars value={p.rating} label={t.rated(p.rating)} />
                <span className="font-semibold text-[#111111]" aria-hidden>{p.rating.toLocaleString(locale, { minimumFractionDigits: 1 })}</span>
                <span className={cn(!!p.testimonials?.length && "underline underline-offset-4")} aria-hidden>({p.reviews.toLocaleString(locale)})</span>
                {/* made-up ratings are marked on the published site, so no shopper takes them for real ones */}
                {p.sampleRating && !import.meta.env.DEV && <span aria-hidden>· {t.sample}</span>}
              </button>
            )}
          </div>
          <h2 className="mt-1 text-[clamp(30px,4vw,40px)] leading-[1.08] font-semibold tracking-[-0.022em]">{p.name}</h2>
          <p className="mt-2 text-[19px] leading-snug text-[#4d5457]">{p.tagline}</p>

          <div className="mt-6 flex items-baseline gap-2.5 tabular-nums">
            <span className="text-[24px] font-semibold tracking-[-0.01em]">{money(price, currency, locale)}</span>
            {p.compareAt && p.price && price && <span className="text-[17px] text-[#4d5457] line-through">{money(p.compareAt * (price / p.price), currency, locale)}</span>}
          </div>
          <p className="mt-4 max-w-[54ch] text-[17px] leading-[1.47] tracking-[-0.01em] text-[#111111]/85">{p.description}</p>

          <fieldset className="mt-7">
            <legend className="mb-2.5 text-[17px] font-semibold tracking-[-0.01em]">{t.size}</legend>
            <div className="flex flex-wrap gap-2.5">
              {p.sizes.map((sz, i) => {
                const on = size === sz;
                return (
                  <label
                    key={sz}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-4 rounded-2xl px-4 py-3.5 text-[15px] transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#111111]",
                      on ? "glass [--glass-opacity:0.7]" : "glass hover:[--glass-opacity:0.4]",
                    )}
                  >
                    <input type="radio" name="size" value={sz} checked={on} onChange={() => setSize(sz)} className="sr-only" />
                    <span className={cn("flex items-center gap-2", on ? "font-semibold" : "font-medium")}>
                      <Check className={cn("size-4", !on && "invisible")} strokeWidth={2.4} aria-hidden />
                      {sz}
                    </span>
                    {p.sizes.length > 1 && <span className="text-[#4d5457] tabular-nums">{money(p.price === undefined ? undefined : p.price * (i > 0 ? 1.7 : 1), currency, locale)}</span>}
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="mt-7 flex flex-wrap items-stretch gap-3">
            <div className="glass flex items-center rounded-full">
              <button type="button" aria-label={t.less} onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid h-full w-11 place-items-center rounded-l-full text-[#111111] transition-colors active:bg-black/[0.06] disabled:text-[#a9b4b6]" disabled={qty === 1}>
                <Minus className="size-4" />
              </button>
              <span className="w-7 text-center text-[17px] tabular-nums" aria-live="polite">{qty}</span>
              <button type="button" aria-label={t.more} onClick={() => setQty((q) => Math.min(9, q + 1))} className="grid h-full w-11 place-items-center rounded-r-full text-[#111111] transition-colors active:bg-black/[0.06]">
                <Plus className="size-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={(e) => add(e.currentTarget)}
              className="glass glass-dark flex h-12 min-w-[11rem] flex-1 items-center justify-center gap-2 rounded-full text-[16px] whitespace-nowrap font-medium tracking-[-0.01em] text-white transition-transform duration-100 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
            >
              <ShoppingBag className="size-[18px] shrink-0" strokeWidth={1.8} aria-hidden />
              <span aria-live="polite">{added ? t.added : t.add}</span>
            </button>
          </div>

          {fulfilment.length > 0 && (
            <dl className="mt-6 grid gap-1 text-[14px] leading-snug">
              {fulfilment.map(([term, detail]) => (
                <div key={term} className="flex gap-2"><dt className="font-semibold">{term}:</dt><dd className="text-[#4d5457]">{detail}</dd></div>
              ))}
            </dl>
          )}

          <div className="mt-8 border-t border-[#aab6b8]">
            {sections.map(([title, body]) => {
              const isOpen = section === title;
              return (
                <div key={title} className="border-b border-[#aab6b8]">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setSection(isOpen ? null : title)}
                    className="flex w-full items-center justify-between py-4 text-left text-[17px] font-semibold tracking-[-0.01em] focus-visible:outline-2 focus-visible:outline-[#111111]"
                  >
                    {title}
                    <ChevronDown className={cn("size-[18px] text-[#4d5457] transition-transform duration-300", isOpen && "rotate-180")} />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={SPRING} className="overflow-hidden">
                        <div className="pb-5 text-[15px] leading-relaxed text-[#111111]/80">{body}</div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
