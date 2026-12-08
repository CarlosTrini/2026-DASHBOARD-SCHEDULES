'use client';

import React, { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueries, useQueryClient } from "@tanstack/react-query";
import { addMinutes, format, parseISO } from "date-fns";
import {
    CalendarPlus,
    Clock,
    Loader2,
    Save,
    Tag,
    UserPlus,
} from "lucide-react";

import { SchedulesActionService, type ScheduleEnriched } from "../services";
import {
    AddUpdateScheduleData,
    AddUpdateScheduleDefault,
    AddUpdateScheduleSchema,
} from "../schemas/AddUpdateScheduleSchema";
import { ClientsActionService } from "../../clients/services";
import { ServicesActionService } from "../../services/services";
import { StaffActionService } from "../../staff/services";
import AddOrEditClientModal from "../../clients/components/AddOrEditClientModal";
import { useUserStore } from "@/store/useUserStore";
import { useHeadquarterStore } from "@/store/useHeadquarterStore";
import {
    PAYMENT_STATUS_CATALOG,
    SCHEDULE_SOURCE_CATALOG,
    STATUS_SCHEDULE_CATALOG,
} from "@/utils/systemCatalogs";

import { Modal } from "@/components/ui/modal";
import Input from "@/components/form/input/InputField";
import TextArea from "@/components/form/input/TextArea";
import Label from "@/components/form/Label";
import Select from "@/components/form/select/Select";
import ErrorMsgInput from "@/components/form/ErrorMsgInput";
import Button from "@/components/ui/button/Button";

interface Props {
    isOpen: boolean;
    onClose: () => void;
    scheduleToEdit?: ScheduleEnriched | null;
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

const AddOrEditScheduleModal: React.FC<Props> = ({
    isOpen,
    onClose,
    scheduleToEdit = null,
    initialDate,
    initialStartTime,
    onSuccessFeedback,
    onErrorFeedback,
}) => {
    const isEditMode = Boolean(scheduleToEdit?.id);
    const { userInfo } = useUserStore();
    const { currentHeadquarter } = useHeadquarterStore();
    const queryClient = useQueryClient();

    const [isQuickClientOpen, setIsQuickClientOpen] = useState(false);

    // Consultas de catálogos (clientes, servicios y staff de la sede activa)
    const [clientsQuery, servicesQuery, staffQuery] = useQueries({
        queries: [
            {
                queryKey: ["schedules-modal-clients", userInfo?.idOrganization],
                queryFn: () =>
                    ClientsActionService.getAllClients(1, 200, userInfo?.idOrganization).then(
                        (r) => r.docs
                    ),
                enabled: isOpen,
            },
            {
                queryKey: ["schedules-modal-services", currentHeadquarter?.id],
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
                queryKey: ["schedules-modal-staff", currentHeadquarter?.id],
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
        formState: { errors },
    } = useForm<AddUpdateScheduleData>({
        resolver: zodResolver(AddUpdateScheduleSchema),
        defaultValues: AddUpdateScheduleDefault,
    });

    const selectedServiceId = watch("idService");
    const selectedDate = watch("date");
    const selectedStartTime = watch("startTime");

    const selectedService = useMemo(
        () => services.find((s) => s.id === selectedServiceId),
        [services, selectedServiceId]
    );

    // Filtrar staff habilitado para el servicio si el servicio define idStaff
    const availableStaff = useMemo(() => {
        if (!selectedService?.idStaff || selectedService.idStaff.length === 0) {
            return staffList;
        }
        const filtered = staffList.filter((st) =>
            selectedService.idStaff!.includes(st.id)
        );
        return filtered.length > 0 ? filtered : staffList;
    }, [staffList, selectedService]);

    // Cálculo de hora de término y precio final en tiempo real
    const computedPreview = useMemo(() => {
        const duration = selectedService?.durationMinutes || scheduleToEdit?.durationMinutes || 30;
        const basePrice = selectedService?.price ?? scheduleToEdit?.price ?? 0;
        const discount = selectedService ? selectedService.discount : (scheduleToEdit?.discount ?? null);
        const finalPrice =
            discount && discount > 0
                ? Math.round(basePrice * (1 - discount / 100) * 100) / 100
                : basePrice;

        let endTimeLabel = "--:--";
        if (selectedDate && selectedStartTime) {
            try {
                const start = new Date(`${selectedDate}T${selectedStartTime}:00`);
                endTimeLabel = format(addMinutes(start, duration), "HH:mm");
            } catch {
                endTimeLabel = "--:--";
            }
        }

        return {
            duration,
            basePrice,
            discount,
            finalPrice,
            currency: selectedService?.currency || scheduleToEdit?.currency || "MXN",
            endTimeLabel,
        };
    }, [selectedService, scheduleToEdit, selectedDate, selectedStartTime]);

    // Resetear formulario al abrir modal
    useEffect(() => {
        if (!isOpen) return;

        if (scheduleToEdit) {
            const startObj = parseISO(scheduleToEdit.startAt);
            reset({
                id: scheduleToEdit.id,
                idClient: scheduleToEdit.idClient,
                idService: scheduleToEdit.idService,
                idStaff: scheduleToEdit.idStaff,
                date: format(startObj, "yyyy-MM-dd"),
                startTime: format(startObj, "HH:mm"),
                status: scheduleToEdit.status,
                source: scheduleToEdit.source || "admin",
                paymentStatus: scheduleToEdit.paymentStatus || "pending",
                notes: scheduleToEdit.notes || "",
            });
        } else {
            reset({
                ...AddUpdateScheduleDefault,
                date: initialDate || format(new Date(), "yyyy-MM-dd"),
                startTime: initialStartTime || "10:00",
            });
        }
    }, [isOpen, scheduleToEdit, initialDate, initialStartTime, reset]);

    // MUTATION
    const { mutate: saveSchedule, isPending: isSaving } = useMutation({
        mutationKey: [isEditMode ? "update-schedule" : "create-schedule"],
        mutationFn: async (data: AddUpdateScheduleData) => {
            const start = new Date(`${data.date}T${data.startTime}:00`);
            const end = addMinutes(start, computedPreview.duration);

            const payload = {
                id: data.id || undefined,
                idOrganization: userInfo?.idOrganization || "org_dental_sonrisas_01",
                idHeadquarter: currentHeadquarter?.id || "11111111-1111-4111-8111-111111111101",
                idClient: data.idClient,
                idStaff: data.idStaff,
                idService: data.idService,
                status: data.status,
                source: data.source,
                startAt: start.toISOString(),
                endAt: end.toISOString(),
                durationMinutes: computedPreview.duration,
                price: computedPreview.basePrice,
                discount: computedPreview.discount,
                finalPrice: computedPreview.finalPrice,
                currency: computedPreview.currency,
                paymentStatus: data.paymentStatus,
                reminderSent: scheduleToEdit?.reminderSent ?? false,
                notes: data.notes || undefined,
            };

            if (isEditMode) {
                return SchedulesActionService.updateSchedule(payload);
            }
            return SchedulesActionService.createSchedule(payload);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["schedules-calendar"] });
            queryClient.invalidateQueries({ queryKey: ["schedules-table"] });
            queryClient.invalidateQueries({ queryKey: ["schedules-metrics"] });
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

    const staffOptions = availableStaff.map((st) => ({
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
                    onSubmit={handleSubmit((data) => saveSchedule(data))}
                    className="space-y-4"
                >
                    {/* Cliente + Botón rápido nuevo cliente */}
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

                    {/* Servicio y Colaborador */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="schedule-service">Servicio *</Label>
                            <Select
                                id="schedule-service"
                                options={serviceOptions}
                                placeholder="Selecciona un servicio"
                                {...register("idService")}
                            />
                            {errors.idService && (
                                <ErrorMsgInput message={errors.idService.message || ""} />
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

                    {/* Fecha y Hora */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                    </div>

                    {/* Resumen calculado (Duración, Hora fin y Precio final) */}
                    {selectedServiceId && (
                        <div className="p-3 rounded-xl bg-brand/8 dark:bg-brand/15 border border-brand/20 flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="inline-flex items-center gap-1.5 text-gray-dark dark:text-light-accent font-medium">
                                <Clock className="size-4 text-brand dark:text-brand-light" />
                                {selectedStartTime || "--:--"} - {computedPreview.endTimeLabel} ({computedPreview.duration} min)
                            </span>

                            <span className="inline-flex items-center gap-1.5 font-bold text-gray-dark dark:text-light-accent">
                                <Tag className="size-3.5 text-brand dark:text-brand-light" />
                                Total: {formatPrice(computedPreview.finalPrice, computedPreview.currency)}
                                {computedPreview.discount ? (
                                    <span className="text-[11px] font-medium text-warning">
                                        (-{computedPreview.discount}%)
                                    </span>
                                ) : null}
                            </span>
                        </div>
                    )}

                    {/* Estatus, Pago y Canal */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                            <Label htmlFor="schedule-status">Estatus</Label>
                            <Select
                                id="schedule-status"
                                options={STATUS_SCHEDULE_CATALOG}
                                {...register("status")}
                            />
                        </div>

                        <div>
                            <Label htmlFor="schedule-payment">Estado de pago</Label>
                            <Select
                                id="schedule-payment"
                                options={PAYMENT_STATUS_CATALOG}
                                {...register("paymentStatus")}
                            />
                        </div>

                        <div>
                            <Label htmlFor="schedule-source">Canal</Label>
                            <Select
                                id="schedule-source"
                                options={SCHEDULE_SOURCE_CATALOG}
                                {...register("source")}
                            />
                        </div>
                    </div>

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
                    queryClient.invalidateQueries({ queryKey: ["schedules-modal-clients"] });
                    onSuccessFeedback?.(msg);
                }}
                onErrorFeedback={onErrorFeedback}
            />
        </>
    );
};

export default AddOrEditScheduleModal;
