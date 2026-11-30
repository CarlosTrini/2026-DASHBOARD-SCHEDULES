"use client";

import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "@/utils";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode | string;
  className?: string;
  children: React.ReactNode;
  showCloseButton?: boolean;
  isFullscreen?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  children,
  className,
  title,
  showCloseButton = true,
  isFullscreen = false,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }

    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const contentClasses = isFullscreen
    ? "w-full h-full p-6 sm:p-8"
    : "relative w-full max-w-lg rounded-3xl border border-gray/15 dark:border-white/30 bg-light-accent dark:bg-black shadow-2xl p-6 sm:p-7 animate-in fade-in zoom-in-95 duration-200";

  return (
    <div className="modal fixed inset-0 z-99999 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">

      {!isFullscreen && (
        <div
          className="fixed inset-0 h-full w-full bg-black/60 dark:bg-black/80 backdrop-blur-sm transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Contenedor del Modal */}
      <div
        ref={modalRef}
        className={cn(contentClasses, className)}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera con Título y Botón Cerrar integrado */}
        {title ? (
          <header className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-gray/10 dark:border-white/10">
            <div className="text-base sm:text-lg font-bold text-gray-dark dark:text-light-accent tracking-tight">
              {title}
            </div>
            {showCloseButton && (
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 -mr-1 rounded-xl text-gray hover:text-gray-dark hover:bg-gray/10 dark:text-gray-light dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Cerrar modal"
              >
                <X className="size-5" />
              </button>
            )}
          </header>
        ) : (
          /* Si no hay título pero sí botón cerrar, se posiciona en la esquina superior */
          showCloseButton && (
            <button
              type="button"
              onClick={onClose}
              className="absolute top-4 right-4 z-20 p-1.5 rounded-xl text-gray hover:text-gray-dark hover:bg-gray/10 dark:text-gray-light dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Cerrar modal"
            >
              <X className="size-5" />
            </button>
          )
        )}

        {/* Contenido del modal */}
        <div>{children}</div>
      </div>
    </div>
  );
};
