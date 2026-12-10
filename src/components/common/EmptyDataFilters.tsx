// src/components/shared/EmptyDataFilters.tsx
import React from "react";
import Image from "next/image";
import { RotateCcw } from "lucide-react";

interface Props {
    /** Título principal (por defecto: "No se encontraron resultados") */
    message?: string;
    /** Término de búsqueda opcional para mostrar qué falló */
    searchTerm?: string;
    /** Descripción personalizada que reemplaza el texto predeterminado */
    description?: string;
    /** Acción opcional para limpiar la búsqueda o los filtros */
    onReset?: () => void;
    /** Texto del botón de reinicio (por defecto: "Limpiar búsqueda") */
    resetText?: string;
    /** Clases CSS adicionales para ajustar espaciado o altura */
    className?: string;
    /** Ícono personalizado si se desea cambiar el ícono por defecto */
    icon?: React.ReactNode;
}

/**
 * Componente reutilizable y responsivo para estados vacíos por filtros, búsqueda o falta de data.
 * Diseño limpio y minimalista para tablas, tarjetas, listas y modales.
 */
const EmptyDataFilters = ({
    message = "No se encontraron resultados",
    searchTerm,
    description,
    onReset,
    resetText = "Limpiar búsqueda",
    className = "",
    icon,
}: Props) => {
    return (
        <div
            className={`w-full flex-1 min-h-60 flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200 ${className}`}
        >
            <div className="w-full max-w-sm sm:max-w-md flex flex-col items-center justify-center text-center p-6 sm:p-8 rounded-2xl border border-gray/15 bg-light-accent dark:border-gray/25 dark:bg-black-light shadow-2xs">
                {/* Ilustración o ícono personalizado */}
                <div className="mb-3.5 flex items-center justify-center">
                    {icon ? (
                        icon
                    ) : (
                        <Image
                            src="/images/no-results.webp"
                            alt="Sin resultados"
                            width={100}
                            height={100}
                            className="size-20 sm:size-24 object-contain select-none pointer-events-none drop-shadow-xs"
                            priority
                        />
                    )}
                </div>

                {/* Estructura de texto */}
                <div className="space-y-1.5">
                    <h4 className="font-semibold text-sm sm:text-base text-gray-dark dark:text-light-accent tracking-tight">
                        {message}
                    </h4>
                    <p className="text-xs sm:text-sm text-gray dark:text-gray-light/70 leading-relaxed">
                        {description ? (
                            description
                        ) : searchTerm ? (
                            <>
                                No hay coincidencias para{" "}
                                <span className="font-semibold text-gray-dark dark:text-light-accent break-all">
                                    &ldquo;{searchTerm}&rdquo;
                                </span>
                                . Intenta con otro término o ajusta tus filtros.
                            </>
                        ) : (
                            "No hay coincidencias para los filtros aplicados. Intenta ajustar o limpiar tus criterios."
                        )}
                    </p>
                </div>

                {/* Botón opcional para limpiar filtros */}
                {onReset && (
                    <button
                        type="button"
                        onClick={onReset}
                        className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-xl text-brand dark:text-brand-light bg-brand/10 hover:bg-brand/15 dark:bg-brand/15 dark:hover:bg-brand/25 transition-colors cursor-pointer"
                    >
                        <RotateCcw className="size-3.5" />
                        <span>{resetText}</span>
                    </button>
                )}
            </div>
        </div>
    );
};

export default EmptyDataFilters;
