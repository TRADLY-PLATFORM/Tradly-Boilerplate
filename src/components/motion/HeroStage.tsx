/**
 * The hero's moving parts: a headline that rises word by word, and the store's own products floating around it,
 * drifting and shifting with the pointer. Flat colours only. Visitors who ask for less motion see it all still.
 */
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";
import type { Listing } from "@/types/listing.types";

const EASE = [0.16, 1, 0.3, 1] as const;

// Frames of the floating pictures and the confetti behind them: flat, loud colours.
const POPS = ["#ff2e88", "#ffe500", "#00e5a8", "#ff6a00", "#00c2ff", "#ff3b30"];

const SHAPES = [
  "-left-16 -top-16 h-56 w-56 rounded-full",
  "-right-10 top-1/3 h-28 w-28 rounded-3xl",
  "-bottom-20 left-1/4 h-52 w-52 rounded-full",
  "left-[28%] top-[8%] h-8 w-8 rounded-full",
  "right-[27%] bottom-[11%] h-12 w-12 rounded-xl",
  "right-[30%] top-[10%] h-6 w-20 rounded-full",
];

export function HeroTitle({ text, className }: { text: string; className?: string }) {
  const still = useReducedMotion();
  return (
    <h1 className={className} aria-label={text}>
      {text.split(" ").map((word, i) => (
        // The padding keeps descenders from being clipped by the mask.
        <span key={`${word}-${i}`} aria-hidden="true" className="mr-[0.24em] inline-block overflow-hidden pb-[0.12em] align-bottom last:mr-0">
          <motion.span
            className="inline-block"
            initial={still ? false : { y: "115%", rotate: 6 }}
            animate={{ y: 0, rotate: 0 }}
            transition={{ duration: 0.9, delay: 0.15 + i * 0.12, ease: EASE }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </h1>
  );
}

// Where each picture sits, how far it tilts, and how strongly it follows the pointer (nearer ones move more).
const SPOTS = [
  { at: "left-[3%] top-[9%] w-24 md:w-44", tilt: -9, depth: 38 },
  { at: "right-[4%] top-[7%] w-24 md:w-40", tilt: 8, depth: 24 },
  { at: "left-[9%] bottom-[7%] w-20 md:w-36", tilt: 7, depth: 20 },
  { at: "right-[10%] bottom-[9%] w-24 md:w-48", tilt: -6, depth: 46 },
  { at: "hidden lg:block left-[19%] top-[34%] w-28", tilt: 5, depth: 12 },
  { at: "hidden lg:block right-[20%] top-[38%] w-24", tilt: -4, depth: 10 },
];

function Floating({ listing, index, x, y }: { listing: Listing; index: number; x: MotionValue<number>; y: MotionValue<number> }) {
  const still = useReducedMotion();
  const spot = SPOTS[index];
  const moveX = useTransform(x, (value) => value * spot.depth);
  const moveY = useTransform(y, (value) => value * spot.depth);
  return (
    <motion.div className={`absolute ${spot.at}`} style={{ x: moveX, y: moveY }}>
      <motion.div
        initial={still ? false : { opacity: 0, scale: 0.4, rotate: spot.tilt * 4, y: 120 }}
        animate={{ opacity: 1, scale: 1, rotate: spot.tilt, y: 0 }}
        transition={{ duration: 1, delay: 0.35 + index * 0.1, ease: EASE }}
      >
        <motion.div
          animate={still ? undefined : { y: [0, -14, 0] }}
          transition={{ duration: 4.5 + index * 0.6, repeat: Infinity, ease: "easeInOut" }}
          whileHover={{ scale: 1.08 }}
        >
          <Link
            to={`/l/${listing.slug || listing.id}`}
            className="pointer-events-auto block overflow-hidden rounded-2xl p-2 shadow-2xl"
            style={{ backgroundColor: POPS[index % POPS.length] }}
          >
            {listing.images[0] ? (
              <img src={listing.images[0]} alt={listing.title} className="aspect-square w-full rounded-xl object-cover" />
            ) : (
              <span className="flex aspect-square items-center justify-center rounded-xl bg-coffee-secondary/40 p-2 text-center font-display text-xs text-foreground">
                {listing.title}
              </span>
            )}
          </Link>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

export function HeroFloats({ listings }: { listings: Listing[] }) {
  const still = useReducedMotion();
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const x = useSpring(pointerX, { stiffness: 60, damping: 18 });
  const y = useSpring(pointerY, { stiffness: 60, damping: 18 });

  useEffect(() => {
    if (still) return;
    const follow = (event: PointerEvent) => {
      pointerX.set(event.clientX / window.innerWidth - 0.5);
      pointerY.set(event.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener("pointermove", follow);
    return () => window.removeEventListener("pointermove", follow);
  }, [still, pointerX, pointerY]);

  return (
    <div className="pointer-events-none absolute inset-0">
      {SHAPES.map((shape, i) => (
        <motion.span
          key={shape}
          className={`absolute ${shape}`}
          style={{ backgroundColor: POPS[i % POPS.length] }}
          initial={still ? false : { scale: 0 }}
          animate={still ? { scale: 1 } : { scale: 1, y: [0, i % 2 ? 26 : -26, 0], rotate: [0, i % 2 ? -25 : 25, 0] }}
          transition={{
            scale: { duration: 0.8, delay: i * 0.08, ease: EASE },
            default: { duration: 6 + i, repeat: Infinity, ease: "easeInOut" },
          }}
        />
      ))}
      {listings.slice(0, SPOTS.length).map((listing, index) => (
        <Floating key={listing.id} listing={listing} index={index} x={x} y={y} />
      ))}
    </div>
  );
}
