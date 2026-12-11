// import { apiClient } from "@/lib/axios";
import { addMinutes, areIntervalsOverlapping, isToday, parseISO } from "date-fns";
import type { Schedule, ScheduleServiceItem, StatusSchedule } from "@/types/systemTypes";
import {
    mockClients,
    mockDelay,
    mockHeadquarters,
    mockSchedules,
    mockStaff,
} from "@/utils/fakeData";
import { makePagination } from "@/lib/api/paginationApi";
import type { ResponseDataPaginated } from "@/types/apiTypes";
import { getDateInfo } from "@/utils/dates";

export interface ScheduleEnriched extends Schedule {
    clientName: string;
    clientPhone: string;
    staffName: string;
    serviceName: string;
    headquarterName: string;
}

export interface ScheduleMetrics {
    total: number;
    today: number;
    confirmed: number;
    pending: number;
    completed: number;
    cancelled: number;
    estimatedRevenue: number;
    completionRate: number;
}

export type SchedulePayload = Omit<Schedule, "id" | "createdAt" | "updatedAt"> & {
    id?: string;
    createdAt?: string;
    updatedAt?: string;
};

const formatServicesSummary = (items: ScheduleServiceItem[]): string => {
    if (!items || items.length === 0) return "Sin servicios";
    return items
        .map((item) => (item.quantity > 1 ? `${item.name} (x${item.quantity})` : item.name))
        .join(" + ");
};

const enrichSchedule = (schedule: Schedule): ScheduleEnriched => {
    const client = mockClients.find((c) => c.id === schedule.idClient);
    const staff = mockStaff.find((s) => s.id === schedule.idStaff);
    const hq = mockHeadquarters.find((h) => h.id === schedule.idHeadquarter);

    return {
        ...schedule,
        clientName: client ? `${client.name} ${client.lastName}` : "Cliente no encontrado",
        clientPhone: client?.phone || "",
        staffName: staff ? `${staff.name} ${staff.lastName}` : "Sin asignar",
        serviceName: formatServicesSummary(schedule.services),
        headquarterName: hq?.name || "Sede",
    };
};

const hasStaffOverlap = (
    idStaff: string,
    startAt: string,
    endAt?: string,
    durationMinutes: number = 30,
    excludeScheduleId?: string
): boolean => {
    const newStart = parseISO(startAt);
    const newEnd = endAt ? parseISO(endAt) : addMinutes(newStart, durationMinutes || 30);

    return mockSchedules.some((s) => {
        if (s.id === excludeScheduleId) return false;
        if (s.idStaff !== idStaff) return false;
        if (s.status === "cancelled" || s.status === "no_show") return false;

        try {
            const existingStart = parseISO(s.startAt);
            const existingEnd = s.endAt
                ? parseISO(s.endAt)
                : addMinutes(existingStart, s.durationMinutes || 30);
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

export const SchedulesActionService = {
    getAllSchedules: async function (
        page: number = 1,
        limit: number = 10,
        idHq?: string,
        idOrg?: string
    ): Promise<ResponseDataPaginated<ScheduleEnriched>> {
        await mockDelay(400);
        try {
            const filtered = mockSchedules
                .filter((s) => {
                    const matchesHq = idHq ? s.idHeadquarter === idHq : true;
                    const matchesOrg = idOrg ? s.idOrganization === idOrg : true;
                    return matchesHq && matchesOrg;
                })
                .sort(
                    (a, b) =>
                        new Date(b.startAt).getTime() - new Date(a.startAt).getTime()
                )
                .map(enrichSchedule);

            return makePagination<ScheduleEnriched>({
                items: filtered,
                page,
                limit,
            });
        } catch (error) {
            console.error("getAllSchedules =>", error);
            throw error;
        }
    },

    getSchedulesCalendar: async function (
        idHq?: string,
        idOrg?: string,
        idStaff?: string
    ): Promise<ScheduleEnriched[]> {
        await mockDelay(350);
        try {
            return mockSchedules
                .filter((s) => {
                    const matchesHq = idHq ? s.idHeadquarter === idHq : true;
                    const matchesOrg = idOrg ? s.idOrganization === idOrg : true;
                    const matchesStaff = idStaff ? s.idStaff === idStaff : true;
                    return matchesHq && matchesOrg && matchesStaff;
                })
                .map(enrichSchedule);
        } catch (error) {
            console.error("getSchedulesCalendar =>", error);
            throw error;
        }
    },

    getScheduleMetrics: async function (
        idHq?: string,
        idOrg?: string
    ): Promise<ScheduleMetrics> {
        await mockDelay(350);
        try {
            const filtered = mockSchedules.filter((s) => {
                const matchesHq = idHq ? s.idHeadquarter === idHq : true;
                const matchesOrg = idOrg ? s.idOrganization === idOrg : true;
                return matchesHq && matchesOrg;
            });

            const total = filtered.length;
            const today = filtered.filter((s) => {
                try {
                    return isToday(parseISO(s.startAt));
                } catch {
                    return false;
                }
            }).length;

            const confirmed = filtered.filter(
                (s) => s.status === "confirmed" || s.status === "in_progress"
            ).length;
            const pending = filtered.filter((s) => s.status === "pending").length;
            const completed = filtered.filter((s) => s.status === "completed").length;
            const cancelled = filtered.filter(
                (s) => s.status === "cancelled" || s.status === "no_show"
            ).length;

            const estimatedRevenue = filtered
                .filter((s) => s.status !== "cancelled" && s.status !== "no_show")
                .reduce((acc, s) => acc + s.finalPrice, 0);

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
            console.error("getScheduleMetrics =>", error);
            throw error;
        }
    },

    createSchedule: async function (
        payload: SchedulePayload
    ): Promise<ScheduleEnriched> {
        await mockDelay(450);
        try {
            if (!payload) throw new Error("No se recibió la información de la cita");

            if (hasStaffOverlap(payload.idStaff, payload.startAt, payload.endAt, payload.durationMinutes)) {
                throw new Error(
                    "El colaborador seleccionado ya tiene una cita programada en ese horario"
                );
            }

            const now = getDateInfo().iso;
            const newSchedule: Schedule = {
                ...payload,
                id: crypto.randomUUID(),
                createdAt: now,
                updatedAt: now,
            };

            mockSchedules.unshift(newSchedule);
            return enrichSchedule(newSchedule);
        } catch (error) {
            console.error("createSchedule =>", error);
            throw error;
        }
    },

    updateSchedule: async function (
        payload: SchedulePayload
    ): Promise<ScheduleEnriched> {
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
            const idx = mockSchedules.findIndex((s) => s.id === payload.id);
            if (idx === -1) throw new Error("No se encontró la cita a actualizar");

            mockSchedules[idx] = {
                ...mockSchedules[idx],
                ...payload,
                id: mockSchedules[idx].id,
                createdAt: mockSchedules[idx].createdAt,
                updatedAt: now,
            };

            return enrichSchedule(mockSchedules[idx]);
        } catch (error) {
            console.error("updateSchedule =>", error);
            throw error;
        }
    },

    updateScheduleStatus: async function (
        idSchedule: string,
        status: StatusSchedule,
        cancellationReason?: string
    ): Promise<ScheduleEnriched> {
        await mockDelay(300);
        try {
            const idx = mockSchedules.findIndex((s) => s.id === idSchedule);
            if (idx === -1) throw new Error("No se encontró la cita");

            const prevStatus = mockSchedules[idx].status;
            const now = getDateInfo().iso;

            mockSchedules[idx] = {
                ...mockSchedules[idx],
                status,
                cancellationReason:
                    status === "cancelled"
                        ? cancellationReason || mockSchedules[idx].cancellationReason
                        : mockSchedules[idx].cancellationReason,
                updatedAt: now,
            };

            // Sincronización automática con el cliente (lastVisitAt / noShowCount)
            const clientIdx = mockClients.findIndex(
                (c) => c.id === mockSchedules[idx].idClient
            );
            if (clientIdx !== -1) {
                if (status === "completed") {
                    mockClients[clientIdx] = {
                        ...mockClients[clientIdx],
                        lastVisitAt: mockSchedules[idx].endAt || mockSchedules[idx].startAt,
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

            return enrichSchedule(mockSchedules[idx]);
        } catch (error) {
            console.error("updateScheduleStatus =>", error);
            throw error;
        }
    },

    updateScheduleServices: async function (
        idSchedule: string,
        services: ScheduleServiceItem[]
    ): Promise<ScheduleEnriched> {
        await mockDelay(300);
        try {
            if (!idSchedule) throw new Error("El id de la cita es requerido");
            if (!services || services.length === 0) {
                throw new Error("La cita debe incluir al menos un servicio");
            }

            const idx = mockSchedules.findIndex((s) => s.id === idSchedule);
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

            const newEndAt = mockSchedules[idx].endAt
                ? addMinutes(
                      parseISO(mockSchedules[idx].startAt),
                      totalDuration
                  ).toISOString()
                : undefined;

            mockSchedules[idx] = {
                ...mockSchedules[idx],
                services,
                durationMinutes: totalDuration,
                endAt: newEndAt,
                price: basePrice,
                finalPrice,
                updatedAt: getDateInfo().iso,
            };

            return enrichSchedule(mockSchedules[idx]);
        } catch (error) {
            console.error("updateScheduleServices =>", error);
            throw error;
        }
    },

    deleteSchedule: async function (idSchedule: string): Promise<void> {
        await mockDelay(350);
        try {
            if (!idSchedule) throw new Error("No se recibió el id de la cita");
            const idx = mockSchedules.findIndex((s) => s.id === idSchedule);
            if (idx !== -1) {
                mockSchedules.splice(idx, 1);
            }
        } catch (error) {
            console.error("deleteSchedule =>", error);
            throw error;
        }
    },
};
