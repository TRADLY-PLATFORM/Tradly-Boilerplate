/**
 * The homepage's two movements: the hero arrives piece by piece, and sections and cards rise in as the visitor
 * scrolls to them. Visitors who ask their device for less motion get the plain page.
 */
import { Children, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

const EASE = [0.2, 0.8, 0.2, 1] as const;

/** Each direct child rises in after the one before it, once, when the page opens. */
export function Entrance({ children, className }: { children: ReactNode; className?: string }) {
  const still = useReducedMotion();
  if (still) return <div className={className}>{children}</div>;
  return (
    <motion.div className={className} initial="hidden" animate="shown" transition={{ staggerChildren: 0.14 }}>
      {Children.map(children, (child) => (
        <motion.div
          variants={{ hidden: { opacity: 0, y: 36 }, shown: { opacity: 1, y: 0 } }}
          transition={{ duration: 0.7, ease: EASE }}
        >
          {child}
        </motion.div>
      ))}
    </motion.div>
  );
}

/** Rises into place the first time it scrolls into view. */
export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const still = useReducedMotion();
  if (still) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/** A product card: rises into view, then lifts under the pointer. */
export function LiftCard({ children }: { children: ReactNode }) {
  const still = useReducedMotion();
  if (still) return <div>{children}</div>;
  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      whileHover={{ y: -8, transition: { duration: 0.2 } }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}
