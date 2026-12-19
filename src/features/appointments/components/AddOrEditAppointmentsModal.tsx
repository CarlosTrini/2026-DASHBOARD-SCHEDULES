'use client';

import React, { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueries, useQueryClient } from "@tanstack/react-query";
import { differenceInMinutes, format, parseISO } from "date-fns";
import {
    CalendarPlus,
    Clock,
    Loader2,
    Minus,
    Plus,
    Save,
    ShoppingBag,
    Tag,
    Trash2,
    UserPlus,
} from "lucide-react";

import { AppointmentsActionService } from "../services";
import type { AppointmentEnriched } from "@/types/apiTypes";
import {
    AddUpdateAppointmentData,
    AddUpdateAppointmentDefault,
    AddUpdateAppointmentSchema,
} from "../schemas/AddUpdateAppointmentsSchema";
import type { AppointmentServiceItem, Service } from "@/types/systemTypes";
import { ClientsActionService } from "../../clients/services";
import { ServicesActionService } from "../../services/services";
import { StaffActionService } from "../../staff/services";
import AddOrEditClientModal from "../../clients/components/AddOrEditClientModal";
import { useUserStore } from "@/store/useUserStore";
import { useHeadquarterStore } from "@/store/useHeadquarterStore";
import { useOrganizationStore } from "@/store/useOrganizationStore";
import {
    APPOINTMENT_SOURCE_CATALOG,
    PAYMENT_METHOD_CATALOG,
    STATUS_APPOINTMENT_CATALOG,
} from "@/utils/systemCatalogs";

import { Modal } from "@/components/ui/modal";
import Input from "@/components/form/input/InputField";
import TextArea from "@/components/form/input/TextArea";
import Label from "@/components/form/Label";
import Select from "@/components/form/select/Select";
import ErrorMsgInput from "@/components/form/ErrorMsgInput";
import Button from "@/components/ui/button/Button";
import Badge from "@/components/ui/badge/Badge";

interface Props {
    isOpen: boolean;
    onClose: () => void;
    appointmentToEdit?: AppointmentEnriched | null;
    initialDate?: string; // YYYY-MM-DD
    initialStartTime?: string; // HH:mm
    onSuccessFeedback?: (message: string) => void;
    onErrorFeedback?: (message: string) => void;
}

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

const buildCartItem = (service: Service, quantity: number = 1): AppointmentServiceItem => ({
    idService: service.id,
    name: service.name,
    quantity,
    durationMinutes: service.durationMinutes,
    price: service.price,
    discountPercent: service.discountPercent ?? 0,
    finalPrice: calcLineFinalPrice(service.price, service.discountPercent ?? 0, quantity),
});

const AddOrEditAppointmentsModal: React.FC<Props> = ({
    isOpen,
    onClose,
    appointmentToEdit = null,
    initialDate,
    initialStartTime,
    onSuccessFeedback,
    onErrorFeedback,
}) => {
    const isEditMode = Boolean(appointmentToEdit?.id);
    const { userInfo } = useUserStore();
    const { currentHeadquarter } = useHeadquarterStore();
    const { currentOrganization } = useOrganizationStore();
    const orgCurrency = currentOrganization?.defaultCurrency || "MXN";
    const queryClient = useQueryClient();

    const [isQuickClientOpen, setIsQuickClientOpen] = useState(false);
    const [servicePickerId, setServicePickerId] = useState("");

    // Consultas de catálogos (clientes, servicios y staff de la sede activa)
    const [clientsQuery, servicesQuery, staffQuery] = useQueries({
        queries: [
            {
                queryKey: ["appointments-modal-clients", userInfo?.idOrganization],
                queryFn: () =>
                    ClientsActionService.getAllClients(1, 200, userInfo?.idOrganization).then(
                        (r) => r.docs
                    ),
                enabled: isOpen,
            },
            {
                queryKey: ["appointments-modal-services", currentHeadquarter?.id],
                queryFn: () =>
                    ServicesActionService.getAllServices(
                        1,
                        200,
                        currentHeadquarter?.id || "",
                        userInfo?.idOrganization
                    ).then((r) => r.docs.filter((s) => s.available)),
                enabled: isOpen,
            },
            {
                queryKey: ["appointments-modal-staff", currentHeadquarter?.id],
                queryFn: () =>
                    StaffActionService.getAllStaff(1, 200, currentHeadquarter?.id || "").then(
                        (r) => r.docs.filter((st) => st.status === "active")
                    ),
                enabled: isOpen,
            },
        ],
    });

    const clients = clientsQuery.data || [];
    const services = servicesQuery.data || [];
    const staffList = staffQuery.data || [];

    const {
        register,
        handleSubmit,
        reset,
        watch,
        setValue,
        formState: { errors },
    } = useForm<AddUpdateAppointmentData>({
        resolver: zodResolver(AddUpdateAppointmentSchema),
        defaultValues: AddUpdateAppointmentDefault,
    });

    const selectedServices = watch("services") || [];
    const selectedDate = watch("date");
    const selectedStartTime = watch("startTime");
    const selectedEndTime = watch("endTime");

    // Cálculo de duración total, hora de término y totales del carrito en tiempo real
    const computedPreview = useMemo(() => {
        const servicesDuration = selectedServices.reduce(
            (acc, item) => acc + item.durationMinutes * item.quantity,
            0
        );
        const basePrice = selectedServices.reduce(
            (acc, item) => acc + item.price * item.quantity,
            0
        );
        const finalPrice =
            Math.round(
                selectedServices.reduce((acc, item) => acc + item.finalPrice, 0) * 100
            ) / 100;
        const totalItems = selectedServices.reduce((acc, item) => acc + item.quantity, 0);

        let duration = servicesDuration;
        if (selectedDate && selectedStartTime && selectedEndTime) {
            try {
                const start = new Date(`${selectedDate}T${selectedStartTime}:00`);
                const end = new Date(`${selectedDate}T${selectedEndTime}:00`);
                const diff = differenceInMinutes(end, start);
                if (diff > 0) duration = diff;
            } catch {
                // fallback a duración de servicios
            }
        }

        return {
            duration,
            basePrice,
            finalPrice,
            totalItems,
            currency: appointmentToEdit?.currency || orgCurrency,
            hasEndTime: Boolean(selectedEndTime),
            endTimeLabel: selectedEndTime || "xx:xx",
        };
    }, [selectedServices, appointmentToEdit, orgCurrency, selectedDate, selectedStartTime, selectedEndTime]);

    // Handlers del carrito interno de servicios
    const handleAddServiceToCart = (idService: string) => {
        if (!idService) return;
        const found = services.find((s) => s.id === idService);
        if (!found) return;

        const existingIndex = selectedServices.findIndex((i) => i.idService === idService);
        let updated: AppointmentServiceItem[];

        if (existingIndex !== -1) {
            updated = selectedServices.map((item, idx) => {
                if (idx !== existingIndex) return item;
                const nextQty = item.quantity + 1;
                return {
                    ...item,
                    quantity: nextQty,
                    finalPrice: calcLineFinalPrice(item.price, item.discountPercent, nextQty),
                };
            });
        } else {
            updated = [...selectedServices, buildCartItem(found, 1)];
        }

        setValue("services", updated, { shouldValidate: true, shouldDirty: true });
        setServicePickerId("");
    };

    const handleChangeQuantity = (idService: string, delta: number) => {
        const updated = selectedServices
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

        setValue("services", updated, { shouldValidate: true, shouldDirty: true });
    };

    const handleRemoveService = (idService: string) => {
        const updated = selectedServices.filter((item) => item.idService !== idService);
        setValue("services", updated, { shouldValidate: true, shouldDirty: true });
    };

    // Resetear formulario al abrir modal
    useEffect(() => {
        if (!isOpen) return;

        if (appointmentToEdit) {
            const startObj = parseISO(appointmentToEdit.startAt);
            const endObj = appointmentToEdit.endAt ? parseISO(appointmentToEdit.endAt) : null;
            reset({
                id: appointmentToEdit.id,
                idClient: appointmentToEdit.idClient,
                services: appointmentToEdit.services || [],
                idStaff: appointmentToEdit.idStaff,
                date: format(startObj, "yyyy-MM-dd"),
                startTime: format(startObj, "HH:mm"),
                endTime: endObj ? format(endObj, "HH:mm") : "",
                status: appointmentToEdit.status,
                source: appointmentToEdit.source || "admin",
                notes: appointmentToEdit.notes || "",
            });
        } else {
            reset({
                ...AddUpdateAppointmentDefault,
                date: initialDate || format(new Date(), "yyyy-MM-dd"),
                startTime: initialStartTime || "10:00",
                endTime: "",
            });
        }
        setServicePickerId("");
    }, [isOpen, appointmentToEdit, initialDate, initialStartTime, reset]);

    // MUTATION
    const { mutate: saveAppointment, isPending: isSaving } = useMutation({
        mutationKey: [isEditMode ? "update-appointment" : "create-appointment"],
        mutationFn: async (data: AddUpdateAppointmentData) => {
            const start = new Date(`${data.date}T${data.startTime}:00`);
            const endAt = data.endTime
                ? new Date(`${data.date}T${data.endTime}:00`).toISOString()
                : undefined;

            const payload = {
                id: isEditMode ? data.id : undefined,
                idOrganization: userInfo?.idOrganization || "",
                idHeadquarter: currentHeadquarter?.id || "",
                idClient: data.idClient,
                idStaff: data.idStaff,
                services: data.services,
                status: data.status,
                source: data.source,
                startAt: start.toISOString(),
                endAt,
                discountPercent: 0,
                currency: computedPreview.currency,
                reminderSentAt: appointmentToEdit?.reminderSentAt ?? null,
                createdByStaffId: userInfo?.id || null,
                initialPaymentAmount: !isEditMode ? data.initialPaymentAmount : undefined,
                initialPaymentMethod: !isEditMode ? data.initialPaymentMethod : undefined,
                notes: data.notes?.trim() || undefined,
            };

            if (isEditMode) {
                return AppointmentsActionService.updateAppointment(payload);
            }
            return AppointmentsActionService.createAppointment(payload);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["appointments-calendar"] });
            queryClient.invalidateQueries({ queryKey: ["appointments-table"] });
            queryClient.invalidateQueries({ queryKey: ["appointments-metrics"] });
            queryClient.invalidateQueries({ queryKey: ["dashboard-kpis"] });
            queryClient.invalidateQueries({ queryKey: ["dashboard-income-summary"] });
            onSuccessFeedback?.(
                isEditMode
                    ? "Cita actualizada correctamente"
                    : "Cita agendada correctamente"
            );
            onClose();
        },
        onError: (err: Error) => {
            onErrorFeedback?.(err.message || "Error al guardar la cita");
        },
    });

    const clientOptions = clients.map((c) => ({
        value: c.id,
        label: `${c.name} ${c.lastName} (${c.phone})`,
    }));

    const serviceOptions = services.map((s) => ({
        value: s.id,
        label: `${s.name} • ${s.durationMinutes} min • ${formatPrice(s.price, s.currency)}`,
    }));

    const staffOptions = staffList.map((st) => ({
        value: st.id,
        label: `${st.name} ${st.lastName}`,
    }));

    return (
        <>
            <Modal
                isOpen={isOpen}
                onClose={onClose}
                className="max-w-2xl max-h-[90vh] overflow-y-auto custom-scrollbar"
                title={
                    <div className="flex items-center gap-2.5">
                        <div className="flex size-9 items-center justify-center rounded-xl bg-brand/15 text-brand dark:text-brand-light">
                            <CalendarPlus className="size-4" />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-gray-dark dark:text-light-accent">
                                {isEditMode ? "Editar Cita" : "Nueva Cita"}
                            </h3>
                            <p className="text-xs font-normal system-text-theme-light-gray">
                                {currentHeadquarter?.name || "Sede actual"}
                            </p>
                        </div>
                    </div>
                }
            >
                <form
                    onSubmit={handleSubmit((data) => saveAppointment(data))}
                    className="space-y-4"
                >
                    {/* Cliente + Colaborador */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <div className="flex items-center justify-between mb-1">
                                <Label htmlFor="schedule-client" className="mb-0">
                                    Cliente *
                                </Label>
                                <button
                                    type="button"
                                    onClick={() => setIsQuickClientOpen(true)}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:text-brand-dark dark:text-brand-light cursor-pointer"
                                >
                                    <UserPlus className="size-3.5" />
                                    Nuevo cliente
                                </button>
                            </div>
                            <Select
                                id="schedule-client"
                                options={clientOptions}
                                placeholder="Selecciona un cliente"
                                {...register("idClient")}
                            />
                            {errors.idClient && (
                                <ErrorMsgInput message={errors.idClient.message || ""} />
                            )}
                        </div>

                        <div>
                            <Label htmlFor="schedule-staff">Colaborador *</Label>
                            <Select
                                id="schedule-staff"
                                options={staffOptions}
                                placeholder="Selecciona quien atiende"
                                {...register("idStaff")}
                            />
                            {errors.idStaff && (
                                <ErrorMsgInput message={errors.idStaff.message || ""} />
                            )}
                        </div>
                    </div>

                    {/* Carrito interno de servicios */}
                    <div className="space-y-2.5 p-3.5 rounded-xl border border-gray/15 dark:border-white/10 bg-gray/3 dark:bg-white/2">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="schedule-service-picker" className="mb-0 inline-flex items-center gap-1.5">
                                <ShoppingBag className="size-3.5 text-brand" />
                                Servicios de la cita *
                            </Label>
                            {computedPreview.totalItems > 0 && (
                                <Badge color="primary" variant="light" size="xs" dot={false}>
                                    {computedPreview.totalItems} servicio{computedPreview.totalItems === 1 ? "" : "s"}
                                </Badge>
                            )}
                        </div>

                        <div className="flex items-center gap-2">
                            <div className="flex-1">
                                <Select
                                    id="schedule-service-picker"
                                    options={serviceOptions}
                                    placeholder="Selecciona un servicio para agregar..."
                                    value={servicePickerId}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        if (val) {
                                            handleAddServiceToCart(val);
                                        }
                                    }}
                                />
                            </div>
                        </div>

                        {errors.services?.message && (
                            <ErrorMsgInput message={errors.services.message} />
                        )}

                        {/* Lista de servicios agregados con controles de cantidad */}
                        {selectedServices.length > 0 && (
                            <div className="divide-y divide-gray/10 dark:divide-white/10 rounded-lg border border-gray/15 dark:border-white/10 bg-light-accent dark:bg-black-light overflow-hidden">
                                {selectedServices.map((item) => (
                                    <div
                                        key={item.idService}
                                        className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                                    >
                                        <div className="min-w-0 flex-1">
                                            <p className="font-semibold text-gray-dark dark:text-light-accent truncate">
                                                {item.name}
                                            </p>
                                            <div className="flex items-center gap-2 system-text-theme-muted text-[11px]">
                                                <span>{item.durationMinutes * item.quantity} min</span>
                                                <span>•</span>
                                                <span>{formatPrice(item.price, computedPreview.currency)} c/u</span>
                                                {item.discountPercent > 0 ? (
                                                    <span className="text-warning font-medium">
                                                        (-{item.discountPercent}%)
                                                    </span>
                                                ) : null}
                                            </div>
                                        </div>

                                        {/* Stepper cantidad */}
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => handleChangeQuantity(item.idService, -1)}
                                                className="flex size-6 items-center justify-center rounded-md border border-gray/20 dark:border-white/15 hover:bg-gray/10 dark:hover:bg-white/10 text-gray-dark dark:text-light-accent cursor-pointer"
                                                aria-label={`Disminuir cantidad de ${item.name}`}
                                            >
                                                <Minus className="size-3" />
                                            </button>
                                            <span className="w-5 text-center font-bold text-gray-dark dark:text-light-accent">
                                                {item.quantity}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => handleChangeQuantity(item.idService, 1)}
                                                className="flex size-6 items-center justify-center rounded-md border border-gray/20 dark:border-white/15 hover:bg-gray/10 dark:hover:bg-white/10 text-gray-dark dark:text-light-accent cursor-pointer"
                                                aria-label={`Aumentar cantidad de ${item.name}`}
                                            >
                                                <Plus className="size-3" />
                                            </button>
                                        </div>

                                        {/* Subtotal + Quitar */}
                                        <div className="flex items-center gap-2 shrink-0">
                                            <span className="font-bold text-gray-dark dark:text-light-accent min-w-16 text-right">
                                                {formatPrice(item.finalPrice, computedPreview.currency)}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveService(item.idService)}
                                                className="p-1 rounded-md text-gray hover:text-error hover:bg-error/10 transition-colors cursor-pointer"
                                                aria-label={`Quitar ${item.name}`}
                                            >
                                                <Trash2 className="size-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Fecha y Horas */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                            <Label htmlFor="schedule-date">Fecha *</Label>
                            <Input
                                id="schedule-date"
                                type="date"
                                {...register("date")}
                                error={Boolean(errors.date)}
                            />
                            {errors.date && (
                                <ErrorMsgInput message={errors.date.message || ""} />
                            )}
                        </div>

                        <div>
                            <Label htmlFor="schedule-time">Hora de inicio *</Label>
                            <Input
                                id="schedule-time"
                                type="time"
                                {...register("startTime")}
                                error={Boolean(errors.startTime)}
                            />
                            {errors.startTime && (
                                <ErrorMsgInput message={errors.startTime.message || ""} />
                            )}
                        </div>

                        <div>
                            <Label htmlFor="schedule-end-time">Hora de fin</Label>
                            <Input
                                id="schedule-end-time"
                                type="time"
                                {...register("endTime")}
                                error={Boolean(errors.endTime)}
                            />
                            <span className="block mt-1 text-[11px] system-text-theme-muted">
                                (La hora de fin puede ser seleccionada o no)
                            </span>
                            {errors.endTime && (
                                <ErrorMsgInput message={errors.endTime.message || ""} />
                            )}
                        </div>
                    </div>

                    {/* Resumen calculado (Duración acumulada, Hora fin y Total a cobrar) */}
                    {selectedServices.length > 0 && (
                        <div className="p-3 rounded-xl bg-brand/8 dark:bg-brand/15 border border-brand/20 flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="inline-flex items-center gap-1.5 text-gray-dark dark:text-light-accent font-medium">
                                <Clock className="size-4 text-brand dark:text-brand-light" />
                                {selectedStartTime || "--:--"} - {computedPreview.endTimeLabel}{" "}
                                {computedPreview.hasEndTime
                                    ? `(${computedPreview.duration} min)`
                                    : "(No especificada)"}
                            </span>

                            <span className="inline-flex items-center gap-1.5 font-bold text-gray-dark dark:text-light-accent">
                                <Tag className="size-3.5 text-brand dark:text-brand-light" />
                                Total: {formatPrice(computedPreview.finalPrice, computedPreview.currency)}
                            </span>
                        </div>
                    )}

                    {/* Estatus y Canal */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="appointment-status">Estatus</Label>
                            <Select
                                id="appointment-status"
                                options={STATUS_APPOINTMENT_CATALOG}
                                {...register("status")}
                            />
                        </div>

                        <div>
                            <Label htmlFor="appointment-source">Canal</Label>
                            <Select
                                id="appointment-source"
                                options={APPOINTMENT_SOURCE_CATALOG}
                                {...register("source")}
                            />
                        </div>
                    </div>

                    {/* Anticipo / Pago inicial opcional al crear (los cobros viven en payments) */}
                    {!isEditMode && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3 rounded-xl border border-gray/15 dark:border-white/10 bg-gray/3 dark:bg-white/2">
                            <div>
                                <Label htmlFor="appointment-initial-payment">
                                    Anticipo / Pago inicial (opcional)
                                </Label>
                                <Input
                                    id="appointment-initial-payment"
                                    type="number"
                                    min={0}
                                    step={10}
                                    placeholder="0"
                                    {...register("initialPaymentAmount", {
                                        setValueAs: (v) =>
                                            v === "" || v === null || Number.isNaN(Number(v))
                                                ? 0
                                                : Number(v),
                                    })}
                                />
                            </div>

                            <div>
                                <Label htmlFor="appointment-payment-method">Método de pago</Label>
                                <Select
                                    id="appointment-payment-method"
                                    options={PAYMENT_METHOD_CATALOG}
                                    {...register("initialPaymentMethod")}
                                />
                            </div>
                        </div>
                    )}

                    {/* Notas */}
                    <div>
                        <Label htmlFor="schedule-notes">Notas de la cita (opcional)</Label>
                        <TextArea
                            id="schedule-notes"
                            rows={2}
                            placeholder="Indicaciones generales o comentarios para esta cita..."
                            {...register("notes")}
                        />
                    </div>

                    {/* Acciones */}
                    <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray/15 dark:border-white/10">
                        <Button type="button" variant="outline" size="sm" onClick={onClose}>
                            Cancelar
                        </Button>
                        <Button type="submit" size="sm" disabled={isSaving}>
                            {isSaving ? (
                                <>
                                    <Loader2 className="size-4 animate-spin" />
                                    Guardando...
                                </>
                            ) : (
                                <>
                                    <Save className="size-4" />
                                    {isEditMode ? "Guardar cambios" : "Agendar cita"}
                                </>
                            )}
                        </Button>
                    </div>
                </form>
            </Modal>

            {/* Modal rápido para registrar cliente sin salir de la agenda */}
            <AddOrEditClientModal
                isOpen={isQuickClientOpen}
                onClose={() => setIsQuickClientOpen(false)}
                onSuccessFeedback={(msg) => {
                    queryClient.invalidateQueries({ queryKey: ["appointments-modal-clients"] });
                    onSuccessFeedback?.(msg);
                }}
                onErrorFeedback={onErrorFeedback}
            />
        </>
    );
};

export default AddOrEditAppointmentsModal;
