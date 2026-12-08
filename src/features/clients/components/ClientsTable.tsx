'use client';

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
    AlertTriangle,
    Calendar,
    Copy,
    Mail,
    MessageCircle,
    Phone,
    Plus,
    Search,
    TableCellsMerge,
    Tag,
    User,
    WalletCardsIcon,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { ClientsActionService } from "../services";
import type { Client, StatusClient } from "@/types/systemTypes";
import { useUserStore } from "@/store/useUserStore";
import { useIsMobile } from "@/hooks/useIsMobile";
import { usePagination } from "@/hooks/usePagination";
import { useParamsUrl } from "@/hooks/useParamsUrl";
import { ROUTES_LINKS } from "@/utils/constants";
import { translateStatusClient } from "@/utils/systemCatalogs";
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
import Skeleton from "@/components/skeleton/Skeleton";
import ButtonsActions from "@/components/ui/button/ButtonsActions";
import AddOrEditClientModal from "./AddOrEditClientModal";
import AvatarText from "@/components/ui/avatar/AvatarText";
import CopyInfoContact from "@/components/shared/CopyInfoContact";
import LoaderTablesOne from "@/components/shared/LoaderTablesOne";

const COLUMNS = [
    { key: "client", label: "Cliente", align: "text-left" },
    { key: "contact", label: "Contacto", align: "text-left" },
    { key: "lastVisit", label: "Última visita", align: "text-center" },
    { key: "status", label: "Estado", align: "text-center" },
    { key: "actions", label: "Acciones", align: "text-right" },
] as const;

const STATUS_BADGE_COLOR: Record<StatusClient, "success" | "warning" | "error"> = {
    active: "success",
    inactive: "warning",
    blocked: "error",
};

const getInitials = (name: string, lastName: string) =>
    `${name?.charAt(0) || ""}${lastName?.charAt(0) || ""}`.toUpperCase();

const ClientsTable: React.FC = () => {
    // HOOKS
    const { isMobile } = useIsMobile(900);
    const { page, limit, paginationInfo, setPage, setPaginationInfo } = usePagination({
        initLimit: 10,
        initPage: 1,
    });
    const { updateAddParam, deleteParam, getParam } = useParamsUrl();
    const { userInfo } = useUserStore();
    const queryClient = useQueryClient();

    // STATES
    const [toggleTable, setToggleTable] = useState<"table" | "cards">("table");
    const [searchTerm, setSearchTerm] = useState(getParam("search") || "");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [clientToEdit, setClientToEdit] = useState<Client | null>(null);
    const [feedback, setFeedback] = useState<{
        variant: "success" | "error";
        message: string;
    } | null>(null);

    // QUERY
    const {
        data: dataClients,
        isLoading,
        isError,
        error,
        refetch,
    } = useQuery<Client[]>({
        queryKey: ["clients-table", page, limit, userInfo?.idOrganization],
        queryFn: () =>
            ClientsActionService.getAllClients(page, limit, userInfo?.idOrganization).then((res) => {
                setPaginationInfo({ ...res });
                return res.docs;
            }),
        placeholderData: (previousData) => previousData,
    });

    // MUTATION DELETE
    const {
        mutate: handleDeleteClient,
        isPending: isPendingDelete,
    } = useMutation({
        mutationKey: ["delete-client"],
        mutationFn: async (idClient: string) => {
            await ClientsActionService.deleteClient(idClient);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["clients-table"] });
            queryClient.invalidateQueries({ queryKey: ["clients-metrics"] });
            setFeedback({ variant: "success", message: "Cliente eliminado correctamente" });
        },
        onError: (err: Error) => {
            setFeedback({
                variant: "error",
                message: err.message || "Error al eliminar el cliente",
            });
        },
    });

    // FILTRADO EN MEMORIA
    const filteredClients = useMemo(() => {
        if (!dataClients) return [];
        if (!searchTerm.trim()) return dataClients;

        const term = searchTerm.toLowerCase().trim();
        return dataClients.filter((c) => {
            const fullName = `${c.name} ${c.lastName}`.toLowerCase();
            const email = c.email.toLowerCase();
            const phone = c.phone.toLowerCase();
            const tags = (c.tags || []).join(" ").toLowerCase();
            const status = translateStatusClient[c.status].toLowerCase();

            return (
                fullName.includes(term) ||
                email.includes(term) ||
                phone.includes(term) ||
                tags.includes(term) ||
                status.includes(term)
            );
        });
    }, [dataClients, searchTerm]);

    // HANDLERS MODAL
    const handleOpenCreate = () => {
        setClientToEdit(null);
        setIsModalOpen(true);
    };

    const handleOpenEdit = (client: Client) => {
        setClientToEdit(client);
        setIsModalOpen(true);
    };


    // EFFECTS
    useEffect(() => {
        setToggleTable(isMobile ? "cards" : "table");
    }, [isMobile]);

    return (
        <>
            <div className="flex-1 min-h-0 flex flex-col sm:space-y-3">
                {/* Buscador + Botón nuevo cliente */}
                <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-0">
                    <div className="relative flex-1 max-w-xs">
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
                            placeholder="Buscar por nombre, correo, teléfono o etiqueta..."
                            className="w-full pl-10 py-2 text-sm rounded-xl system-generic-border-shadow bg-light dark:bg-black-light text-gray-dark dark:text-light-accent placeholder:text-gray/50 placeholder:text-xs focus:outline-none transition"
                        />
                    </div>

                    <div className="text-end mb-3 sm:mb-0">
                        <button
                            type="button"
                            onClick={handleOpenCreate}
                            className="inline-flex items-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs bg-brand dark:bg-brand-dark text-gray-light hover:bg-brand-dark dark:hover:bg-brand/30 transition cursor-pointer"
                            aria-label="Agregar nuevo cliente"
                        >
                            <Plus className="size-3.5" />
                            Añadir Cliente
                        </button>
                    </div>
                </div>

                {/* Contenedor con Fallback */}
                <Fallback
                    id="clients-table-fallback"
                    data={filteredClients}
                    isLoading={isLoading || isPendingDelete}
                    isError={isError}
                    errorMsg={error?.message}
                    customLoader={<LoaderTablesOne />}
                    className="flex-1 min-h-0 flex flex-col"
                    onRetry={() => refetch()}
                    noDataPlaceholder={
                        <EmptyDataFilters
                            message="No encontramos clientes"
                            searchTerm={searchTerm}
                            onReset={
                                searchTerm
                                    ? () => {
                                        setSearchTerm("");
                                        deleteParam("search");
                                    }
                                    : undefined
                            }
                        />
                    }
                >
                    <div className="flex items-center justify-center gap-3 mb-1">
                        <div className="text-xs font-semibold text-center system-bg-theme-light-dark">
                            Coincidencias:{" "}
                            <span className="text-gray-dark dark:text-light-accent font-bold">
                                {filteredClients.length}
                            </span>
                        </div>

                        {!isMobile && (
                            <div className="flex items-center p-1 rounded-xl border border-gray/20 bg-light-accent dark:border-gray/30 dark:bg-black-light gap-1">
                                <Tooltip content="Vista Tabla">
                                    <button
                                        type="button"
                                        onClick={() => setToggleTable("table")}
                                        className={`p-1.5 rounded-lg transition-colors cursor-pointer ${toggleTable === "table"
                                            ? "bg-brand text-light-accent shadow-xs"
                                            : "text-gray hover:text-gray-dark dark:text-gray-light/70 dark:hover:text-light-accent"
                                            }`}
                                        aria-label="Vista Tabla"
                                    >
                                        <TableCellsMerge className="size-4" />
                                    </button>
                                </Tooltip>

                                <Tooltip content="Vista Cards">
                                    <button
                                        type="button"
                                        onClick={() => setToggleTable("cards")}
                                        className={`p-1.5 rounded-lg transition-colors cursor-pointer ${toggleTable === "cards"
                                            ? "bg-brand text-light-accent shadow-xs"
                                            : "text-gray hover:text-gray-dark dark:text-gray-light/70 dark:hover:text-light-accent"
                                            }`}
                                        aria-label="Vista Cards"
                                    >
                                        <WalletCardsIcon className="size-4" />
                                    </button>
                                </Tooltip>
                            </div>
                        )}
                    </div>

                    {/* VISTA 1: TABLA */}
                    {toggleTable === "table" && (
                        <section className="w-full flex-1 min-h-0 flex flex-col">
                            <div className="w-full flex-1 min-h-0 overflow-hidden rounded-2xl border border-gray/15 bg-light-accent shadow-theme-xs dark:border-gray/20 dark:bg-black-light flex flex-col">
                                <div className="flex-1 min-h-0 overflow-auto custom-scrollbar">
                                    <Table className="w-full border-collapse" id="clients-table">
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
                                            {filteredClients.map((client) => (
                                                <TableRow
                                                    key={client.id}
                                                    className="group transition-colors hover:bg-brand/5 dark:hover:bg-brand/10"
                                                >
                                                    {/* 1. Cliente */}
                                                    <TableCell className="px-5 py-4 max-w-xs">
                                                        <div className="flex items-center gap-3.5">

                                                            <AvatarText name={client.name + ' ' + client.lastName} size="small" />

                                                            <div className="space-y-1 flex flex-col min-w-0">
                                                                <Link
                                                                    href={ROUTES_LINKS.client_detail_route(client.id)}
                                                                    className="text-sm font-semibold text-gray-dark dark:text-light-accent hover:text-brand dark:hover:text-brand-light transition-colors truncate"
                                                                >
                                                                    {client.name} {client.lastName}
                                                                </Link>

                                                                {client.tags && client.tags.length > 0 && (
                                                                    <div className="flex items-center gap-1 flex-wrap">
                                                                        {client.tags.slice(0, 3).map((tag) => (
                                                                            <Badge
                                                                                key={tag}
                                                                                color="success"
                                                                                variant="light"
                                                                                size="xs"
                                                                                dot={false}
                                                                            >
                                                                                {tag}
                                                                            </Badge>
                                                                        ))}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </TableCell>

                                                    {/* 2. Contacto */}
                                                    <TableCell className="px-5 py-4 flex gap-2 items-center">
                                                        <div className="flex flex-col gap-1 text-xs system-text-theme-light-gray">
                                                            <span className="inline-flex items-center gap-1.5">
                                                                <Mail className="size-3.5 text-brand shrink-0" />
                                                                <span className="truncate max-w-52">{client.email}</span>
                                                            </span>
                                                            <div className="flex flex-col gap-1">
                                                                <span className="inline-flex items-center gap-1.5">
                                                                    <Phone className="size-3.5 text-gray/60 shrink-0" />
                                                                    {
                                                                        client?.phone
                                                                            ? client.phone
                                                                            : <span className="system-text-theme-muted italic">s/t</span>
                                                                    }
                                                                </span>
                                                                <span className="inline-flex items-center gap-1.5">
                                                                    <MessageCircle className="size-3.5 text-success" />
                                                                    {
                                                                        client?.whatsapp
                                                                            ? client.whatsapp
                                                                            : <span className="system-text-theme-muted italic">s/w</span>
                                                                    }
                                                                </span>

                                                            </div>
                                                        </div>
                                                        <div>
                                                            <CopyInfoContact
                                                                email={client.email}
                                                                phone={client.phone}
                                                                whatsapp={client.whatsapp}
                                                                name={`${client.name} ${client.lastName}`}
                                                            />
                                                        </div>
                                                    </TableCell>

                                                    {/* 3. Última Visita */}
                                                    <TableCell className="px-5 py-4 text-center whitespace-nowrap">
                                                        {client.lastVisitAt ? (
                                                            <div className="inline-flex flex-col items-start gap-0.5 text-xs text-gray dark:text-gray-light/80">
                                                                <span className="inline-flex items-center gap-1.5 font-medium text-gray-dark dark:text-light-accent">
                                                                    <Calendar className="size-3.5 text-brand shrink-0" />
                                                                    {getDateInfo(client.lastVisitAt).dateLong}
                                                                </span>
                                                                <span className="text-[11px] italic system-text-theme-muted">
                                                                    Alta: {getDateInfo(client.createdAt).dateShort}
                                                                </span>
                                                            </div>
                                                        ) : (
                                                            <span className="text-xs italic system-text-theme-muted">
                                                                Sin visitas registradas
                                                            </span>
                                                        )}
                                                    </TableCell>

                                                    {/* 4. Estado */}
                                                    <TableCell className="px-5 py-4 text-center whitespace-nowrap">
                                                        <div className="flex flex-col items-center gap-1">
                                                            <Badge
                                                                color={STATUS_BADGE_COLOR[client.status]}
                                                                variant="light"
                                                                size="sm"
                                                                pulse={client.status === "active"}
                                                            >
                                                                {translateStatusClient[client.status]}
                                                            </Badge>
                                                            {client?.noShowCount && client.noShowCount > 0
                                                                ? (
                                                                    <span className="inline-flex items-center gap-1 text-[11px] text-warning-dark font-medium">
                                                                        <AlertTriangle className="size-3" />

                                                                        {client.noShowCount} inasistencia
                                                                        {client.noShowCount === 1 ? "" : "s"} {/* solo acompleta el plural de inasistencias */}
                                                                    </span>
                                                                ) : <span></span>
                                                            }
                                                        </div>
                                                    </TableCell>

                                                    {/* 5. Acciones */}
                                                    <TableCell className="px-5 py-4 text-right whitespace-nowrap">
                                                        <ButtonsActions
                                                            viewHref={ROUTES_LINKS.client_detail_route(client.id)}
                                                            viewTooltip="Ver perfil y expediente"
                                                            editFunction={() => handleOpenEdit(client)}
                                                            editTooltip="Editar cliente"
                                                            deleteFunction={() => handleDeleteClient(client.id)}
                                                            deleteTooltip="Eliminar cliente"
                                                        />
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            </div>
                        </section>
                    )}

                    {/* VISTA 2: CARDS */}
                    {toggleTable === "cards" && (
                        <section className="w-full flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-1">
                            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                                {filteredClients.map((client) => (
                                    <article
                                        key={client.id}
                                        className="flex flex-col justify-between p-4 rounded-2xl border border-gray/20 bg-light-accent shadow-theme-xs hover:border-brand dark:border-gray/25 dark:bg-black-light transition gap-3"
                                    >
                                        {/* Header tarjeta */}
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <Link
                                                    href={ROUTES_LINKS.client_detail_route(client.id)}
                                                    className="relative size-12 rounded-full overflow-hidden bg-brand/15 border border-gray/15 shrink-0 flex items-center justify-center text-sm font-bold text-brand dark:text-brand-light"
                                                >
                                                    {getInitials(client.name, client.lastName)}
                                                </Link>
                                                <div className="min-w-0">
                                                    <Link
                                                        href={ROUTES_LINKS.client_detail_route(client.id)}
                                                        className="text-sm font-bold text-gray-dark dark:text-light-accent hover:text-brand transition-colors truncate block"
                                                    >
                                                        {client.name} {client.lastName}
                                                    </Link>
                                                    <p className="text-xs system-text-theme-light-gray truncate flex gap-1 items-center">
                                                        {client.email}
                                                    </p>
                                                </div>
                                            </div>

                                            <Badge
                                                color={STATUS_BADGE_COLOR[client.status]}
                                                variant="light"
                                                size="xs"
                                                pulse={client.status === "active"}
                                            >
                                                {translateStatusClient[client.status]}
                                            </Badge>
                                        </div>

                                        {/* Datos de contacto y tags */}
                                        <div className="space-y-2 text-xs system-text-theme-light-gray">
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="flex flex-col gap-2">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <Phone className="size-3.5 text-brand" />
                                                        {
                                                            client?.phone
                                                                ? client.phone
                                                                : <span className="system-text-theme-muted italic">No tiene phone</span>
                                                        }

                                                    </div>

                                                    <div className="inline-flex items-center gap-1.5">
                                                        <MessageCircle className="size-3.5 text-success" />
                                                        {
                                                            client?.whatsapp
                                                                ? client.whatsapp
                                                                : <span className="system-text-theme-muted italic">No tiene whatsapp</span>
                                                        }
                                                    </div>
                                                </div>

                                                <div className="flex flex-col gap-1.5">

                                                    {(client.noShowCount || 0) > 0 && (
                                                        <span className="inline-flex items-center gap-1 text-[11px] text-warning-dark font-medium">
                                                            <AlertTriangle className="size-3" />
                                                            {client.noShowCount} falta{client.noShowCount === 1 ? "" : "s"}
                                                        </span>
                                                    )}

                                                </div>

                                            </div>

                                            {client.tags && client.tags.length > 0 && (
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                    {client.tags.map((tag) => (
                                                        <Badge
                                                            key={tag}
                                                            color="primary"
                                                            variant="light"
                                                            size="xs"
                                                            dot={false}
                                                            startIcon={<Tag className="size-2.5" />}
                                                        >
                                                            {tag}
                                                        </Badge>
                                                    ))}
                                                </div>
                                            )}
                                        </div>

                                        {/* Footer */}
                                        <div className="flex items-center justify-between pt-3 border-t border-gray/10 dark:border-gray/20">
                                            <div className="flex flex-col gap-0.5">
                                                <span className="text-[11px] system-text-theme-muted">
                                                    Última visita
                                                </span>
                                                <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-dark dark:text-light-accent">
                                                    <Calendar className="size-3.5 text-brand" />
                                                    {client.lastVisitAt
                                                        ? getDateInfo(client.lastVisitAt).dateShort
                                                        : "Sin visitas"}
                                                </span>
                                            </div>

                                            <div className="flex items-center justify-between gap-2">
                                                <div className="p-1.5 rounded-lg border border-gray-light dark:border-gray/50">
                                                    <CopyInfoContact email={client?.email} phone={client?.phone} whatsapp={client?.whatsapp} />
                                                </div>
                                                <ButtonsActions
                                                    viewHref={ROUTES_LINKS.client_detail_route(client.id)}
                                                    viewTooltip="Ver perfil y expediente"
                                                    editFunction={() => handleOpenEdit(client)}
                                                    editTooltip="Editar cliente"
                                                    deleteFunction={() => handleDeleteClient(client.id)}
                                                    deleteTooltip="Eliminar cliente"
                                                />
                                            </div>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        </section>
                    )}

                    <div className="shrink-0 pt-2">
                        <Pagination
                            paginationInfo={paginationInfo}
                            onPageChange={setPage}
                            currentPage={page}
                        />
                    </div>
                </Fallback>
            </div>

            {/* MODAL CREAR / EDITAR CLIENTE */}
            <AddOrEditClientModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                clientToEdit={clientToEdit}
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

export default ClientsTable;
