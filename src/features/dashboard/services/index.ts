import {
    endOfDay,
    endOfMonth,
    endOfWeek,
    endOfYear,
    isToday,
    isWithinInterval,
    parseISO,
    startOfDay,
    startOfMonth,
    startOfWeek,
    startOfYear,
} from "date-fns";
import type { Days, AppointmentSource, StatusAppointment } from "@/types/systemTypes";
import type { StatusHeadquarter } from "@/types/headquarters";
import type { AppointmentEnriched } from "@/features/appointments/services";
import {
    mockClientHistory,
    mockClients,
    mockDelay,
    mockHeadquarters,
    mockAppointments,
    mockPayments,
    mockStaff,
    mockStaffTimeOff,
} from "@/utils/fakeData";
import { getDateInfo } from "@/utils/dates";
import {
    translateAppointmentSource,
    translateStatusAppointment,
} from "@/utils/systemCatalogs";

export interface DateRangeFilter {
    startDate: string; // ISO 8601 inicio del rango
    endDate: string;   // ISO 8601 fin del rango
}

export interface IncomeSummaryRow {
    key: "today" | "week" | "month" | "year";
    label: string;
    paidRevenue: number;
    pendingRevenue: number;
    appointmentsCount: number;
}

export interface DashboardKpisData {
    periodTotal: number;
    periodConfirmed: number;
    periodInProgress: number;
    periodPending: number;
    paidRevenue: number;
    pendingRevenue: number;
    attendanceRate: number;
    noShowAndCancelled: number;
    staffWorkingToday: number;
    totalBranchStaff: number;
}

export interface UpcomingFollowup {
    id: string;
    idClient: string;
    clientName: string;
    clientPhone: string;
    title: string;
    recommendedDate: string;
}

export interface DashboardOperationsData {
    todayAppointments: AppointmentEnriched[];
    pendingToConfirm: AppointmentEnriched[];
    upcomingFollowups: UpcomingFollowup[];
}

export interface DashboardChartsData {
    statusDistribution: {
        labels: string[];
        series: number[];
        statuses: StatusAppointment[];
    };
    topServices: {
        labels: string[];
        quantities: number[];
    };
    sourceDistribution: {
        labels: string[];
        series: number[];
    };
}

export interface HeadquarterSummaryItem {
    id: string;
    name: string;
    city: string;
    status: StatusHeadquarter;
    isMain?: boolean;
    totalAppointments: number;
    todayAppointments: number;
    paidRevenue: number;
    activeStaff: number;
}

// Enriquece una cita con nombres legibles de cliente, colaborador, sede, pagos y resumen de servicios
const enrichAppointmentItem = (appointment: (typeof mockAppointments)[number]): AppointmentEnriched => {
    const client = mockClients.find((c) => c.id === appointment.idClient);
    const staff = mockStaff.find((s) => s.id === appointment.idStaff);
    const hq = mockHeadquarters.find((h) => h.id === appointment.idHeadquarter);
    const serviceName =
        appointment.services
            .map((item) =>
                item.quantity > 1 ? `${item.name} (x${item.quantity})` : item.name
            )
            .join(" + ") || "Sin servicios";

    const payments = mockPayments.filter((pm) => pm.idAppointment === appointment.id);
    const totalPaid = payments
        .filter((pm) => pm.kind === "payment")
        .reduce((acc, pm) => acc + pm.amount, 0);
    const totalRefunded = payments
        .filter((pm) => pm.kind === "refund")
        .reduce((acc, pm) => acc + pm.amount, 0);
    const amountPaid = Math.round((totalPaid - totalRefunded) * 100) / 100;
    const paymentStatus =
        totalRefunded > 0 && amountPaid <= 0
            ? "refunded"
            : amountPaid >= appointment.finalPrice && totalPaid > 0
                ? "paid"
                : amountPaid > 0
                    ? "partial"
                    : "pending";

    return {
        ...appointment,
        payments,
        amountPaid,
        paymentStatus,
        clientName: client ? `${client.name} ${client.lastName}` : "Cliente",
        clientPhone: client?.phone || "",
        staffName: staff ? `${staff.name} ${staff.lastName}` : "Sin asignar",
        serviceName,
        headquarterName: hq?.name || "Sede",
    };
};

// Filtra las citas que pertenecen a la organización, sede activa y (opcionalmente) rango de fechas
const filterBranchAppointments = (
    idHq?: string,
    idOrg?: string,
    range?: DateRangeFilter
) => {
    const start = range ? parseISO(range.startDate) : null;
    const end = range ? parseISO(range.endDate) : null;

    return mockAppointments.filter((a) => {
        const matchesOrg = idOrg ? a.idOrganization === idOrg : true;
        const matchesHq = idHq ? a.idHeadquarter === idHq : true;
        if (!matchesOrg || !matchesHq) return false;

        if (start && end) {
            try {
                return isWithinInterval(parseISO(a.startAt), { start, end });
            } catch {
                return false;
            }
        }
        return true;
    });
};

// Calcula el flujo de caja neto (pagos - reembolsos) desde mockPayments (espejo de v_revenue_by_day)
const calcNetPaidFromPayments = (
    idHq?: string,
    idOrg?: string,
    start?: Date,
    end?: Date
): number => {
    const branchAptIds = new Set(
        mockAppointments
            .filter((a) => {
                const matchesOrg = idOrg ? a.idOrganization === idOrg : true;
                const matchesHq = idHq ? a.idHeadquarter === idHq : true;
                return matchesOrg && matchesHq;
            })
            .map((a) => a.id)
    );

    const total = mockPayments
        .filter((pm) => {
            if (!branchAptIds.has(pm.idAppointment)) return false;
            if (start && end) {
                try {
                    return isWithinInterval(parseISO(pm.paidAt), { start, end });
                } catch {
                    return false;
                }
            }
            return true;
        })
        .reduce((acc, pm) => acc + (pm.kind === "payment" ? pm.amount : -pm.amount), 0);

    return Math.round(total * 100) / 100;
};

// Calcula el saldo pendiente de cobro de un conjunto de citas (finalPrice - neto pagado)
const calcPendingBalance = (appointments: typeof mockAppointments): number => {
    const total = appointments
        .filter((a) => a.status !== "cancelled" && a.status !== "no_show")
        .reduce((acc, apt) => {
            const netPaid = mockPayments
                .filter((pm) => pm.idAppointment === apt.id)
                .reduce((sum, pm) => sum + (pm.kind === "payment" ? pm.amount : -pm.amount), 0);
            return acc + Math.max(0, apt.finalPrice - netPaid);
        }, 0);
    return Math.round(total * 100) / 100;
};

export const DashboardActionService = {
    getDashboardKpis: async function (
        idHq?: string,
        idOrg?: string,
        range?: DateRangeFilter
    ): Promise<DashboardKpisData> {
        await mockDelay(300);

        const branchAppointments = filterBranchAppointments(idHq, idOrg, range);
        const start = range ? parseISO(range.startDate) : undefined;
        const end = range ? parseISO(range.endDate) : undefined;

        // 1. Citas del periodo seleccionado
        const periodConfirmed = branchAppointments.filter((a) => a.status === "confirmed").length;
        const periodInProgress = branchAppointments.filter((a) => a.status === "in_progress").length;
        const periodPending = branchAppointments.filter((a) => a.status === "pending").length;

        // 2. Flujo de caja real (payments) vs saldo pendiente de cobro
        const paidRevenue = calcNetPaidFromPayments(idHq, idOrg, start, end);
        const pendingRevenue = calcPendingBalance(branchAppointments);

        // 3. Tasa de asistencia efectiva frente a cancelaciones e inasistencias
        const noShowAndCancelled = branchAppointments.filter(
            (a) => a.status === "cancelled" || a.status === "no_show"
        ).length;
        const effectiveCount = branchAppointments.length - noShowAndCancelled;
        const attendanceRate =
            branchAppointments.length > 0
                ? Math.round((effectiveCount / branchAppointments.length) * 100)
                : 100;

        // 4. Personal activo que labora hoy según su horario semanal y sin ausencia vigente (v_staff_current_status)
        const todayDayKey = getDateInfo().dayOfWeek as Days;
        const nowMs = Date.now();
        const branchStaff = mockStaff.filter((st) => {
            const matchesOrg = idOrg ? st.idOrganization === idOrg : true;
            const matchesHq = idHq ? st.idHeadquarters.includes(idHq) : true;
            return matchesOrg && matchesHq;
        });

        const staffWorkingToday = branchStaff.filter((st) => {
            if (st.status !== "active") return false;
            const hasActiveTimeOff = mockStaffTimeOff.some(
                (t) =>
                    t.idStaff === st.id &&
                    nowMs >= new Date(t.startsAt).getTime() &&
                    nowMs < new Date(t.endsAt).getTime()
            );
            if (hasActiveTimeOff) return false;
            return st.schedules.some((sch) => sch.dayOfWeek === todayDayKey && sch.isActive);
        }).length;

        return {
            periodTotal: branchAppointments.length,
            periodConfirmed,
            periodInProgress,
            periodPending,
            paidRevenue,
            pendingRevenue,
            attendanceRate,
            noShowAndCancelled,
            staffWorkingToday,
            totalBranchStaff: branchStaff.length,
        };
    },

    // Calcula el resumen fijo de ingresos (Hoy, Semana actual, Mes actual y Año actual)
    getIncomeSummary: async function (
        idHq?: string,
        idOrg?: string
    ): Promise<IncomeSummaryRow[]> {
        await mockDelay(250);

        const now = new Date();
        const periods: Array<{
            key: IncomeSummaryRow["key"];
            label: string;
            start: Date;
            end: Date;
        }> = [
                { key: "today", label: "Hoy", start: startOfDay(now), end: endOfDay(now) },
                {
                    key: "week",
                    label: "Semana actual",
                    start: startOfWeek(now, { weekStartsOn: 1 }),
                    end: endOfWeek(now, { weekStartsOn: 1 }),
                },
                { key: "month", label: "Mes actual", start: startOfMonth(now), end: endOfMonth(now) },
                { key: "year", label: "Año actual", start: startOfYear(now), end: endOfYear(now) },
            ];

        const allBranchAppointments = filterBranchAppointments(idHq, idOrg);

        return periods.map((p) => {
            const items = allBranchAppointments.filter((a) => {
                try {
                    return isWithinInterval(parseISO(a.startAt), {
                        start: p.start,
                        end: p.end,
                    });
                } catch {
                    return false;
                }
            });

            const paidRevenue = calcNetPaidFromPayments(idHq, idOrg, p.start, p.end);
            const pendingRevenue = calcPendingBalance(items);

            return {
                key: p.key,
                label: p.label,
                paidRevenue,
                pendingRevenue,
                appointmentsCount: items.length,
            };
        });
    },

    getDashboardOperations: async function (
        idHq?: string,
        idOrg?: string
    ): Promise<DashboardOperationsData> {
        await mockDelay(350);

        const branchAppointments = filterBranchAppointments(idHq, idOrg);

        // Agenda de hoy ordenada cronológicamente por hora de inicio
        const todayAppointments = branchAppointments
            .filter((a) => {
                try {
                    return isToday(parseISO(a.startAt));
                } catch {
                    return false;
                }
            })
            .sort(
                (a, b) =>
                    new Date(a.startAt).getTime() - new Date(b.startAt).getTime()
            )
            .map(enrichAppointmentItem);

        // Citas pendientes de confirmación ordenadas de la más próxima a la más lejana
        const pendingToConfirm = branchAppointments
            .filter((a) => a.status === "pending")
            .sort(
                (a, b) =>
                    new Date(a.startAt).getTime() - new Date(b.startAt).getTime()
            )
            .slice(0, 5)
            .map(enrichAppointmentItem);

        // Próximos seguimientos recomendados en el expediente del cliente (ClientHistory)
        const upcomingFollowups: UpcomingFollowup[] = mockClientHistory
            .filter((h) => {
                const matchesOrg = idOrg ? h.idOrganization === idOrg : true;
                const matchesHq = idHq ? h.idHeadquarter === idHq : true;
                return matchesOrg && matchesHq && Boolean(h.nextVisitRecommendation);
            })
            .sort((a, b) =>
                (a.nextVisitRecommendation || "").localeCompare(
                    b.nextVisitRecommendation || ""
                )
            )
            .slice(0, 5)
            .map((h) => {
                const client = mockClients.find((c) => c.id === h.idClient);
                return {
                    id: h.id,
                    idClient: h.idClient,
                    clientName: client
                        ? `${client.name} ${client.lastName}`
                        : "Cliente",
                    clientPhone: client?.phone || "",
                    title: h.title,
                    recommendedDate: h.nextVisitRecommendation || "",
                };
            });

        return {
            todayAppointments,
            pendingToConfirm,
            upcomingFollowups,
        };
    },

    getDashboardCharts: async function (
        idHq?: string,
        idOrg?: string,
        range?: DateRangeFilter
    ): Promise<DashboardChartsData> {
        await mockDelay(350);

        const branchAppointments = filterBranchAppointments(idHq, idOrg, range);

        // 1. Distribución de citas por estatus (solo estatus con > 0 registros)
        const statusOrder: StatusAppointment[] = [
            "confirmed",
            "completed",
            "in_progress",
            "pending",
            "rescheduled",
            "no_show",
            "cancelled",
        ];
        const statusEntries = statusOrder
            .map((status) => ({
                status,
                label: translateStatusAppointment[status],
                count: branchAppointments.filter((a) => a.status === status).length,
            }))
            .filter((item) => item.count > 0);

        // 2. Top 5 servicios más agendados acumulando la cantidad del carrito interno
        const serviceCountMap = new Map<string, number>();
        branchAppointments
            .filter((a) => a.status !== "cancelled")
            .forEach((appointment) => {
                appointment.services.forEach((item) => {
                    const prev = serviceCountMap.get(item.name) || 0;
                    serviceCountMap.set(item.name, prev + item.quantity);
                });
            });

        const topServicesSorted = Array.from(serviceCountMap.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);

        // 3. Citas por canal de reserva
        const sourceOrder: AppointmentSource[] = [
            "whatsapp",
            "web",
            "admin",
            "phone",
            "walk_in",
        ];
        const sourceEntries = sourceOrder
            .map((source) => ({
                label: translateAppointmentSource[source],
                count: branchAppointments.filter((a) => (a.source || "admin") === source)
                    .length,
            }))
            .filter((item) => item.count > 0);

        return {
            statusDistribution: {
                labels: statusEntries.map((e) => e.label),
                series: statusEntries.map((e) => e.count),
                statuses: statusEntries.map((e) => e.status),
            },
            topServices: {
                labels: topServicesSorted.map(([name]) => name),
                quantities: topServicesSorted.map(([, qty]) => qty),
            },
            sourceDistribution: {
                labels: sourceEntries.map((e) => e.label),
                series: sourceEntries.map((e) => e.count),
            },
        };
    },

    getHeadquartersSummary: async function (
        idOrg?: string
    ): Promise<HeadquarterSummaryItem[]> {
        await mockDelay(300);

        const orgHeadquarters = mockHeadquarters.filter((hq) =>
            idOrg ? hq.idOrganization === idOrg : true
        );

        // Consolida citas, ingresos cobrados y personal activo por cada sede de la organización
        return orgHeadquarters.map((hq) => {
            const hqAppointments = mockAppointments.filter(
                (a) => a.idHeadquarter === hq.id
            );
            const todayAppointments = hqAppointments.filter((a) => {
                try {
                    return isToday(parseISO(a.startAt));
                } catch {
                    return false;
                }
            }).length;

            const paidRevenue = calcNetPaidFromPayments(hq.id, idOrg);

            const activeStaff = mockStaff.filter(
                (st) => st.status === "active" && st.idHeadquarters.includes(hq.id)
            ).length;

            return {
                id: hq.id,
                name: hq.name,
                city: hq.city,
                status: hq.status,
                isMain: hq.isMain,
                totalAppointments: hqAppointments.length,
                todayAppointments,
                paidRevenue,
                activeStaff,
            };
        });
    },
};
