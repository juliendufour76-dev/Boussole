import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

const MotionLink = motion.create(Link);
const MotionButton = motion.create('button');

/**
 * Menu vertical animé : la flèche et le libellé glissent au survol.
 * Adapté à React Router (Link + `to`) au lieu de next/link.
 * Un item avec `onClick` (au lieu de `href`) est rendu sous forme de bouton.
 */
export const MenuVertical = ({ menuItems = [], color = '#f85126', skew = 0, textColor }) => {
  return (
    <div className="flex w-fit flex-col gap-4 px-10">
      {menuItems.map((item, index) => {
        const isButton = typeof item.onClick === 'function';
        const key = `${item.href || item.label}-${index}`;
        return (
          <motion.div
            key={key}
            className="group/nav flex items-center gap-2 cursor-pointer text-foreground"
            initial="initial"
            whileHover="hover"
          >
            <motion.div
              variants={{
                initial: { x: '-100%', opacity: 0 },
                hover: { x: 0, color, opacity: 1 },
              }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="z-0"
            >
              <ArrowRight strokeWidth={3} className="size-10" />
            </motion.div>

            {isButton ? (
              <MotionButton
                type="button"
                onClick={item.onClick}
                variants={{
                  initial: { x: -40, color: textColor || 'inherit' },
                  hover: { x: 0, color, skewX: skew },
                }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                className="font-semibold text-4xl no-underline bg-transparent border-0 p-0 cursor-pointer"
                style={textColor ? { color: textColor } : undefined}
              >
                {item.label}
              </MotionButton>
            ) : (
              <MotionLink
                to={item.href}
                variants={{
                  initial: { x: -40, color: textColor || 'inherit' },
                  hover: { x: 0, color, skewX: skew },
                }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                className="font-semibold text-4xl no-underline"
                style={textColor ? { color: textColor } : undefined}
              >
                {item.label}
              </MotionLink>
            )}
          </motion.div>
        );
      })}
    </div>
  );
};

export default MenuVertical;