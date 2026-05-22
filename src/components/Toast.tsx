import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface ToastProps {
  message: string;
  isOpen: boolean;
  onClose: () => void;
  isDark?: boolean;
}

export default function Toast({ message, isOpen, onClose, isDark = true }: ToastProps) {
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => onClose(), 3000);
      return () => clearTimeout(timer);
    }
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
          className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl border shadow-xl text-sm font-medium tracking-wide flex items-center gap-3 transition-colors duration-300 ${
            isDark 
              ? "bg-[#121212] border-neutral-800 text-white shadow-black/40" 
              : "bg-white border-neutral-200 text-neutral-950 shadow-neutral-200/50"
          }`}
        >
          <span>✨</span>
          <span>{message}</span>
          <button 
            onClick={onClose} 
            className={`ml-2 text-xs opacity-50 hover:opacity-100 bg-transparent border-0 cursor-pointer ${isDark ? "text-white" : "text-neutral-950"}`}
          >
            ✕
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}