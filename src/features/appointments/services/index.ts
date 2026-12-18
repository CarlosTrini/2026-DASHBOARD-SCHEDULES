// import { apiClient } from "@/lib/axios";
import { addMinutes, areIntervalsOverlapping, isToday, parseISO } from "date-fns";
import type { Appointments, AppointmentServiceItem, StatusAppointment } from "@/types/systemTypes";
import {
    mockClients,
    mockDelay,
    mockHeadquarters,
    mockAppointments,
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

export type AppointmentPayload = Omit<Appointments, "id" | "createdAt" | "updatedAt"> & {
    id?: string;
    createdAt?: string;
    updatedAt?: string;
};

const formatServicesSummary = (items: AppointmentServiceItem[]): string => {
    if (!items || items.length === 0) return "Sin servicios";
    return items
        .map((item) => (item.quantity > 1 ? `${item.name} (x${item.quantity})` : item.name))
        .join(" + ");
};

const enrichAppointment = (appointment: Appointments): AppointmentEnriched => {
    const client = mockClients.find((c) => c.id === appointment.idClient);
    const staff = mockStaff.find((s) => s.id === appointment.idStaff);
    const hq = mockHeadquarters.find((h) => h.id === appointment.idHeadquarter);

    return {
        ...appointment,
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

            if (hasStaffOverlap(payload.idStaff, payload.startAt, payload.endAt, payload.durationMinutes)) {
                throw new Error(
                    "El colaborador seleccionado ya tiene una cita programada en ese horario"
                );
            }

            const now = getDateInfo().iso;
            const newAppointment: Appointments = {
                ...payload,
                id: crypto.randomUUID(),
                createdAt: now,
                updatedAt: now,
            };

            mockAppointments.unshift(newAppointment);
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

            if (
                hasStaffOverlap(
                    payload.idStaff,
                    payload.startAt,
                    payload.endAt,
                    payload.durationMinutes,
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

            mockAppointments[idx] = {
                ...mockAppointments[idx],
                ...payload,
                id: mockAppointments[idx].id,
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

            const prevStatus = mockAppointments[idx].status;
            const now = getDateInfo().iso;

            mockAppointments[idx] = {
                ...mockAppointments[idx],
                status,
                cancellationReason:
                    status === "cancelled"
                        ? cancellationReason || mockAppointments[idx].cancellationReason
                        : mockAppointments[idx].cancellationReason,
                updatedAt: now,
            };

            // Sincronización automática con el cliente (lastVisitAt / noShowCount)
            const clientIdx = mockClients.findIndex(
                (c) => c.id === mockAppointments[idx].idClient
            );
            if (clientIdx !== -1) {
                if (status === "completed") {
                    mockClients[clientIdx] = {
                        ...mockClients[clientIdx],
                        lastVisitAt: mockAppointments[idx].endAt || mockAppointments[idx].startAt,
                        updatedAt: now,
                    };
                } else if (status === "no_show" && prevStatus !== "no_show") {
                    mockClients[clientIdx] = {
                        ...mockClients[clientIdx],
                        noShowCount: (mockClients[clientIdx].noShowCount || 0) + 1,
                        updatedAt: now,
                    };
                }
            }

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

            const totalDuration = services.reduce(
                (acc, item) => acc + item.durationMinutes * item.quantity,
                0
            );
            const basePrice = services.reduce(
                (acc, item) => acc + item.price * item.quantity,
                0
            );
            const finalPrice =
                Math.round(
                    services.reduce((acc, item) => acc + item.finalPrice, 0) * 100
                ) / 100;

            const newEndAt = mockAppointments[idx].endAt
                ? addMinutes(
                      parseISO(mockAppointments[idx].startAt),
                      totalDuration
                  ).toISOString()
                : undefined;

            mockAppointments[idx] = {
                ...mockAppointments[idx],
                services,
                durationMinutes: totalDuration,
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
