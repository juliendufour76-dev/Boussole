import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

const NavItemShape = {
  name: '',
  icon: null,
  href: '',
  description: '',
};

/**
 * Navigation circulaire plein écran.
 * Les éléments sont disposés sur un cercle autour d'un bouton de fermeture.
 * Adapté à React Router (useNavigate) au lieu de next/link.
 */
export default function CircularNavigation({ navItems, isOpen, toggleMenu }) {
  const navigate = useNavigate();
  const [hoveredItem, setHoveredItem] = useState(null);

  const handleSelect = (item) => {
    toggleMenu();
    navigate(item.href);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed h-screen w-full flex items-center justify-center bg-background z-[9000]"
        >
          <div
            className="fixed inset-0 bg-black/80 flex items-center justify-center z-[10000]"
            onClick={toggleMenu}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0 }}
              transition={{ duration: 0.4, ease: 'easeInOut' }}
              className="relative aspect-square w-[420px] max-w-screen rounded-full flex items-center justify-center"
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                boxShadow:
                  'inset 2px 2px 2px rgba(255,255,255,0.5), inset -1px -1px 1px rgba(255,255,255,0.3)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={toggleMenu}
                className="absolute aspect-square flex items-center justify-center w-12 h-12 rounded-full bg-white text-black z-10"
              >
                <X className="w-6 h-6" />
              </button>

              {navItems.map((item, index) => {
                const Icon = item.icon;
                const angle = (360 / navItems.length) * index;
                // Rayon réduit pour 2-3 éléments afin de rester dans le cercle.
                const radius = navItems.length <= 3 ? 130 : 150;

                return (
                  <div
                    key={item.name}
                    className="absolute"
                    style={{
                      transform: `rotate(${angle}deg) translate(${radius}px) rotate(-${angle}deg)`,
                    }}
                  >
                    <button
                      onClick={() => handleSelect(item)}
                      className={`flex flex-col items-center justify-center w-28 h-28 aspect-square rounded-full transition-colors duration-200 ${
                        hoveredItem === item.name
                          ? 'bg-white text-black'
                          : 'text-white'
                      }`}
                      onMouseEnter={() => setHoveredItem(item.name)}
                      onMouseLeave={() => setHoveredItem(null)}
                    >
                      <Icon className="w-6 h-6 mb-1" />
                      <span className="text-xs font-semibold leading-tight text-center px-2">
                        {item.name}
                      </span>
                    </button>
                  </div>
                );
              })}
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}