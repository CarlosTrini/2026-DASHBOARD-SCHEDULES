'use client';

import React, { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import CalendarView from "./CalendarView";

import { format, parseISO } from "date-fns";
import {
    Calendar,
    Clock,
    Plus,
    Search,
    TableCellsMerge,
    User,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { AppointmentsActionService } from "../services";
import type { AppointmentEnriched } from "@/types/apiTypes";
import { StaffActionService } from "../../staff/services";
import type { StatusAppointment } from "@/types/systemTypes";
import { useHeadquarterStore } from "@/store/useHeadquarterStore";
import { useUserStore } from "@/store/useUserStore";
import { usePagination } from "@/hooks/usePagination";
import { useParamsUrl } from "@/hooks/useParamsUrl";
import { ROUTES_LINKS } from "@/utils/constants";
import {
    STATUS_APPOINTMENT_CATALOG,
    translatePaymentStatus,
    translateStatusAppointment,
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
import Pagination from "@/components/ui/table/Pagination";
import EmptyDataFilters from "@/components/common/EmptyDataFilters";
import Alert from "@/components/ui/alert/Alert";
import ButtonsActions from "@/components/ui/button/ButtonsActions";
import AddOrEditAppointmentsModal from "./AddOrEditAppointmentsModal";
import AppointmentsDetailModal from "./AppointmentsDetailModal";
import { formatCurrency } from "@/utils/utils";
import LoaderTablesOne from "@/components/shared/LoaderTablesOne";

const COLUMNS = [
    { key: "client", label: "Cliente", align: "text-left" },
    { key: "service", label: "Servicio y Colaborador", align: "text-left" },
    { key: "datetime", label: "Fecha y Horario", align: "text-center" },
    { key: "price", label: "Importe", align: "text-center" },
    { key: "status", label: "Estado", align: "text-center" },
    { key: "actions", label: "Acciones", align: "text-right" },
] as const;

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



const AppointmentsBoard: React.FC = () => {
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
    const [appointmentToEdit, setAppointmentToEdit] = useState<AppointmentEnriched | null>(null);
    const [prefillSlot, setPrefillSlot] = useState<{ date?: string; startTime?: string }>({});
    const [selectedAppointment, setSelectedAppointment] = useState<AppointmentEnriched | null>(null);
    const [feedback, setFeedback] = useState<{
        variant: "success" | "error";
        message: string;
    } | null>(null);

    // QUERY 1: STAFF PARA FILTRO
    const { data: staffList = [] } = useQuery({
        queryKey: ["appointments-filter-staff", currentHeadquarter?.id],
        queryFn: () =>
            StaffActionService.getAllStaff(1, 200, currentHeadquarter?.id || "").then(
                (r) => r.docs
            ),
    });


    // QUERY 2: CITAS PAGINADAS PARA TABLA
    const {
        data: tableAppointments = [],
        isLoading: isLoadingTable,
        isError: isErrorTable,
        error: errorTable,
        refetch: refetchTable,
    } = useQuery<AppointmentEnriched[]>({
        queryKey: [
            "appointments-table",
            page,
            limit,
            currentHeadquarter?.id,
            userInfo?.idOrganization,
        ],
        queryFn: () =>
            AppointmentsActionService.getAllAppointments(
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
    const { mutate: handleDeleteAppointment, isPending: isDeleting } = useMutation({
        mutationKey: ["delete-appointment"],
        mutationFn: async (idAppointment: string) => {
            await AppointmentsActionService.deleteAppointment(idAppointment);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["appointments-calendar"] });
            queryClient.invalidateQueries({ queryKey: ["appointments-table"] });
            queryClient.invalidateQueries({ queryKey: ["appointments-metrics"] });
            setFeedback({ variant: "success", message: "Cita eliminada correctamente" });
        },
        onError: (err: Error) => {
            setFeedback({
                variant: "error",
                message: err.message || "Error al eliminar la cita",
            });
        },
    });


    // FILTRADO COMPARTIDO
    const applyFilters = useCallback(
        (items: AppointmentEnriched[]): AppointmentEnriched[] => {
            return items.filter((a) => {
                const matchesStaff = staffFilter ? a.idStaff === staffFilter : true;
                const matchesStatus = statusFilter ? a.status === statusFilter : true;

                if (!matchesStaff || !matchesStatus) return false;
                if (!searchTerm.trim()) return true;

                const term = searchTerm.toLowerCase().trim();
                return (
                    a.clientName.toLowerCase().includes(term) ||
                    a.staffName.toLowerCase().includes(term) ||
                    a.serviceName.toLowerCase().includes(term) ||
                    translateStatusAppointment[a.status].toLowerCase().includes(term)
                );
            });
        },
        [staffFilter, statusFilter, searchTerm]
    );


    const filteredTable = useMemo(
        () => applyFilters(tableAppointments),
        [tableAppointments, applyFilters]
    );



    // HANDLERS
    const handleOpenCreate = (date?: string, startTime?: string) => {
        setAppointmentToEdit(null);
        setPrefillSlot({ date, startTime });
        setIsFormModalOpen(true);
    };

    const handleOpenEdit = (appointment: AppointmentEnriched) => {
        setAppointmentToEdit(appointment);
        setPrefillSlot({});
        setIsFormModalOpen(true);
    };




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
                            className="py-2 px-3 text-xs rounded-lg system-generic-border-shadow bg-light dark:bg-black-light text-gray-dark dark:text-light-accent focus:outline-none cursor-pointer"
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
                            className="py-2 px-3 text-xs rounded-lg system-generic-border-shadow bg-light dark:bg-black-light text-gray-dark dark:text-light-accent focus:outline-none cursor-pointer"
                        >
                            <option value="">Todos los estatus</option>
                            {STATUS_APPOINTMENT_CATALOG.map((opt) => (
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
                                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${viewMode === "calendar"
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
                                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${viewMode === "table"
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
                    <CalendarView
                        applyFilters={applyFilters}
                        staffFilter={staffFilter}
                        setFeedback={setFeedback}
                        handleOpenCreate={handleOpenCreate}
                        setSelectedAppointment={setSelectedAppointment}
                    />
                )}

                {/* VISTA 2: TABLA */}
                {viewMode === "table" && (
                    <Fallback
                        id="appointments-table-fallback"
                        data={filteredTable}
                        isLoading={isLoadingTable || isDeleting}
                        isError={isErrorTable}
                        errorMsg={errorTable?.message}
                        customLoader={<LoaderTablesOne />}
                        className="flex-1 min-h-0 flex flex-col"
                        onRetry={() => refetchTable()}
                        noDataPlaceholder={
                            <EmptyDataFilters
                                message={` ${(searchTerm || staffFilter || statusFilter) ? 'No se encontraron resultados' : 'No encontramos citas agendadas'}`}
                                description={
                                    searchTerm || staffFilter || statusFilter
                                        ? `No hay resultados para la busqueda realizada`
                                        : "Sin citas agendadas"
                                }
                                searchTerm={searchTerm ? searchTerm : undefined}
                                onReset={
                                    searchTerm || staffFilter || statusFilter
                                        ? () => {
                                            setSearchTerm("");
                                            setStaffFilter("");
                                            setStatusFilter("");
                                            deleteParam("search");
                                        }
                                        : () => { refetchTable(); }
                                }
                                resetText={searchTerm || staffFilter || statusFilter ? "Limpiar filtros" : "Actualizar"}
                            />
                        }
                    >
                        <section className="w-full flex-1 min-h-0 flex flex-col">
                            <div className="w-full flex-1 min-h-0 overflow-hidden rounded-2xl border border-gray/15 bg-light-accent shadow-theme-xs dark:border-gray/20 dark:bg-black-light flex flex-col">
                                <div className="flex-1 min-h-0 overflow-auto custom-scrollbar">
                                    <Table className="w-full border-collapse" id="appointments-table">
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
                                            {filteredTable.map((appointment) => (
                                                <TableRow
                                                    key={appointment.id}
                                                    className="group transition-colors hover:bg-brand/5 dark:hover:bg-brand/10"
                                                >
                                                    {/* 1. Cliente */}
                                                    <TableCell className="px-5 py-4">
                                                        <div className="flex flex-col gap-0.5">
                                                            <Link
                                                                href={ROUTES_LINKS.client_detail_route(
                                                                    appointment.idClient
                                                                )}
                                                                className="text-sm font-semibold text-gray-dark dark:text-light-accent hover:text-brand dark:hover:text-brand-light transition-colors"
                                                            >
                                                                {appointment.clientName}
                                                            </Link>
                                                            <span className="text-xs system-text-theme-light-gray">
                                                                {appointment.clientPhone}
                                                            </span>
                                                        </div>
                                                    </TableCell>

                                                    {/* 2. Servicio y Colaborador */}
                                                    <TableCell className="px-5 py-4">
                                                        <div className="flex flex-col gap-1">
                                                            <button
                                                                type="button"
                                                                onClick={() => setSelectedAppointment(appointment)}
                                                                className="text-left text-sm font-semibold text-gray-dark dark:text-light-accent hover:text-brand transition-colors cursor-pointer"
                                                            >
                                                                {appointment.serviceName}
                                                            </button>
                                                            <span className="inline-flex items-center gap-1 text-xs system-text-theme-light-gray">
                                                                <User className="size-3 text-brand" />
                                                                {appointment.staffName}
                                                            </span>
                                                        </div>
                                                    </TableCell>

                                                    {/* 3. Fecha y Horario */}
                                                    <TableCell className="px-5 py-4 text-center whitespace-nowrap">
                                                        <div className="inline-flex flex-col items-center gap-0.5 text-xs">
                                                            <span className="font-medium text-gray-dark dark:text-light-accent">
                                                                {getDateInfo(appointment.startAt).dateLong}
                                                            </span>
                                                            <span className="inline-flex items-center gap-1 system-text-theme-light-gray">
                                                                <Clock className="size-3 text-brand" />
                                                                {format(parseISO(appointment.startAt), "HH:mm")} -{" "}
                                                                {appointment.endAt
                                                                    ? format(parseISO(appointment.endAt), "HH:mm")
                                                                    : "xx:xx"}
                                                            </span>
                                                        </div>
                                                    </TableCell>

                                                    {/* 4. Importe */}
                                                    <TableCell className="px-5 py-4 text-center whitespace-nowrap">
                                                        <div className="flex flex-col items-center gap-1">
                                                            <span className="text-sm font-bold text-gray-dark dark:text-light-accent">
                                                                {formatCurrency(
                                                                    appointment.finalPrice,
                                                                    appointment.currency
                                                                )}
                                                            </span>
                                                            <Badge
                                                                color={
                                                                    appointment.paymentStatus === "paid"
                                                                        ? "success"
                                                                        : "warning"
                                                                }
                                                                variant="light"
                                                                size="xs"
                                                                dot={false}
                                                            >
                                                                {translatePaymentStatus[
                                                                    appointment.paymentStatus || "pending"
                                                                ]}
                                                            </Badge>
                                                        </div>
                                                    </TableCell>

                                                    {/* 5. Estado */}
                                                    <TableCell className="px-5 py-4 text-center whitespace-nowrap">
                                                        <Badge
                                                            color={STATUS_BADGE_COLOR[appointment.status]}
                                                            variant="light"
                                                            size="xs"
                                                        >
                                                            {translateStatusAppointment[appointment.status]}
                                                        </Badge>
                                                    </TableCell>

                                                    {/* 6. Acciones */}
                                                    <TableCell className="px-5 py-4 text-right whitespace-nowrap">
                                                        <ButtonsActions
                                                            editFunction={() => handleOpenEdit(appointment)}
                                                            editTooltip="Editar cita"
                                                            deleteFunction={() =>
                                                                handleDeleteAppointment(appointment.id)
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
            <AddOrEditAppointmentsModal
                isOpen={isFormModalOpen}
                onClose={() => setIsFormModalOpen(false)}
                appointmentToEdit={appointmentToEdit}
                initialDate={prefillSlot.date}
                initialStartTime={prefillSlot.startTime}
                onSuccessFeedback={(message) => setFeedback({ variant: "success", message })}
                onErrorFeedback={(message) => setFeedback({ variant: "error", message })}
            />

            {/* MODAL DETALLE Y CAMBIO DE ESTATUS */}
            <AppointmentsDetailModal
                appointment={selectedAppointment}
                onClose={() => setSelectedAppointment(null)}
                onEdit={(apt) => handleOpenEdit(apt)}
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

export default AppointmentsBoard;
