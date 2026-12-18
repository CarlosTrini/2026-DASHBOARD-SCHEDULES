// import { apiClient } from "@/lib/axios";
import { addMinutes, areIntervalsOverlapping, isToday, parseISO } from "date-fns";
import type {
    Appointments,
    AppointmentServiceItem,
    Payment,
    PaymentKind,
    PaymentMethod,
    PaymentStatusAppointment,
    StatusAppointment,
} from "@/types/systemTypes";
import {
    mockAppointments,
    mockClients,
    mockDelay,
    mockHeadquarters,
    mockOrganizations,
    mockPayments,
    mockServices,
    mockStaff,
} from "@/utils/fakeData";
import { makePagination } from "@/lib/api/paginationApi";
import type { ResponseDataPaginated } from "@/types/apiTypes";
import { getDateInfo } from "@/utils/dates";

export interface AppointmentEnriched extends Appointments {
    clientName: string;
    clientPhone: string;
    staffName: string;
    serviceName: string;
    headquarterName: string;
    payments: Payment[];
    amountPaid: number;
    paymentStatus: PaymentStatusAppointment;
}

export interface AppointmentMetrics {
    total: number;
    today: number;
    confirmed: number;
    pending: number;
    completed: number;
    cancelled: number;
    estimatedRevenue: number;
    completionRate: number;
}

export type AppointmentPayload = Omit<
    Appointments,
    "id" | "durationMinutes" | "price" | "finalPrice" | "amountPaid" | "paymentStatus" | "createdAt" | "updatedAt"
> & {
    id?: string;
    durationMinutes?: number;
    price?: number;
    finalPrice?: number;
    initialPaymentAmount?: number;
    initialPaymentMethod?: PaymentMethod;
    createdAt?: string;
    updatedAt?: string;
};

export interface AddPaymentPayload {
    idAppointment: string;
    idOrganization: string;
    kind: PaymentKind;
    method: PaymentMethod;
    amount: number;
    currency?: string;
    reference?: string;
    notes?: string;
    receivedByStaffId?: string | null;
}

const formatServicesSummary = (items: AppointmentServiceItem[]): string => {
    if (!items || items.length === 0) return "Sin servicios";
    return items
        .map((item) => (item.quantity > 1 ? `${item.name} (x${item.quantity})` : item.name))
        .join(" + ");
};

// Reconstruye snapshots autoritativos desde el catálogo de servicios (comportamiento del backend real)
const resolveServiceSnapshots = (items: AppointmentServiceItem[]): {
    resolvedItems: AppointmentServiceItem[];
    durationMinutes: number;
    basePrice: number;
    finalPrice: number;
} => {
    const resolvedItems = items.map((item) => {
        const catalogService = mockServices.find((s) => s.id === item.idService);
        const unitPrice = catalogService ? catalogService.price : item.price;
        const unitDiscount = catalogService ? catalogService.discountPercent : item.discountPercent;
        const unitDuration = catalogService ? catalogService.durationMinutes : item.durationMinutes;
        const unitWithDiscount =
            unitDiscount > 0 ? unitPrice * (1 - unitDiscount / 100) : unitPrice;
        return {
            idService: item.idService,
            name: catalogService ? catalogService.name : item.name,
            quantity: item.quantity,
            durationMinutes: unitDuration,
            price: unitPrice,
            discountPercent: unitDiscount,
            finalPrice: Math.round(unitWithDiscount * item.quantity * 100) / 100,
        };
    });

    const durationMinutes = resolvedItems.reduce(
        (acc, it) => acc + it.durationMinutes * it.quantity,
        0
    );
    const basePrice = resolvedItems.reduce(
        (acc, it) => acc + it.price * it.quantity,
        0
    );
    const finalPrice =
        Math.round(resolvedItems.reduce((acc, it) => acc + it.finalPrice, 0) * 100) / 100;

    return { resolvedItems, durationMinutes, basePrice, finalPrice };
};

// Deriva amountPaid y paymentStatus desde mockPayments (espejo de vista v_appointment_summaries)
const derivePaymentSummary = (
    idAppointment: string,
    finalPrice: number
): { payments: Payment[]; amountPaid: number; paymentStatus: PaymentStatusAppointment } => {
    const payments = mockPayments
        .filter((pm) => pm.idAppointment === idAppointment)
        .sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime());

    const totalPaid = payments
        .filter((pm) => pm.kind === "payment")
        .reduce((acc, pm) => acc + pm.amount, 0);
    const totalRefunded = payments
        .filter((pm) => pm.kind === "refund")
        .reduce((acc, pm) => acc + pm.amount, 0);
    const amountPaid = Math.round((totalPaid - totalRefunded) * 100) / 100;

    let paymentStatus: PaymentStatusAppointment = "pending";
    if (totalRefunded > 0 && amountPaid <= 0) {
        paymentStatus = "refunded";
    } else if (amountPaid >= finalPrice && totalPaid > 0) {
        paymentStatus = "paid";
    } else if (amountPaid > 0) {
        paymentStatus = "partial";
    }

    return { payments, amountPaid, paymentStatus };
};

const enrichAppointment = (appointment: Appointments): AppointmentEnriched => {
    const client = mockClients.find((c) => c.id === appointment.idClient);
    const staff = mockStaff.find((s) => s.id === appointment.idStaff);
    const hq = mockHeadquarters.find((h) => h.id === appointment.idHeadquarter);
    const { payments, amountPaid, paymentStatus } = derivePaymentSummary(
        appointment.id,
        appointment.finalPrice
    );

    return {
        ...appointment,
        amountPaid,
        paymentStatus,
        payments,
        clientName: client ? `${client.name} ${client.lastName}` : "Cliente no encontrado",
        clientPhone: client?.phone || "",
        staffName: staff ? `${staff.name} ${staff.lastName}` : "Sin asignar",
        serviceName: formatServicesSummary(appointment.services),
        headquarterName: hq?.name || "Sede",
    };
};

const hasStaffOverlap = (
    idStaff: string,
    startAt: string,
    endAt?: string,
    durationMinutes: number = 30,
    excludeAppointmentId?: string
): boolean => {
    const newStart = parseISO(startAt);
    const newEnd = endAt ? parseISO(endAt) : addMinutes(newStart, durationMinutes || 30);

    return mockAppointments.some((a) => {
        if (a.id === excludeAppointmentId) return false;
        if (a.idStaff !== idStaff) return false;
        if (a.status === "cancelled" || a.status === "no_show") return false;

        try {
            const existingStart = parseISO(a.startAt);
            const existingEnd = a.endAt
                ? parseISO(a.endAt)
                : addMinutes(existingStart, a.durationMinutes || 30);
            return areIntervalsOverlapping(
                { start: newStart, end: newEnd },
                { start: existingStart, end: existingEnd },
                { inclusive: false }
            );
        } catch {
            return false;
        }
    });
};

export const AppointmentsActionService = {
    getAllAppointments: async function (
        page: number = 1,
        limit: number = 10,
        idHq?: string,
        idOrg?: string
    ): Promise<ResponseDataPaginated<AppointmentEnriched>> {
        await mockDelay(400);
        try {
            const filtered = mockAppointments
                .filter((a) => {
                    const matchesHq = idHq ? a.idHeadquarter === idHq : true;
                    const matchesOrg = idOrg ? a.idOrganization === idOrg : true;
                    return matchesHq && matchesOrg;
                })
                .sort(
                    (a, b) =>
                        new Date(b.startAt).getTime() - new Date(a.startAt).getTime()
                )
                .map(enrichAppointment);

            return makePagination<AppointmentEnriched>({
                items: filtered,
                page,
                limit,
            });
        } catch (error) {
            console.error("getAllAppointments =>", error);
            throw error;
        }
    },

    getAppointmentsCalendar: async function (
        idHq?: string,
        idOrg?: string,
        idStaff?: string
    ): Promise<AppointmentEnriched[]> {
        await mockDelay(350);
        try {
            return mockAppointments
                .filter((a) => {
                    const matchesHq = idHq ? a.idHeadquarter === idHq : true;
                    const matchesOrg = idOrg ? a.idOrganization === idOrg : true;
                    const matchesStaff = idStaff ? a.idStaff === idStaff : true;
                    return matchesHq && matchesOrg && matchesStaff;
                })
                .map(enrichAppointment);
        } catch (error) {
            console.error("getAppointmentsCalendar =>", error);
            throw error;
        }
    },

    getAppointmentMetrics: async function (
        idHq?: string,
        idOrg?: string
    ): Promise<AppointmentMetrics> {
        await mockDelay(350);
        try {
            const filtered = mockAppointments.filter((a) => {
                const matchesHq = idHq ? a.idHeadquarter === idHq : true;
                const matchesOrg = idOrg ? a.idOrganization === idOrg : true;
                return matchesHq && matchesOrg;
            });

            const total = filtered.length;
            const today = filtered.filter((a) => {
                try {
                    return isToday(parseISO(a.startAt));
                } catch {
                    return false;
                }
            }).length;

            const confirmed = filtered.filter(
                (a) => a.status === "confirmed" || a.status === "in_progress"
            ).length;
            const pending = filtered.filter((a) => a.status === "pending").length;
            const completed = filtered.filter((a) => a.status === "completed").length;
            const cancelled = filtered.filter(
                (a) => a.status === "cancelled" || a.status === "no_show"
            ).length;

            const estimatedRevenue = filtered
                .filter((a) => a.status !== "cancelled" && a.status !== "no_show")
                .reduce((acc, a) => acc + a.finalPrice, 0);

            const activePool = total - cancelled;
            const completionRate =
                activePool > 0 ? Math.round(((confirmed + completed) / activePool) * 100) : 0;

            return {
                total,
                today,
                confirmed,
                pending,
                completed,
                cancelled,
                estimatedRevenue,
                completionRate,
            };
        } catch (error) {
            console.error("getAppointmentMetrics =>", error);
            throw error;
        }
    },

    createAppointment: async function (
        payload: AppointmentPayload
    ): Promise<AppointmentEnriched> {
        await mockDelay(450);
        try {
            if (!payload) throw new Error("No se recibió la información de la cita");

            const { resolvedItems, durationMinutes, basePrice, finalPrice } =
                resolveServiceSnapshots(payload.services);

            if (hasStaffOverlap(payload.idStaff, payload.startAt, payload.endAt, durationMinutes)) {
                throw new Error(
                    "El colaborador seleccionado ya tiene una cita programada en ese horario"
                );
            }

            const now = getDateInfo().iso;
            const org = mockOrganizations.find((o) => o.id === payload.idOrganization);
            const currency = org?.defaultCurrency || payload.currency || "MXN";
            const {
                initialPaymentAmount,
                initialPaymentMethod,
                id: _omitId,
                ...cleanPayload
            } = payload;

            const newAppointment: Appointments = {
                ...cleanPayload,
                id: crypto.randomUUID(),
                services: resolvedItems,
                durationMinutes,
                price: basePrice,
                discountPercent: cleanPayload.discountPercent ?? 0,
                finalPrice,
                currency,
                cancelledAt: cleanPayload.status === "cancelled" ? now : null,
                createdAt: now,
                updatedAt: now,
            };

            mockAppointments.unshift(newAppointment);

            // Si se registró anticipo / pago inicial al crear, insertarlo en mockPayments
            if (initialPaymentAmount && initialPaymentAmount > 0) {
                mockPayments.unshift({
                    id: crypto.randomUUID(),
                    idOrganization: newAppointment.idOrganization,
                    idAppointment: newAppointment.id,
                    kind: "payment",
                    method: initialPaymentMethod || "cash",
                    amount: initialPaymentAmount,
                    currency,
                    notes: "Pago inicial al agendar",
                    paidAt: now,
                    receivedByStaffId: cleanPayload.createdByStaffId ?? null,
                    createdAt: now,
                });
            }

            return enrichAppointment(newAppointment);
        } catch (error) {
            console.error("createAppointment =>", error);
            throw error;
        }
    },

    updateAppointment: async function (
        payload: AppointmentPayload
    ): Promise<AppointmentEnriched> {
        await mockDelay(400);
        try {
            if (!payload?.id) throw new Error("El id de la cita es requerido");

            const { resolvedItems, durationMinutes, basePrice, finalPrice } =
                resolveServiceSnapshots(payload.services);

            if (
                hasStaffOverlap(
                    payload.idStaff,
                    payload.startAt,
                    payload.endAt,
                    durationMinutes,
                    payload.id
                )
            ) {
                throw new Error(
                    "El colaborador ya tiene otra cita empalmada en ese horario"
                );
            }

            const now = getDateInfo().iso;
            const idx = mockAppointments.findIndex((a) => a.id === payload.id);
            if (idx === -1) throw new Error("No se encontró la cita a actualizar");

            const {
                initialPaymentAmount: _ipa,
                initialPaymentMethod: _ipm,
                ...cleanPayload
            } = payload;

            mockAppointments[idx] = {
                ...mockAppointments[idx],
                ...cleanPayload,
                id: mockAppointments[idx].id,
                services: resolvedItems,
                durationMinutes,
                price: basePrice,
                finalPrice,
                cancelledAt:
                    cleanPayload.status === "cancelled"
                        ? mockAppointments[idx].cancelledAt || now
                        : null,
                createdAt: mockAppointments[idx].createdAt,
                updatedAt: now,
            };

            return enrichAppointment(mockAppointments[idx]);
        } catch (error) {
            console.error("updateAppointment =>", error);
            throw error;
        }
    },

    updateAppointmentStatus: async function (
        idAppointment: string,
        status: StatusAppointment,
        cancellationReason?: string
    ): Promise<AppointmentEnriched> {
        await mockDelay(300);
        try {
            const idx = mockAppointments.findIndex((a) => a.id === idAppointment);
            if (idx === -1) throw new Error("No se encontró la cita");

            const now = getDateInfo().iso;

            mockAppointments[idx] = {
                ...mockAppointments[idx],
                status,
                cancellationReason:
                    status === "cancelled"
                        ? cancellationReason || mockAppointments[idx].cancellationReason
                        : undefined,
                cancelledAt: status === "cancelled" ? now : null,
                updatedAt: now,
            };

            // Nota 3FN: noShowCount y lastVisitAt se derivan automáticamente en ClientsActionService (v_client_stats)
            return enrichAppointment(mockAppointments[idx]);
        } catch (error) {
            console.error("updateAppointmentStatus =>", error);
            throw error;
        }
    },

    updateAppointmentServices: async function (
        idAppointment: string,
        services: AppointmentServiceItem[]
    ): Promise<AppointmentEnriched> {
        await mockDelay(300);
        try {
            if (!idAppointment) throw new Error("El id de la cita es requerido");
            if (!services || services.length === 0) {
                throw new Error("La cita debe incluir al menos un servicio");
            }

            const idx = mockAppointments.findIndex((a) => a.id === idAppointment);
            if (idx === -1) throw new Error("No se encontró la cita");

            const { resolvedItems, durationMinutes, basePrice, finalPrice } =
                resolveServiceSnapshots(services);

            const newEndAt = mockAppointments[idx].endAt
                ? addMinutes(
                      parseISO(mockAppointments[idx].startAt),
                      durationMinutes
                  ).toISOString()
                : undefined;

            mockAppointments[idx] = {
                ...mockAppointments[idx],
                services: resolvedItems,
                durationMinutes,
                endAt: newEndAt,
                price: basePrice,
                finalPrice,
                updatedAt: getDateInfo().iso,
            };

            return enrichAppointment(mockAppointments[idx]);
        } catch (error) {
            console.error("updateAppointmentServices =>", error);
            throw error;
        }
    },

    addAppointmentPayment: async function (
        payload: AddPaymentPayload
    ): Promise<AppointmentEnriched> {
        await mockDelay(300);
        try {
            if (!payload.idAppointment) throw new Error("El id de la cita es requerido");
            if (!payload.amount || payload.amount <= 0) {
                throw new Error("El monto debe ser mayor a 0");
            }

            const apt = mockAppointments.find((a) => a.id === payload.idAppointment);
            if (!apt) throw new Error("No se encontró la cita");

            const now = getDateInfo().iso;
            const newPayment: Payment = {
                id: crypto.randomUUID(),
                idOrganization: payload.idOrganization || apt.idOrganization,
                idAppointment: apt.id,
                kind: payload.kind,
                method: payload.method,
                amount: Math.round(payload.amount * 100) / 100,
                currency: payload.currency || apt.currency || "MXN",
                reference: payload.reference?.trim() || undefined,
                notes: payload.notes?.trim() || undefined,
                paidAt: now,
                receivedByStaffId: payload.receivedByStaffId ?? null,
                createdAt: now,
            };

            mockPayments.unshift(newPayment);
            return enrichAppointment(apt);
        } catch (error) {
            console.error("addAppointmentPayment =>", error);
            throw error;
        }
    },

    deleteAppointment: async function (idAppointment: string): Promise<void> {
        await mockDelay(350);
        try {
            if (!idAppointment) throw new Error("No se recibió el id de la cita");
            const idx = mockAppointments.findIndex((a) => a.id === idAppointment);
            if (idx !== -1) {
                mockAppointments.splice(idx, 1);
            }
        } catch (error) {
            console.error("deleteAppointment =>", error);
            throw error;
        }
    },
};
