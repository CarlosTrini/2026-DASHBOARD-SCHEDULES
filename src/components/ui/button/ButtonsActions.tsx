import Link from "next/link";
import Tooltip from "../tooltip/Tooltip";
import { Eye, Pencil, Trash2 } from "lucide-react";

interface Props {
    // vista
    viewHref?: string;
    viewTooltip?: string;
    viewFunction?: () => void;
    // edición
    editHref?: string;
    editTooltip?: string;
    editFunction?: () => void;
    // borrado
    deleteTooltip?: string;
    deleteFunction?: () => void;
}

// BOTONES PARA VER, EDITAR Y ELIMINAR EN TABLAS
const ButtonsActions = ({
    viewHref = '',
    viewTooltip = 'Ver detalle',
    viewFunction,

    editHref = '',
    editFunction,
    editTooltip = 'Editar',

    deleteTooltip = 'Eliminar',
    deleteFunction,
}: Props) => {
    const showView = Boolean(viewFunction || viewHref);
    const showEdit = Boolean(editFunction || editHref);
    const showDelete = Boolean(deleteFunction);

    return (
        <div className="inline-flex items-center rounded-lg p-1 border border-gray/15 dark:border-white/10 bg-gray/5 dark:bg-white/3 p-0.5">
            {/* BOTÓN DE VISTA */}
            {showView && (
                <Tooltip content={viewTooltip}>
                    {typeof viewFunction === 'function' ? (
                        <button
                            type="button"
                            onClick={viewFunction}
                            className="flex size-7 items-center justify-center rounded-full text-gray hover:text-info hover:bg-success/30 dark:text-gray-light dark:hover:text-info-light dark:hover:bg-success/50 transition-all active:scale-95 cursor-pointer"
                            aria-label={viewTooltip}
                        >
                            <Eye className="size-3.5" />
                        </button>
                    ) : (
                        <Link
                            href={viewHref}
                            className="flex size-7 items-center justify-center rounded-full text-gray hover:text-info hover:bg-success/30 dark:text-gray-light dark:hover:text-info-light dark:hover:bg-success/50 transition-all active:scale-95"
                            aria-label={viewTooltip}
                        >
                            <Eye className="size-3.5" />
                        </Link>
                    )}
                </Tooltip>
            )}

            {showView && (showEdit || showDelete) && (
                <span className="h-4 w-px bg-gray/15 dark:bg-white/10 mx-0.5" />
            )}

            {/* BOTÓN DE EDICIÓN */}
            {showEdit && (
                <Tooltip content={editTooltip}>
                    {typeof editFunction === 'function' ? (
                        <button
                            type="button"
                            onClick={editFunction}
                            className="flex size-7 items-center justify-center rounded-full text-gray hover:text-brand hover:bg-brand/30 dark:text-gray-light dark:hover:text-brand-light dark:hover:bg-brand/50 transition-all active:scale-95 cursor-pointer"
                            aria-label={editTooltip}
                        >
                            <Pencil className="size-3.5" />
                        </button>
                    ) : (
                        <Link
                            href={editHref}
                            className="flex size-7 items-center justify-center rounded-full text-gray hover:text-brand hover:bg-brand/30 dark:text-gray-light dark:hover:text-brand-light dark:hover:bg-brand/50 transition-all active:scale-95"
                            aria-label={editTooltip}
                        >
                            <Pencil className="size-3.5" />
                        </Link>
                    )}
                </Tooltip>
            )}

            {showEdit && showDelete && (
                <span className="h-4 w-px bg-gray/15 dark:bg-white/10 mx-0.5" />
            )}

            {/* BOTÓN DE ELIMINADO (acción directa sin Link) */}
            {showDelete && (
                <Tooltip content={deleteTooltip}>
                    <button
                        type="button"
                        className="flex size-7 items-center justify-center rounded-full text-gray hover:text-error hover:bg-error/30 dark:text-gray-light dark:hover:text-error-light dark:hover:bg-error/50 transition-all active:scale-95 cursor-pointer"
                        aria-label={deleteTooltip}
                        onClick={deleteFunction}
                    >
                        <Trash2 className="size-3.5" />
                    </button>
                </Tooltip>
            )}
        </div>
    );
}

export default ButtonsActions;