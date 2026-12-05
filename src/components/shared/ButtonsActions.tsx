import Link from "next/link";
import Tooltip from "../ui/tooltip/Tooltip";
import { Eye, Pencil, Trash2 } from "lucide-react";

interface Props {
    editHref?: string;
    editFunction?: () => void;
    viewHref?: string;
    viewTooltip?: string;
    deleteFunction: () => void;
    editTooltip: string;
    deleteTooltip: string;
}

// BOTONES PARA VER, EDITAR Y ELIMINAR EN TABLAS
const ButtonsActions = ({
    editHref,
    editFunction,
    viewHref,
    viewTooltip = 'Ver detalle',
    editTooltip = '',
    deleteTooltip = '',
    deleteFunction,
}: Props) => {

    return (

        <div className="inline-flex items-center rounded-xl border border-gray/15 dark:border-white/10 bg-gray/5 dark:bg-white/3 p-0.5">
            {viewHref && (
                <>
                    <Tooltip content={viewTooltip}>
                        <Link
                            href={viewHref}
                            className="flex size-7 items-center justify-center rounded-lg text-gray hover:text-info hover:bg-info/20 dark:text-gray-light dark:hover:text-info-light dark:hover:bg-info/40 transition-all active:scale-95"
                            aria-label={viewTooltip}
                        >
                            <Eye className="size-3.5" />
                        </Link>
                    </Tooltip>
                    <span className="h-4 w-px bg-gray/15 dark:bg-white/10 mx-0.5" />
                </>
            )}

            <Tooltip content={editTooltip}>
                {typeof editFunction === 'function' ? (
                    <button
                        type="button"
                        onClick={editFunction}
                        className="flex size-7 items-center justify-center rounded-lg text-gray hover:text-brand hover:bg-brand/30 dark:text-gray-light dark:hover:text-brand-light dark:hover:bg-brand/50 transition-all active:scale-95 cursor-pointer"
                        aria-label="Editar"
                    >
                        <Pencil className="size-3.5" />
                    </button>
                ) : (
                    <Link
                        href={editHref || ''}
                        className="flex size-7 items-center justify-center rounded-lg text-gray hover:text-brand hover:bg-brand/30 dark:text-gray-light dark:hover:text-brand-light dark:hover:bg-brand/50 transition-all active:scale-95"
                        aria-label="Editar"
                    >
                        <Pencil className="size-3.5" />
                    </Link>
                )}
            </Tooltip>

            <span className="h-4 w-px bg-gray/15 dark:bg-white/10 mx-0.5" />

            <Tooltip content={deleteTooltip}>
                <button
                    type="button"
                    className="flex size-7 items-center justify-center rounded-lg text-gray hover:text-error hover:bg-error/30 dark:text-gray-light dark:hover:text-error-light dark:hover:bg-error/50 transition-all active:scale-95 cursor-pointer"
                    aria-label="Eliminar"
                    onClick={() => {
                        if (typeof deleteFunction === 'function') {
                            deleteFunction();
                        }
                    }}
                >
                    <Trash2 className="size-3.5" />
                </button>
            </Tooltip>
        </div>
    );
}

export default ButtonsActions;