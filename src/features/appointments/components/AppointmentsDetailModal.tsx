'use client';

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import {
    Calendar,
    CheckCircle2,
    Clock,
    CreditCard,
    ExternalLink,
    FileText,
    Loader2,
    Minus,
    Pencil,
    Phone,
    PlayCircle,
    Plus,
    ShoppingBag,
    Trash2,
    User,
    UserX,
    XCircle,
} from "lucide-react";

import { AppointmentsActionService } from "../services";
import type { AppointmentEnriched } from "@/types/apiTypes";
import { ServicesActionService } from "../../services/services";
import type {
    AppointmentServiceItem,
    PaymentKind,
    PaymentMethod,
    Service,
    StatusAppointment,
} from "@/types/systemTypes";
import { useHeadquarterStore } from "@/store/useHeadquarterStore";
import { useUserStore } from "@/store/useUserStore";
import { ROUTES_LINKS } from "@/utils/constants";
import {
    PAYMENT_KIND_CATALOG,
    PAYMENT_METHOD_CATALOG,
    translateAppointmentSource,
    translatePaymentKind,
    translatePaymentMethod,
    translatePaymentStatus,
    translateStatusAppointment,
} from "@/utils/systemCatalogs";
import { getDateInfo } from "@/utils/dates";

import { Modal } from "@/components/ui/modal";
import Badge from "@/components/ui/badge/Badge";
import Button from "@/components/ui/button/Button";
import Input from "@/components/form/input/InputField";
import Select from "@/components/form/select/Select";

interface Props {
    appointment: AppointmentEnriched | null;
    onClose: () => void;
    onEdit: (appointment: AppointmentEnriched) => void;
    onSuccessFeedback?: (message: string) => void;
    onErrorFeedback?: (message: string) => void;
}

const STATUS_BADGE_COLOR: Record<
    StatusAppointment,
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

const calcLineFinalPrice = (price: number, discountPercent: number, quantity: number) => {
    const unit = discountPercent > 0 ? price * (1 - discountPercent / 100) : price;
    return Math.round(unit * quantity * 100) / 100;
};

const AppointmentsDetailModal: React.FC<Props> = ({
    appointment,
    onClose,
    onEdit,
    onSuccessFeedback,
    onErrorFeedback,
}) => {
    const queryClient = useQueryClient();
    const { currentHeadquarter } = useHeadquarterStore();
    const { userInfo } = useUserStore();

    const [currentAppointment, setCurrentAppointment] = useState<AppointmentEnriched | null>(appointment);
    const [showCancelReason, setShowCancelReason] = useState(false);
    const [cancelReason, setCancelReason] = useState("");
    const [showAddExtraService, setShowAddExtraService] = useState(false);
    const [extraServiceId, setExtraServiceId] = useState("");
    const [showPaymentForm, setShowPaymentForm] = useState(false);
    const [paymentForm, setPaymentForm] = useState<{
        kind: PaymentKind;
        method: PaymentMethod;
        amount: string;
        reference: string;
    }>({ kind: "payment", method: "cash", amount: "", reference: "" });

    useEffect(() => {
        setCurrentAppointment(appointment);
        setShowAddExtraService(false);
        setExtraServiceId("");
        setShowPaymentForm(false);
        setPaymentForm({ kind: "payment", method: "cash", amount: "", reference: "" });
    }, [appointment]);

    // Catálogo de servicios para agregar servicios extra en curso
    const { data: availableServices = [] } = useQuery<Service[]>({
        queryKey: ["appointments-detail-services", currentHeadquarter?.id],
        queryFn: () =>
            ServicesActionService.getAllServices(
                1,
                200,
                currentHeadquarter?.id || "",
                userInfo?.idOrganization
            ).then((r) => r.docs.filter((s) => s.available)),
        enabled: Boolean(currentAppointment) && showAddExtraService,
    });

    const invalidateAll = () => {
        queryClient.invalidateQueries({ queryKey: ["appointments-calendar"] });
        queryClient.invalidateQueries({ queryKey: ["appointments-table"] });
        queryClient.invalidateQueries({ queryKey: ["appointments-metrics"] });
        queryClient.invalidateQueries({ queryKey: ["clients-table"] });
        queryClient.invalidateQueries({ queryKey: ["dashboard-kpis"] });
        queryClient.invalidateQueries({ queryKey: ["dashboard-income-summary"] });
        queryClient.invalidateQueries({ queryKey: ["dashboard-headquarters-summary"] });
    };

    const { mutate: registerPayment, isPending: isSavingPayment } = useMutation({
        mutationKey: ["add-appointment-payment"],
        mutationFn: async () => {
            if (!currentAppointment) return;
            const amountNum = Number(paymentForm.amount);
            return AppointmentsActionService.addAppointmentPayment({
                idAppointment: currentAppointment.id,
                idOrganization: currentAppointment.idOrganization,
                kind: paymentForm.kind,
                method: paymentForm.method,
                amount: amountNum,
                currency: currentAppointment.currency,
                reference: paymentForm.reference || undefined,
                receivedByStaffId: userInfo?.id || null,
            });
        },
        onSuccess: (updated) => {
            if (updated) {
                setCurrentAppointment(updated);
            }
            invalidateAll();
            setShowPaymentForm(false);
            setPaymentForm({ kind: "payment", method: "cash", amount: "", reference: "" });
            onSuccessFeedback?.(
                paymentForm.kind === "refund"
                    ? "Reembolso registrado correctamente"
                    : "Pago registrado correctamente"
            );
        },
        onError: (err: Error) => {
            onErrorFeedback?.(err.message || "No se pudo registrar el movimiento");
        },
    });

    const { mutate: changeStatus, isPending: isUpdatingStatus } = useMutation({
        mutationKey: ["update-appointment-status"],
        mutationFn: async ({
            status,
            reason,
        }: {
            status: StatusAppointment;
            reason?: string;
        }) => {
            if (!currentAppointment) return;
            return AppointmentsActionService.updateAppointmentStatus(
                currentAppointment.id,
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

    const { mutate: updateServices, isPending: isUpdatingServices } = useMutation({
        mutationKey: ["update-appointment-services"],
        mutationFn: async (nextServices: AppointmentServiceItem[]) => {
            if (!currentAppointment) return;
            return AppointmentsActionService.updateAppointmentServices(
                currentAppointment.id,
                nextServices
            );
        },
        onSuccess: (updated) => {
            if (updated) {
                setCurrentAppointment(updated);
            }
            invalidateAll();
            setExtraServiceId("");
            onSuccessFeedback?.("Servicios de la cita actualizados");
        },
        onError: (err: Error) => {
            onErrorFeedback?.(err.message || "Error al actualizar servicios");
        },
    });

    const { mutate: deleteAppointment, isPending: isDeleting } = useMutation({
        mutationKey: ["delete-appointment"],
        mutationFn: async () => {
            if (!currentAppointment) return;
            return AppointmentsActionService.deleteAppointment(currentAppointment.id);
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

    if (!currentAppointment) return null;

    const canEditServicesInline =
        currentAppointment.status !== "cancelled" &&
        currentAppointment.status !== "no_show" &&
        currentAppointment.status !== "completed";

    const handleAddExtraService = (idService: string) => {
        if (!idService) return;
        const found = availableServices.find((s) => s.id === idService);
        if (!found) return;

        const existingIndex = currentAppointment.services.findIndex(
            (i) => i.idService === idService
        );

        let nextServices: AppointmentServiceItem[];
        if (existingIndex !== -1) {
            nextServices = currentAppointment.services.map((item, idx) => {
                if (idx !== existingIndex) return item;
                const nextQty = item.quantity + 1;
                return {
                    ...item,
                    quantity: nextQty,
                    finalPrice: calcLineFinalPrice(item.price, item.discountPercent, nextQty),
                };
            });
        } else {
            nextServices = [
                ...currentAppointment.services,
                {
                    idService: found.id,
                    name: found.name,
                    quantity: 1,
                    durationMinutes: found.durationMinutes,
                    price: found.price,
                    discountPercent: found.discountPercent ?? 0,
                    finalPrice: calcLineFinalPrice(found.price, found.discountPercent ?? 0, 1),
                },
            ];
        }

        updateServices(nextServices);
    };

    const handleAdjustItemQty = (idService: string, delta: number) => {
        const nextServices = currentAppointment.services
            .map((item) => {
                if (item.idService !== idService) return item;
                const nextQty = item.quantity + delta;
                if (nextQty <= 0) return null;
                return {
                    ...item,
                    quantity: nextQty,
                    finalPrice: calcLineFinalPrice(item.price, item.discountPercent, nextQty),
                };
            })
            .filter(Boolean) as AppointmentServiceItem[];

        if (nextServices.length === 0) {
            onErrorFeedback?.("La cita debe conservar al menos un servicio");
            return;
        }
        updateServices(nextServices);
    };

    const startTime = format(parseISO(currentAppointment.startAt), "HH:mm");
    const endTime = currentAppointment.endAt
        ? format(parseISO(currentAppointment.endAt), "HH:mm")
        : null;

    const extraServiceOptions = availableServices.map((s) => ({
        value: s.id,
        label: `${s.name} • ${s.durationMinutes} min • ${formatPrice(s.price, s.currency)}`,
    }));

    return (
        <Modal
            isOpen={Boolean(appointment)}
            onClose={() => {
                setShowCancelReason(false);
                setCancelReason("");
                onClose();
            }}
            className="max-w-xl max-h-[90vh] overflow-y-auto custom-scrollbar"
            title={
                <div className="flex items-center gap-2.5 flex-wrap">
                    <span>Detalle de la cita</span>
                    <Badge
                        color={STATUS_BADGE_COLOR[currentAppointment.status]}
                        variant="light"
                        size="xs"
                    >
                        {translateStatusAppointment[currentAppointment.status]}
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
                                {currentAppointment.clientName}
                            </span>
                            <Link
                                href={ROUTES_LINKS.client_detail_route(currentAppointment.idClient)}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-brand hover:underline shrink-0"
                            >
                                Expediente
                                <ExternalLink className="size-3" />
                            </Link>
                        </div>
                        {currentAppointment.clientPhone && (
                            <span className="inline-flex items-center gap-1 system-text-theme-light-gray">
                                <Phone className="size-3 text-brand" />
                                {currentAppointment.clientPhone}
                            </span>
                        )}
                    </div>

                    <div className="p-3 rounded-xl bg-gray/5 dark:bg-white/4 border border-gray/10 dark:border-white/10 space-y-1">
                        <span className="text-[11px] uppercase tracking-wider font-semibold text-gray/70 dark:text-gray-light/60">
                            Fecha y horario
                        </span>
                        <p className="text-sm font-bold text-gray-dark dark:text-light-accent inline-flex items-center gap-1.5">
                            <Calendar className="size-3.5 text-brand" />
                            {getDateInfo(currentAppointment.startAt).dateLong}
                        </p>
                        <p className="system-text-theme-light-gray inline-flex items-center gap-1.5">
                            <Clock className="size-3.5 text-brand" />
                            {endTime
                                ? `${startTime} - ${endTime} (${currentAppointment.durationMinutes} min)`
                                : `${startTime} - xx:xx (No especificada)`}
                        </p>
                    </div>
                </div>

                {/* Desglose de servicios + Agregar servicio extra en curso */}
                <div className="p-3.5 rounded-xl bg-gray/5 dark:bg-white/4 border border-gray/10 dark:border-white/10 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] uppercase tracking-wider font-semibold text-gray/70 dark:text-gray-light/60 inline-flex items-center gap-1.5">
                            <ShoppingBag className="size-3.5 text-brand" />
                            Servicios incluidos ({currentAppointment.services.length})
                        </span>

                        {canEditServicesInline && (
                            <button
                                type="button"
                                onClick={() => setShowAddExtraService((v) => !v)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:text-brand-dark dark:text-brand-light cursor-pointer"
                            >
                                <Plus className="size-3.5" />
                                Agregar servicio extra
                            </button>
                        )}
                    </div>

                    {showAddExtraService && canEditServicesInline && (
                        <div className="pt-1">
                            <Select
                                options={extraServiceOptions}
                                placeholder="Selecciona un servicio adicional..."
                                value={extraServiceId}
                                disabled={isUpdatingServices}
                                onChange={(e) => {
                                    if (e.target.value) {
                                        handleAddExtraService(e.target.value);
                                    }
                                }}
                            />
                        </div>
                    )}

                    <div className="divide-y divide-gray/10 dark:divide-white/10">
                        {currentAppointment.services.map((item) => (
                            <div
                                key={item.idService}
                                className="flex items-center justify-between gap-3 py-2 text-xs first:pt-0 last:pb-0"
                            >
                                <div className="min-w-0 flex-1">
                                    <span className="font-semibold text-gray-dark dark:text-light-accent">
                                        {item.name}
                                    </span>
                                    <span className="ml-1.5 system-text-theme-muted text-[11px]">
                                        ({item.durationMinutes * item.quantity} min)
                                    </span>
                                </div>

                                {canEditServicesInline ? (
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <button
                                            type="button"
                                            disabled={isUpdatingServices}
                                            onClick={() => handleAdjustItemQty(item.idService, -1)}
                                            className="flex size-5 items-center justify-center rounded border border-gray/20 dark:border-white/15 hover:bg-gray/10 dark:hover:bg-white/10 cursor-pointer disabled:opacity-50"
                                            aria-label="Disminuir cantidad"
                                        >
                                            <Minus className="size-3" />
                                        </button>
                                        <span className="w-5 text-center font-bold">
                                            {item.quantity}
                                        </span>
                                        <button
                                            type="button"
                                            disabled={isUpdatingServices}
                                            onClick={() => handleAdjustItemQty(item.idService, 1)}
                                            className="flex size-5 items-center justify-center rounded border border-gray/20 dark:border-white/15 hover:bg-gray/10 dark:hover:bg-white/10 cursor-pointer disabled:opacity-50"
                                            aria-label="Aumentar cantidad"
                                        >
                                            <Plus className="size-3" />
                                        </button>
                                    </div>
                                ) : (
                                    <span className="system-text-theme-muted shrink-0">
                                        x{item.quantity}
                                    </span>
                                )}

                                <span className="font-bold text-gray-dark dark:text-light-accent min-w-16 text-right shrink-0">
                                    {formatPrice(item.finalPrice, currentAppointment.currency)}
                                </span>
                            </div>
                        ))}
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
                            <span className="truncate">{currentAppointment.staffName}</span>
                        </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-gray/5 dark:bg-white/4 border border-gray/10 dark:border-white/10">
                        <span className="text-[11px] system-text-theme-light-gray block">
                            Total ({translatePaymentStatus[currentAppointment.paymentStatus || "pending"]})
                        </span>
                        <span className="font-semibold text-gray-dark dark:text-light-accent inline-flex items-center gap-1 mt-0.5">
                            <CreditCard className="size-3 text-brand shrink-0" />
                            {formatPrice(currentAppointment.finalPrice, currentAppointment.currency)}
                        </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-gray/5 dark:bg-white/4 border border-gray/10 dark:border-white/10">
                        <span className="text-[11px] system-text-theme-light-gray block">
                            Canal
                        </span>
                        <span className="font-semibold text-gray-dark dark:text-light-accent block mt-0.5">
                            {translateAppointmentSource[currentAppointment.source || "admin"]}
                        </span>
                    </div>
                </div>

                {/* Pagos y reembolsos reales (tabla payments -> v_appointment_summaries) */}
                <div className="p-3.5 rounded-xl bg-gray/5 dark:bg-white/4 border border-gray/10 dark:border-white/10 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] uppercase tracking-wider font-semibold text-gray/70 dark:text-gray-light/60 inline-flex items-center gap-1.5">
                            <CreditCard className="size-3.5 text-brand" />
                            Pagos ({formatPrice(currentAppointment.amountPaid || 0, currentAppointment.currency)} /{" "}
                            {formatPrice(currentAppointment.finalPrice, currentAppointment.currency)})
                        </span>

                        <button
                            type="button"
                            onClick={() => {
                                const pending = Math.max(
                                    0,
                                    Math.round((currentAppointment.finalPrice - (currentAppointment.amountPaid || 0)) * 100) / 100
                                );
                                setPaymentForm((prev) => ({
                                    ...prev,
                                    amount: prev.amount || (pending > 0 ? String(pending) : ""),
                                }));
                                setShowPaymentForm((v) => !v);
                            }}
                            className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:text-brand-dark dark:text-brand-light cursor-pointer"
                        >
                            <Plus className="size-3.5" />
                            Registrar pago / reembolso
                        </button>
                    </div>

                    {showPaymentForm && (
                        <div className="p-3 rounded-xl border border-gray/15 dark:border-white/10 bg-light-accent dark:bg-black-light space-y-2.5">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <Select
                                    options={PAYMENT_KIND_CATALOG}
                                    value={paymentForm.kind}
                                    onChange={(e) =>
                                        setPaymentForm((prev) => ({
                                            ...prev,
                                            kind: e.target.value as PaymentKind,
                                        }))
                                    }
                                />
                                <Select
                                    options={PAYMENT_METHOD_CATALOG}
                                    value={paymentForm.method}
                                    onChange={(e) =>
                                        setPaymentForm((prev) => ({
                                            ...prev,
                                            method: e.target.value as PaymentMethod,
                                        }))
                                    }
                                />
                                <Input
                                    type="number"
                                    min={1}
                                    step={10}
                                    placeholder="Monto"
                                    value={paymentForm.amount}
                                    onChange={(e) =>
                                        setPaymentForm((prev) => ({
                                            ...prev,
                                            amount: e.target.value,
                                        }))
                                    }
                                />
                            </div>
                            <div className="flex items-center gap-2">
                                <Input
                                    type="text"
                                    placeholder="Folio o referencia (opcional)"
                                    value={paymentForm.reference}
                                    onChange={(e) =>
                                        setPaymentForm((prev) => ({
                                            ...prev,
                                            reference: e.target.value,
                                        }))
                                    }
                                />
                                <Button
                                    type="button"
                                    size="sm"
                                    disabled={isSavingPayment || !paymentForm.amount || Number(paymentForm.amount) <= 0}
                                    onClick={() => registerPayment()}
                                    className="shrink-0"
                                >
                                    {isSavingPayment ? <Loader2 className="size-3.5 animate-spin" /> : "Guardar"}
                                </Button>
                            </div>
                        </div>
                    )}

                    {currentAppointment.payments && currentAppointment.payments.length > 0 ? (
                        <div className="divide-y divide-gray/10 dark:divide-white/10">
                            {currentAppointment.payments.map((pm) => (
                                <div
                                    key={pm.id}
                                    className="flex items-center justify-between gap-2 py-1.5 first:pt-0 last:pb-0"
                                >
                                    <div className="min-w-0">
                                        <span className="font-semibold text-gray-dark dark:text-light-accent">
                                            {translatePaymentKind[pm.kind]} • {translatePaymentMethod[pm.method]}
                                        </span>
                                        <span className="ml-2 text-[11px] system-text-theme-muted">
                                            {getDateInfo(pm.paidAt).dateShort}
                                            {pm.reference ? ` • ${pm.reference}` : ""}
                                        </span>
                                    </div>
                                    <span
                                        className={`font-bold shrink-0 ${
                                            pm.kind === "refund" ? "text-error" : "text-success"
                                        }`}
                                    >
                                        {pm.kind === "refund" ? "-" : "+"}
                                        {formatPrice(pm.amount, pm.currency)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-[11px] italic system-text-theme-muted">
                            Sin pagos registrados aún. Saldo pendiente:{" "}
                            {formatPrice(currentAppointment.finalPrice, currentAppointment.currency)}
                        </p>
                    )}
                </div>

                {currentAppointment.notes && (
                    <div className="p-3 rounded-xl bg-gray/5 dark:bg-white/4 border border-gray/10 dark:border-white/10 text-xs flex items-start gap-2">
                        <FileText className="size-4 text-brand shrink-0 mt-0.5" />
                        <p className="system-text-theme-light-gray">{currentAppointment.notes}</p>
                    </div>
                )}

                {currentAppointment.cancellationReason && currentAppointment.status === "cancelled" && (
                    <div className="p-3 rounded-xl bg-error/10 border border-error/20 text-xs text-error">
                        <strong>Motivo de cancelación:</strong> {currentAppointment.cancellationReason}
                    </div>
                )}

                {/* Acciones rápidas de cambio de estatus */}
                <div className="pt-2 border-t border-gray/15 dark:border-white/10 space-y-2.5">
                    <span className="text-[11px] uppercase tracking-wider font-semibold text-gray/70 dark:text-gray-light/60 block">
                        Acciones rápidas de estatus
                    </span>

                    <div className="flex flex-wrap gap-2">
                        {currentAppointment.status === "pending" && (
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

                        {(currentAppointment.status === "pending" ||
                            currentAppointment.status === "confirmed") && (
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

                        {currentAppointment.status !== "completed" &&
                            currentAppointment.status !== "cancelled" && (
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

                        {currentAppointment.status !== "completed" &&
                            currentAppointment.status !== "cancelled" &&
                            currentAppointment.status !== "no_show" && (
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
                        onClick={() => deleteAppointment()}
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
                                onEdit(currentAppointment);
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

export default AppointmentsDetailModal;
