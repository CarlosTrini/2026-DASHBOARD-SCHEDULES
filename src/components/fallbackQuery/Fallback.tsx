import { RotateCcw } from 'lucide-react';
import Image from 'next/image';
import { ReactNode } from 'react';

interface Props<T = unknown> {
    id: string;
    // STATE BOOLEAN
    isLoading: boolean;
    isError: boolean | Error | null;
    // DATA Y MSG
    data?: T | null;
    errorMsg?: string;
    // CLASES
    loadingClassName?: string;
    errorClassName?: string;
    className?: string;       // ✅ Permite heredar clases flex y altura
    // REACT NODE
    children: ReactNode;
    customLoader?: ReactNode; // ✅ Permite meter el Skeleton o cualquier otro componente que quieras EN LOADDER
    noDataPlaceholder?: ReactNode;
    errorPlaceholder?: ReactNode;
    // FUNCTION
    onRetry?: () => void;     // ✅ Botón opcional para reintentar con TanStack Query o alguna otra función
}

export default function Fallback<T>({
    id,
    children,
    isError,
    isLoading,
    data,
    errorMsg,
    customLoader,
    onRetry,
    loadingClassName = "min-h-20 w-full",
    errorClassName = "min-h-24 w-full p-4",
    noDataPlaceholder,
    errorPlaceholder,

    className = ""
}: Props<T>) {

    // Evalúa si no hay datos de forma segura (sin confundir 0 o false con vacío)
    const isNoData = () => {
        if (data === undefined || data === null) return true;
        if (Array.isArray(data) && data.length === 0) return true;
        if (typeof data === 'object' && Object.keys(data).length === 0) return true;
        return false;
    };


    // RENDERS

    // COMPONENTE DE ERROR (PREFERÍ MANTENERLO INTERNO)
    const ErrorFallback = () => (
        <div className={`w-full flex-1 flex items-center justify-center p-4 sm:p-6 ${errorClassName}`}>
            <div className="w-full max-w-sm sm:max-w-md flex flex-col items-center justify-center text-center p-6 sm:p-8 rounded-2xl border border-gray/15 bg-light-accent dark:border-gray/25 dark:bg-black-light shadow-2xs animate-in fade-in duration-200">
                <figure className="mb-3.5 size-25 sm:size-30 flex items-center justify-center">
                    <Image
                        src="/images/error.webp"
                        alt="Error"
                        className="object-contain size-full select-none pointer-events-none drop-shadow-xs"
                        width={90}
                        height={90}
                        priority
                    />
                </figure>
                <h2 className="text-sm sm:text-base font-semibold text-gray-dark dark:text-light-accent tracking-tight">
                    {errorMsg || "No se pudo cargar la información"}
                </h2>
                {onRetry && (
                    <button
                        type="button"
                        onClick={onRetry}
                        className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-xl text-brand dark:text-brand-light bg-brand/10 hover:bg-brand/15 dark:bg-brand/15 dark:hover:bg-brand/25 transition-colors cursor-pointer"
                    >
                        <RotateCcw className="size-3.5" />

                        Reintentar
                    </button>
                )}
            </div>
        </div>
    );

    return (
        <section id={id} className={`flex-1 min-h-0 flex flex-col ${className}`}>
            {/* 1. ESTADO DE CARGA */}
            {isLoading && !isError && (
                customLoader ? (
                    customLoader
                ) : (
                    <div className={`${loadingClassName} flex items-center justify-center`}>
                        <div className="loader"></div>
                    </div>
                )
            )}

            {/* 2. ESTADO DE ERROR */}
            {!isLoading && isError && (
                errorPlaceholder ?? <ErrorFallback />
            )}

            {/* 3. CON DATOS EXITOSOS */}
            {!isLoading && !isError && !isNoData() && children}

            {/* 4. SIN DATOS / VACÍO */}
            {!isLoading && !isError && isNoData() && noDataPlaceholder}
        </section>
    );
}
