'use client';

import React, { useState } from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import {
    Calendar,
    CheckCircle2,
    Clock,
    CreditCard,
    ExternalLink,
    FileText,
    Loader2,
    Pencil,
    Phone,
    PlayCircle,
    Trash2,
    User,
    UserX,
    XCircle,
} from "lucide-react";

import { SchedulesActionService, type ScheduleEnriched } from "../services";
import type { StatusSchedule } from "@/types/systemTypes";
import { ROUTES_LINKS } from "@/utils/constants";
import {
    translatePaymentStatus,
    translateScheduleSource,
    translateStatusSchedule,
} from "@/utils/systemCatalogs";
import { getDateInfo } from "@/utils/dates";

import { Modal } from "@/components/ui/modal";
import Badge from "@/components/ui/badge/Badge";
import Button from "@/components/ui/button/Button";
import Input from "@/components/form/input/InputField";

interface Props {
    schedule: ScheduleEnriched | null;
    onClose: () => void;
    onEdit: (schedule: ScheduleEnriched) => void;
    onSuccessFeedback?: (message: string) => void;
    onErrorFeedback?: (message: string) => void;
}

const STATUS_BADGE_COLOR: Record<
    StatusSchedule,
    "warning" | "info" | "primary" | "success" | "error" | "light"
> = {
    pending: "warning",
    confirmed: "info",
    in_progress: "primary",
    completed: "success",
    cancelled: "error",
    no_show: "error",
    rescheduled: "light",
};

const formatPrice = (price: number, currency: string = "MXN") =>
    new Intl.NumberFormat("es-MX", {
        style: "currency",
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    }).format(price);

const ScheduleDetailModal: React.FC<Props> = ({
    schedule,
    onClose,
    onEdit,
    onSuccessFeedback,
    onErrorFeedback,
}) => {
    const queryClient = useQueryClient();
    const [showCancelReason, setShowCancelReason] = useState(false);
    const [cancelReason, setCancelReason] = useState("");

    const invalidateAll = () => {
        queryClient.invalidateQueries({ queryKey: ["schedules-calendar"] });
        queryClient.invalidateQueries({ queryKey: ["schedules-table"] });
        queryClient.invalidateQueries({ queryKey: ["schedules-metrics"] });
        queryClient.invalidateQueries({ queryKey: ["clients-table"] });
    };

    const { mutate: changeStatus, isPending: isUpdatingStatus } = useMutation({
        mutationKey: ["update-schedule-status"],
        mutationFn: async ({
            status,
            reason,
        }: {
            status: StatusSchedule;
            reason?: string;
        }) => {
            if (!schedule) return;
            return SchedulesActionService.updateScheduleStatus(
                schedule.id,
                status,
                reason
            );
        },
        onSuccess: () => {
            invalidateAll();
            setShowCancelReason(false);
            setCancelReason("");
            onSuccessFeedback?.("Estatus de la cita actualizado");
            onClose();
        },
        onError: (err: Error) => {
            onErrorFeedback?.(err.message || "Error al cambiar el estatus");
        },
    });

    const { mutate: deleteSchedule, isPending: isDeleting } = useMutation({
        mutationKey: ["delete-schedule"],
        mutationFn: async () => {
            if (!schedule) return;
            return SchedulesActionService.deleteSchedule(schedule.id);
        },
        onSuccess: () => {
            invalidateAll();
            onSuccessFeedback?.("Cita eliminada correctamente");
            onClose();
        },
        onError: (err: Error) => {
            onErrorFeedback?.(err.message || "Error al eliminar la cita");
        },
    });

    if (!schedule) return null;

    const startTime = format(parseISO(schedule.startAt), "HH:mm");
    const endTime = format(parseISO(schedule.endAt), "HH:mm");

    return (
        <Modal
            isOpen={Boolean(schedule)}
            onClose={() => {
                setShowCancelReason(false);
                setCancelReason("");
                onClose();
            }}
            className="max-w-xl max-h-[90vh] overflow-y-auto custom-scrollbar"
            title={
                <div className="flex items-center gap-2.5 flex-wrap">
                    <span>{schedule.serviceName}</span>
                    <Badge
                        color={STATUS_BADGE_COLOR[schedule.status]}
                        variant="light"
                        size="xs"
                    >
                        {translateStatusSchedule[schedule.status]}
                    </Badge>
                </div>
            }
        >
            <div className="space-y-4">
                {/* Información principal */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-gray/5 dark:bg-white/4 border border-gray/10 dark:border-white/10 space-y-1">
                        <span className="text-[11px] uppercase tracking-wider font-semibold text-gray/70 dark:text-gray-light/60">
                            Cliente
                        </span>
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-gray-dark dark:text-light-accent truncate">
                                {schedule.clientName}
                            </span>
                            <Link
                                href={ROUTES_LINKS.client_detail_route(schedule.idClient)}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-brand hover:underline shrink-0"
                            >
                                Expediente
                                <ExternalLink className="size-3" />
                            </Link>
                        </div>
                        {schedule.clientPhone && (
                            <span className="inline-flex items-center gap-1 system-text-theme-light-gray">
                                <Phone className="size-3 text-brand" />
                                {schedule.clientPhone}
                            </span>
                        )}
                    </div>

                    <div className="p-3 rounded-xl bg-gray/5 dark:bg-white/4 border border-gray/10 dark:border-white/10 space-y-1">
                        <span className="text-[11px] uppercase tracking-wider font-semibold text-gray/70 dark:text-gray-light/60">
                            Fecha y horario
                        </span>
                        <p className="text-sm font-bold text-gray-dark dark:text-light-accent inline-flex items-center gap-1.5">
                            <Calendar className="size-3.5 text-brand" />
                            {getDateInfo(schedule.startAt).dateLong}
                        </p>
                        <p className="system-text-theme-light-gray inline-flex items-center gap-1.5">
                            <Clock className="size-3.5 text-brand" />
                            {startTime} - {endTime} ({schedule.durationMinutes} min)
                        </p>
                    </div>
                </div>

                {/* Colaborador, Pago y Canal */}
                <div className="grid grid-cols-3 gap-2.5 text-xs">
                    <div className="p-2.5 rounded-xl bg-gray/5 dark:bg-white/4 border border-gray/10 dark:border-white/10">
                        <span className="text-[11px] system-text-theme-light-gray block">
                            Atiende
                        </span>
                        <span className="font-semibold text-gray-dark dark:text-light-accent inline-flex items-center gap-1 mt-0.5">
                            <User className="size-3 text-brand shrink-0" />
                            <span className="truncate">{schedule.staffName}</span>
                        </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-gray/5 dark:bg-white/4 border border-gray/10 dark:border-white/10">
                        <span className="text-[11px] system-text-theme-light-gray block">
                            Importe ({translatePaymentStatus[schedule.paymentStatus || "pending"]})
                        </span>
                        <span className="font-semibold text-gray-dark dark:text-light-accent inline-flex items-center gap-1 mt-0.5">
                            <CreditCard className="size-3 text-brand shrink-0" />
                            {formatPrice(schedule.finalPrice, schedule.currency)}
                        </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-gray/5 dark:bg-white/4 border border-gray/10 dark:border-white/10">
                        <span className="text-[11px] system-text-theme-light-gray block">
                            Canal
                        </span>
                        <span className="font-semibold text-gray-dark dark:text-light-accent block mt-0.5">
                            {translateScheduleSource[schedule.source || "admin"]}
                        </span>
                    </div>
                </div>

                {schedule.notes && (
                    <div className="p-3 rounded-xl bg-gray/5 dark:bg-white/4 border border-gray/10 dark:border-white/10 text-xs flex items-start gap-2">
                        <FileText className="size-4 text-brand shrink-0 mt-0.5" />
                        <p className="system-text-theme-light-gray">{schedule.notes}</p>
                    </div>
                )}

                {schedule.cancellationReason && schedule.status === "cancelled" && (
                    <div className="p-3 rounded-xl bg-error/10 border border-error/20 text-xs text-error">
                        <strong>Motivo de cancelación:</strong> {schedule.cancellationReason}
                    </div>
                )}

                {/* Acciones rápidas de cambio de estatus */}
                <div className="pt-2 border-t border-gray/15 dark:border-white/10 space-y-2.5">
                    <span className="text-[11px] uppercase tracking-wider font-semibold text-gray/70 dark:text-gray-light/60 block">
                        Acciones rápidas de estatus
                    </span>

                    <div className="flex flex-wrap gap-2">
                        {schedule.status === "pending" && (
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={isUpdatingStatus}
                                onClick={() => changeStatus({ status: "confirmed" })}
                            >
                                <CheckCircle2 className="size-3.5 text-info" />
                                Confirmar
                            </Button>
                        )}

                        {(schedule.status === "pending" || schedule.status === "confirmed") && (
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={isUpdatingStatus}
                                onClick={() => changeStatus({ status: "in_progress" })}
                            >
                                <PlayCircle className="size-3.5 text-brand" />
                                Iniciar
                            </Button>
                        )}

                        {schedule.status !== "completed" && schedule.status !== "cancelled" && (
                            <Button
                                type="button"
                                size="sm"
                                disabled={isUpdatingStatus}
                                onClick={() => changeStatus({ status: "completed" })}
                            >
                                {isUpdatingStatus ? (
                                    <Loader2 className="size-3.5 animate-spin" />
                                ) : (
                                    <CheckCircle2 className="size-3.5" />
                                )}
                                Completar cita
                            </Button>
                        )}

                        {schedule.status !== "completed" &&
                            schedule.status !== "cancelled" &&
                            schedule.status !== "no_show" && (
                                <>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        disabled={isUpdatingStatus}
                                        onClick={() => changeStatus({ status: "no_show" })}
                                    >
                                        <UserX className="size-3.5 text-warning" />
                                        No asistió
                                    </Button>

                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        disabled={isUpdatingStatus}
                                        onClick={() => setShowCancelReason((v) => !v)}
                                    >
                                        <XCircle className="size-3.5 text-error" />
                                        Cancelar
                                    </Button>
                                </>
                            )}
                    </div>

                    {showCancelReason && (
                        <div className="flex items-center gap-2 pt-1">
                            <Input
                                type="text"
                                value={cancelReason}
                                onChange={(e) => setCancelReason(e.target.value)}
                                placeholder="Motivo de cancelación (opcional)..."
                            />
                            <Button
                                type="button"
                                size="sm"
                                disabled={isUpdatingStatus}
                                onClick={() =>
                                    changeStatus({
                                        status: "cancelled",
                                        reason: cancelReason.trim() || undefined,
                                    })
                                }
                                className="shrink-0 bg-error hover:bg-error-dark"
                            >
                                Confirmar cancelación
                            </Button>
                        </div>
                    )}
                </div>

                {/* Footer Editar / Eliminar */}
                <div className="flex items-center justify-between pt-3 border-t border-gray/15 dark:border-white/10">
                    <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => deleteSchedule()}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-error hover:underline cursor-pointer disabled:opacity-50"
                    >
                        <Trash2 className="size-3.5" />
                        Eliminar cita
                    </button>

                    <div className="flex items-center gap-2">
                        <Button type="button" variant="outline" size="sm" onClick={onClose}>
                            Cerrar
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                                onClose();
                                onEdit(schedule);
                            }}
                        >
                            <Pencil className="size-3.5" />
                            Editar cita
                        </Button>
                    </div>
                </div>
            </div>
        </Modal>
    );
};

export default ScheduleDetailModal;
