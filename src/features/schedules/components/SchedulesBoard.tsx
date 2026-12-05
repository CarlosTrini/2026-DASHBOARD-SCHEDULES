'use client';

import React, { useMemo, useState } from "react";
import Link from "next/link";
import FullCalendar from "@fullcalendar/react";
import monarchTheme from "@fullcalendar/react/themes/monarch";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import interactionPlugin from "@fullcalendar/react/interaction";
import listPlugin from "@fullcalendar/react/list";
import esLocale from "@fullcalendar/react/locales/es";
import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/monarch/theme.css";
import "@fullcalendar/react/themes/monarch/palettes/blue.css";
import type { EventClickInfo, EventDropInfo, DateClickInfo } from "@fullcalendar/react";
import { addMinutes, format, parseISO } from "date-fns";
import {
    Calendar,
    Clock,
    Plus,
    Search,
    TableCellsMerge,
    User,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { SchedulesActionService, type ScheduleEnriched } from "../services";
import { StaffActionService } from "../../staff/services";
import type { StatusSchedule } from "@/types/systemTypes";
import { useHeadquarterStore } from "@/store/useHeadquarterStore";
import { useUserStore } from "@/store/useUserStore";
import { usePagination } from "@/hooks/usePagination";
import { useParamsUrl } from "@/hooks/useParamsUrl";
import { ROUTES_LINKS, STATUS_SCHEDULE_CATALOG } from "@/utils/constants";
import {
    translatePaymentStatus,
    translateStatusSchedule,
} from "@/utils/systemCatalogs";
import { getDateInfo } from "@/utils/dates";

import Fallback from "@/components/fallbackQuery/Fallback";
import Tooltip from "@/components/ui/tooltip/Tooltip";
import Badge from "@/components/ui/badge/Badge";
import {
    Table,
    TableHeader,
    TableBody,
    TableRow,
    TableCell,
} from "@/components/ui/table";
import Pagination from "@/components/common/Pagination";
import EmptyDataFilters from "@/components/shared/EmptyDataFilters";
import Alert from "@/components/ui/alert/Alert";
import Skeleton from "@/components/skeleton/Skeleton";
import ButtonsActions from "@/components/shared/ButtonsActions";
import AddOrEditScheduleModal from "./AddOrEditScheduleModal";
import ScheduleDetailModal from "./ScheduleDetailModal";

const COLUMNS = [
    { key: "client", label: "Cliente", align: "text-left" },
    { key: "service", label: "Servicio y Colaborador", align: "text-left" },
    { key: "datetime", label: "Fecha y Horario", align: "text-center" },
    { key: "price", label: "Importe", align: "text-center" },
    { key: "status", label: "Estado", align: "text-center" },
    { key: "actions", label: "Acciones", align: "text-right" },
] as const;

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

const STATUS_EVENT_COLORS: Record<
    StatusSchedule,
    { bg: string; border: string; text: string }
> = {
    pending: { bg: "#fef3c7", border: "#f59e0b", text: "#92400e" },
    confirmed: { bg: "#e0f2fe", border: "#0284c7", text: "#075985" },
    in_progress: { bg: "#e0e7ff", border: "#6366f1", text: "#3730a3" },
    completed: { bg: "#d1fae5", border: "#10b981", text: "#065f46" },
    cancelled: { bg: "#fee2e2", border: "#ef4444", text: "#991b1b" },
    no_show: { bg: "#ffedd5", border: "#f97316", text: "#9a3412" },
    rescheduled: { bg: "#e2e8f0", border: "#64748b", text: "#334155" },
};

const formatPrice = (price: number, currency: string = "MXN") =>
    new Intl.NumberFormat("es-MX", {
        style: "currency",
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    }).format(price);

const SchedulesBoard: React.FC = () => {
    const { currentHeadquarter } = useHeadquarterStore();
    const { userInfo } = useUserStore();
    const { updateAddParam, deleteParam, getParam } = useParamsUrl();
    const { page, limit, paginationInfo, setPage, setPaginationInfo } = usePagination({
        initLimit: 10,
        initPage: 1,
    });
    const queryClient = useQueryClient();

    // STATES
    const [viewMode, setViewMode] = useState<"calendar" | "table">("calendar");
    const [searchTerm, setSearchTerm] = useState(getParam("search") || "");
    const [staffFilter, setStaffFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");

    const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    const [scheduleToEdit, setScheduleToEdit] = useState<ScheduleEnriched | null>(null);
    const [prefillSlot, setPrefillSlot] = useState<{ date?: string; startTime?: string }>({});
    const [selectedSchedule, setSelectedSchedule] = useState<ScheduleEnriched | null>(null);
    const [feedback, setFeedback] = useState<{
        variant: "success" | "error";
        message: string;
    } | null>(null);

    // QUERY 1: STAFF PARA FILTRO
    const { data: staffList = [] } = useQuery({
        queryKey: ["schedules-filter-staff", currentHeadquarter?.id],
        queryFn: () =>
            StaffActionService.getAllStaff(1, 200, currentHeadquarter?.id || "").then(
                (r) => r.docs
            ),
    });

    // QUERY 2: CITAS PARA CALENDARIO
    const {
        data: calendarSchedules = [],
        isLoading: isLoadingCalendar,
        isError: isErrorCalendar,
        error: errorCalendar,
        refetch: refetchCalendar,
    } = useQuery<ScheduleEnriched[]>({
        queryKey: [
            "schedules-calendar",
            currentHeadquarter?.id,
            userInfo?.idOrganization,
            staffFilter,
        ],
        queryFn: () =>
            SchedulesActionService.getSchedulesCalendar(
                currentHeadquarter?.id,
                userInfo?.idOrganization,
                staffFilter || undefined
            ),
        placeholderData: (prev) => prev,
    });

    // QUERY 3: CITAS PAGINADAS PARA TABLA
    const {
        data: tableSchedules = [],
        isLoading: isLoadingTable,
        isError: isErrorTable,
        error: errorTable,
        refetch: refetchTable,
    } = useQuery<ScheduleEnriched[]>({
        queryKey: [
            "schedules-table",
            page,
            limit,
            currentHeadquarter?.id,
            userInfo?.idOrganization,
        ],
        queryFn: () =>
            SchedulesActionService.getAllSchedules(
                page,
                limit,
                currentHeadquarter?.id,
                userInfo?.idOrganization
            ).then((res) => {
                setPaginationInfo({ ...res });
                return res.docs;
            }),
        placeholderData: (prev) => prev,
    });

    // MUTATION DELETE
    const { mutate: handleDeleteSchedule, isPending: isDeleting } = useMutation({
        mutationKey: ["delete-schedule"],
        mutationFn: async (idSchedule: string) => {
            await SchedulesActionService.deleteSchedule(idSchedule);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["schedules-calendar"] });
            queryClient.invalidateQueries({ queryKey: ["schedules-table"] });
            queryClient.invalidateQueries({ queryKey: ["schedules-metrics"] });
            setFeedback({ variant: "success", message: "Cita eliminada correctamente" });
        },
        onError: (err: Error) => {
            setFeedback({
                variant: "error",
                message: err.message || "Error al eliminar la cita",
            });
        },
    });

    // MUTATION DRAG & DROP REAGENDAR
    const { mutate: rescheduleOnDrop } = useMutation({
        mutationKey: ["update-schedule"],
        mutationFn: async ({
            schedule,
            newStart,
            newEnd,
        }: {
            schedule: ScheduleEnriched;
            newStart: string;
            newEnd: string;
            revert: () => void;
        }) => {
            return SchedulesActionService.updateSchedule({
                ...schedule,
                startAt: newStart,
                endAt: newEnd,
                status: schedule.status === "pending" ? "rescheduled" : schedule.status,
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["schedules-calendar"] });
            queryClient.invalidateQueries({ queryKey: ["schedules-table"] });
            queryClient.invalidateQueries({ queryKey: ["schedules-metrics"] });
            setFeedback({ variant: "success", message: "Cita reagendada correctamente" });
        },
        onError: (err: Error, vars) => {
            vars.revert();
            setFeedback({
                variant: "error",
                message: err.message || "No se pudo reagendar la cita",
            });
        },
    });

    // FILTRADO COMPARTIDO
    const applyFilters = (items: ScheduleEnriched[]) => {
        return items.filter((s) => {
            const matchesStaff = staffFilter ? s.idStaff === staffFilter : true;
            const matchesStatus = statusFilter ? s.status === statusFilter : true;

            if (!matchesStaff || !matchesStatus) return false;
            if (!searchTerm.trim()) return true;

            const term = searchTerm.toLowerCase().trim();
            return (
                s.clientName.toLowerCase().includes(term) ||
                s.staffName.toLowerCase().includes(term) ||
                s.serviceName.toLowerCase().includes(term) ||
                translateStatusSchedule[s.status].toLowerCase().includes(term)
            );
        });
    };

    const filteredCalendar = useMemo(
        () => applyFilters(calendarSchedules),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [calendarSchedules, searchTerm, staffFilter, statusFilter]
    );

    const filteredTable = useMemo(
        () => applyFilters(tableSchedules),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [tableSchedules, searchTerm, staffFilter, statusFilter]
    );

    // EVENTOS PARA FULLCALENDAR
    const calendarEvents = useMemo(
        () =>
            filteredCalendar.map((s) => {
                const palette = STATUS_EVENT_COLORS[s.status];
                return {
                    id: s.id,
                    title: `${s.clientName} — ${s.serviceName}`,
                    start: s.startAt,
                    end: s.endAt,
                    backgroundColor: palette.bg,
                    borderColor: palette.border,
                    textColor: palette.text,
                    extendedProps: { schedule: s },
                };
            }),
        [filteredCalendar]
    );

    // HANDLERS
    const handleOpenCreate = (date?: string, startTime?: string) => {
        setScheduleToEdit(null);
        setPrefillSlot({ date, startTime });
        setIsFormModalOpen(true);
    };

    const handleOpenEdit = (schedule: ScheduleEnriched) => {
        setScheduleToEdit(schedule);
        setPrefillSlot({});
        setIsFormModalOpen(true);
    };

    const handleDateClick = (info: DateClickInfo) => {
        const clickedDate = format(info.date, "yyyy-MM-dd");
        const clickedTime = info.allDay ? "10:00" : format(info.date, "HH:mm");
        handleOpenCreate(clickedDate, clickedTime);
    };

    const handleEventClick = (info: EventClickInfo) => {
        const found = info.event.extendedProps?.schedule as ScheduleEnriched | undefined;
        if (found) {
            setSelectedSchedule(found);
        }
    };

    const handleEventDrop = (info: EventDropInfo) => {
        const found = info.event.extendedProps?.schedule as ScheduleEnriched | undefined;
        if (!found || !info.event.start) {
            info.revert();
            return;
        }
        const newStart = info.event.start;
        const newEnd = info.event.end || addMinutes(newStart, found.durationMinutes);
        rescheduleOnDrop({
            schedule: found,
            newStart: newStart.toISOString(),
            newEnd: newEnd.toISOString(),
            revert: info.revert,
        });
    };

    const CalendarSkeleton = () => (
        <Skeleton type="container" className="w-full p-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
                <Skeleton type="text" className="h-8 w-40 rounded-lg" />
                <Skeleton type="text" className="h-8 w-56 rounded-lg" />
            </div>
            <Skeleton type="text" className="h-96 w-full rounded-xl" />
        </Skeleton>
    );

    return (
        <>
            <div className="flex-1 min-h-0 flex flex-col space-y-3">
                {/* BARRA DE FILTROS + TOGGLE VISTA + BOTÓN NUEVA CITA */}
                <div className="shrink-0 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5 flex-1">
                        {/* Buscador */}
                        <div className="relative flex-1 min-w-52 max-w-xs">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-gray dark:text-light" />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => {
                                    const value = e.target.value;
                                    setSearchTerm(value);
                                    if (!value.trim()) {
                                        deleteParam("search");
                                    } else {
                                        updateAddParam("search", value);
                                    }
                                }}
                                placeholder="Buscar por cliente, servicio o colaborador..."
                                className="w-full pl-10 pr-3 py-2 text-sm rounded-xl system-generic-border-shadow bg-light dark:bg-black-light text-gray-dark dark:text-light-accent placeholder:text-gray/50 placeholder:text-xs focus:outline-none transition"
                            />
                        </div>

                        {/* Filtro por colaborador */}
                        <select
                            value={staffFilter}
                            onChange={(e) => setStaffFilter(e.target.value)}
                            aria-label="Filtrar por colaborador"
                            className="py-2 px-3 text-xs rounded-xl system-generic-border-shadow bg-light dark:bg-black-light text-gray-dark dark:text-light-accent focus:outline-none cursor-pointer"
                        >
                            <option value="">Todos los colaboradores</option>
                            {staffList.map((st) => (
                                <option key={st.id} value={st.id}>
                                    {st.name} {st.lastName}
                                </option>
                            ))}
                        </select>

                        {/* Filtro por estatus */}
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            aria-label="Filtrar por estatus"
                            className="py-2 px-3 text-xs rounded-xl system-generic-border-shadow bg-light dark:bg-black-light text-gray-dark dark:text-light-accent focus:outline-none cursor-pointer"
                        >
                            <option value="">Todos los estatus</option>
                            {STATUS_SCHEDULE_CATALOG.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="flex items-center justify-between lg:justify-end gap-2.5">
                        {/* Toggle Calendario / Tabla */}
                        <div className="flex items-center p-1 rounded-xl border border-gray/20 bg-light-accent dark:border-gray/30 dark:bg-black-light gap-1">
                            <Tooltip content="Vista Calendario">
                                <button
                                    type="button"
                                    onClick={() => setViewMode("calendar")}
                                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                        viewMode === "calendar"
                                            ? "bg-brand text-light-accent shadow-xs"
                                            : "text-gray hover:text-gray-dark dark:text-gray-light/70 dark:hover:text-light-accent"
                                    }`}
                                    aria-label="Vista Calendario"
                                >
                                    <Calendar className="size-4" />
                                </button>
                            </Tooltip>

                            <Tooltip content="Vista Tabla">
                                <button
                                    type="button"
                                    onClick={() => setViewMode("table")}
                                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                        viewMode === "table"
                                            ? "bg-brand text-light-accent shadow-xs"
                                            : "text-gray hover:text-gray-dark dark:text-gray-light/70 dark:hover:text-light-accent"
                                    }`}
                                    aria-label="Vista Tabla"
                                >
                                    <TableCellsMerge className="size-4" />
                                </button>
                            </Tooltip>
                        </div>

                        {/* Botón nueva cita */}
                        <button
                            type="button"
                            onClick={() => handleOpenCreate()}
                            className="inline-flex items-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium bg-brand dark:bg-brand-dark text-gray-light hover:bg-brand-dark dark:hover:bg-brand/30 transition cursor-pointer"
                            aria-label="Agendar nueva cita"
                        >
                            <Plus className="size-3.5" />
                            Nueva Cita
                        </button>
                    </div>
                </div>

                {/* VISTA 1: FULLCALENDAR */}
                {viewMode === "calendar" && (
                    <Fallback
                        id="schedules-calendar-fallback"
                        data={calendarSchedules}
                        isLoading={isLoadingCalendar}
                        isError={isErrorCalendar}
                        errorMsg={errorCalendar?.message}
                        customLoader={<CalendarSkeleton />}
                        className="flex-1 min-h-0 flex flex-col"
                        onRetry={() => refetchCalendar()}
                    >
                        <section className="schedules-calendar-wrapper flex-1 min-h-0 overflow-auto custom-scrollbar rounded-2xl border border-gray/15 dark:border-gray/25 bg-light-accent dark:bg-black-light p-3 sm:p-4 shadow-theme-xs">
                            <FullCalendar
                                plugins={[
                                    monarchTheme,
                                    dayGridPlugin,
                                    timeGridPlugin,
                                    interactionPlugin,
                                    listPlugin,
                                ]}
                                locale={esLocale}
                                initialView="timeGridWeek"
                                headerToolbar={{
                                    left: "prev,next today",
                                    center: "title",
                                    right: "dayGridMonth,timeGridWeek,timeGridDay,listWeek",
                                }}
                                slotMinTime="07:00:00"
                                slotMaxTime="21:00:00"
                                allDaySlot={false}
                                nowIndicator={true}
                                editable={true}
                                selectable={true}
                                height="auto"
                                events={calendarEvents}
                                dateClick={handleDateClick}
                                eventClick={handleEventClick}
                                eventDrop={handleEventDrop}
                            />
                        </section>
                    </Fallback>
                )}

                {/* VISTA 2: TABLA */}
                {viewMode === "table" && (
                    <Fallback
                        id="schedules-table-fallback"
                        data={filteredTable}
                        isLoading={isLoadingTable || isDeleting}
                        isError={isErrorTable}
                        errorMsg={errorTable?.message}
                        customLoader={<CalendarSkeleton />}
                        className="flex-1 min-h-0 flex flex-col"
                        onRetry={() => refetchTable()}
                        noDataPlaceholder={
                            <EmptyDataFilters
                                message="No encontramos citas con estos filtros"
                                searchTerm={searchTerm}
                                onReset={
                                    searchTerm || staffFilter || statusFilter
                                        ? () => {
                                              setSearchTerm("");
                                              setStaffFilter("");
                                              setStatusFilter("");
                                              deleteParam("search");
                                          }
                                        : undefined
                                }
                            />
                        }
                    >
                        <section className="w-full flex-1 min-h-0 flex flex-col">
                            <div className="w-full flex-1 min-h-0 overflow-hidden rounded-2xl border border-gray/15 bg-light-accent shadow-theme-xs dark:border-gray/20 dark:bg-black-light flex flex-col">
                                <div className="flex-1 min-h-0 overflow-auto custom-scrollbar">
                                    <Table className="w-full border-collapse" id="schedules-table">
                                        <TableHeader className="sticky top-0 z-10 border-b border-gray/15 bg-brand dark:border-gray/20 dark:bg-brand-dark">
                                            <TableRow>
                                                {COLUMNS.map((col) => (
                                                    <TableCell
                                                        key={col.key}
                                                        isHeader
                                                        className={`px-5 py-3.5 text-xs font-semibold uppercase tracking-wider system-text-theme-light ${col.align}`}
                                                    >
                                                        {col.label}
                                                    </TableCell>
                                                ))}
                                            </TableRow>
                                        </TableHeader>

                                        <TableBody className="divide-y divide-gray/10 dark:divide-gray/20">
                                            {filteredTable.map((schedule) => (
                                                <TableRow
                                                    key={schedule.id}
                                                    className="group transition-colors hover:bg-brand/5 dark:hover:bg-brand/10"
                                                >
                                                    {/* 1. Cliente */}
                                                    <TableCell className="px-5 py-4">
                                                        <div className="flex flex-col gap-0.5">
                                                            <Link
                                                                href={ROUTES_LINKS.client_detail_route(
                                                                    schedule.idClient
                                                                )}
                                                                className="text-sm font-semibold text-gray-dark dark:text-light-accent hover:text-brand dark:hover:text-brand-light transition-colors"
                                                            >
                                                                {schedule.clientName}
                                                            </Link>
                                                            <span className="text-xs system-text-theme-light-gray">
                                                                {schedule.clientPhone}
                                                            </span>
                                                        </div>
                                                    </TableCell>

                                                    {/* 2. Servicio y Colaborador */}
                                                    <TableCell className="px-5 py-4">
                                                        <div className="flex flex-col gap-1">
                                                            <button
                                                                type="button"
                                                                onClick={() => setSelectedSchedule(schedule)}
                                                                className="text-left text-sm font-semibold text-gray-dark dark:text-light-accent hover:text-brand transition-colors cursor-pointer"
                                                            >
                                                                {schedule.serviceName}
                                                            </button>
                                                            <span className="inline-flex items-center gap-1 text-xs system-text-theme-light-gray">
                                                                <User className="size-3 text-brand" />
                                                                {schedule.staffName}
                                                            </span>
                                                        </div>
                                                    </TableCell>

                                                    {/* 3. Fecha y Horario */}
                                                    <TableCell className="px-5 py-4 text-center whitespace-nowrap">
                                                        <div className="inline-flex flex-col items-center gap-0.5 text-xs">
                                                            <span className="font-medium text-gray-dark dark:text-light-accent">
                                                                {getDateInfo(schedule.startAt).dateLong}
                                                            </span>
                                                            <span className="inline-flex items-center gap-1 system-text-theme-light-gray">
                                                                <Clock className="size-3 text-brand" />
                                                                {format(parseISO(schedule.startAt), "HH:mm")} -{" "}
                                                                {format(parseISO(schedule.endAt), "HH:mm")}
                                                            </span>
                                                        </div>
                                                    </TableCell>

                                                    {/* 4. Importe */}
                                                    <TableCell className="px-5 py-4 text-center whitespace-nowrap">
                                                        <div className="flex flex-col items-center gap-1">
                                                            <span className="text-sm font-bold text-gray-dark dark:text-light-accent">
                                                                {formatPrice(
                                                                    schedule.finalPrice,
                                                                    schedule.currency
                                                                )}
                                                            </span>
                                                            <Badge
                                                                color={
                                                                    schedule.paymentStatus === "paid"
                                                                        ? "success"
                                                                        : "warning"
                                                                }
                                                                variant="light"
                                                                size="xs"
                                                                dot={false}
                                                            >
                                                                {translatePaymentStatus[
                                                                    schedule.paymentStatus || "pending"
                                                                ]}
                                                            </Badge>
                                                        </div>
                                                    </TableCell>

                                                    {/* 5. Estado */}
                                                    <TableCell className="px-5 py-4 text-center whitespace-nowrap">
                                                        <Badge
                                                            color={STATUS_BADGE_COLOR[schedule.status]}
                                                            variant="light"
                                                            size="xs"
                                                        >
                                                            {translateStatusSchedule[schedule.status]}
                                                        </Badge>
                                                    </TableCell>

                                                    {/* 6. Acciones */}
                                                    <TableCell className="px-5 py-4 text-right whitespace-nowrap">
                                                        <ButtonsActions
                                                            editFunction={() => handleOpenEdit(schedule)}
                                                            editTooltip="Editar cita"
                                                            deleteFunction={() =>
                                                                handleDeleteSchedule(schedule.id)
                                                            }
                                                            deleteTooltip="Eliminar cita"
                                                        />
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            </div>
                        </section>

                        <div className="shrink-0 pt-2">
                            <Pagination
                                paginationInfo={paginationInfo}
                                onPageChange={setPage}
                                currentPage={page}
                            />
                        </div>
                    </Fallback>
                )}
            </div>

            {/* MODAL CREAR / EDITAR CITA */}
            <AddOrEditScheduleModal
                isOpen={isFormModalOpen}
                onClose={() => setIsFormModalOpen(false)}
                scheduleToEdit={scheduleToEdit}
                initialDate={prefillSlot.date}
                initialStartTime={prefillSlot.startTime}
                onSuccessFeedback={(message) => setFeedback({ variant: "success", message })}
                onErrorFeedback={(message) => setFeedback({ variant: "error", message })}
            />

            {/* MODAL DETALLE Y CAMBIO DE ESTATUS */}
            <ScheduleDetailModal
                schedule={selectedSchedule}
                onClose={() => setSelectedSchedule(null)}
                onEdit={(sc) => handleOpenEdit(sc)}
                onSuccessFeedback={(message) => setFeedback({ variant: "success", message })}
                onErrorFeedback={(message) => setFeedback({ variant: "error", message })}
            />

            {/* ALERTS DE FEEDBACK */}
            {feedback && (
                <Alert
                    title={feedback.variant === "success" ? "¡Listo!" : "¡Ups!"}
                    message={feedback.message}
                    variant={feedback.variant}
                    timer={2500}
                    position="bottom-right"
                    onClose={() => setFeedback(null)}
                />
            )}
        </>
    );
};

export default SchedulesBoard;
