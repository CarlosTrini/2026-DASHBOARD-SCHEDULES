'use client';

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
    Calendar,
    TableCellsMerge,
    WalletCardsIcon,
    Search,
    Clock,
    Tag,
    Percent,
    Plus,
    Sparkles,
} from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ServicesActionService } from "../services";
import type { Service } from "@/types/systemTypes";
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
import { useIsMobile } from "@/hooks/useIsMobile";
import { usePagination } from "@/hooks/usePagination";
import Pagination from "@/components/ui/table/Pagination";
import { useParamsUrl } from "@/hooks/useParamsUrl";
import { useHeadquarterStore } from "@/store/useHeadquarterStore";
import EmptyDataFilters from "@/components/common/EmptyDataFilters";
import { ROUTES_LINKS } from "@/utils/constants";
import Alert from "@/components/ui/alert/Alert";
import Skeleton from "@/components/skeleton/Skeleton";
import { getDateInfo } from "@/utils/dates";
import ButtonsActions from "@/components/ui/button/ButtonsActions";

// Configuración de columnas de la tabla
const COLUMNS = [
    { key: "service", label: "Servicio", align: "text-left" },
    { key: "price", label: "Precio", align: "text-center" },
    { key: "duration", label: "Duración", align: "text-center" },
    { key: "status", label: "Estado", align: "text-center" },
    { key: "createdAt", label: "Alta y Últ. Actualización", align: "text-center" },
    { key: "actions", label: "Acciones", align: "text-right" },
] as const;

const formatPrice = (price: number, currency: string = "MXN") =>
    new Intl.NumberFormat("es-MX", {
        style: "currency",
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    }).format(price);

const ServicesTable: React.FC = () => {

    // HOOKS
    const { isMobile } = useIsMobile(900);
    const {
        page,
        limit,
        paginationInfo,
        setPage,
        // setLimit,
        setPaginationInfo,
    } = usePagination({ initLimit: 10, initPage: 1 });
    const { updateAddParam, deleteParam, getParam } = useParamsUrl();
    const { currentHeadquarter } = useHeadquarterStore();

    // STATES
    const [toggleTable, setToggleTable] = useState<"table" | "cards">("table");
    const [searchTerm, setSearchTerm] = useState(getParam("search") || "");

    // QUERY
    // Consulta de datos de servicios
    const {
        data: dataServices,
        isLoading,
        isError,
        error,
        refetch,
    } = useQuery<Service[]>({
        queryKey: ["services-table", page, limit, currentHeadquarter?.id],
        queryFn: () =>
            ServicesActionService.getAllServices(page, limit, currentHeadquarter?.id!)
                .then((res) => {
                    setPaginationInfo({ ...res });
                    return res.docs;
                }),
        placeholderData: (previousData) => previousData,
    });

    const {
        mutate: handleDeleteService,
        isPending: isPendingDelete,
        isSuccess: isSuccessDelete,
        isError: isErrorDelete,
        error: errorDelete,
    } = useMutation({
        mutationKey: ["delete-service"],
        mutationFn: async (idService: string) => {
            await ServicesActionService.deleteService(idService, currentHeadquarter?.id!);
        },
        onSuccess: async () => {
            refetch();
        },
        onError: (error) => {
            console.error("delete service ==>", error);
        },
    });

    // FUNCTIONS
    // Filtrado de servicios en memoria (por nombre, descripción, categoría, precio o estado)
    const filteredServices = useMemo(() => {
        if (!dataServices) return [];
        if (!searchTerm.trim()) {
            return dataServices;
        }

        const term = searchTerm.toLowerCase().trim();
        return dataServices.filter((s) => {
            const name = s.name.toLowerCase();
            const description = s.description?.toLowerCase() || "";
            const category = s.category?.toLowerCase() || "";
            const statusLabel = s.available ? "disponible" : "no disponible";
            const price = String(s.price);

            return (
                name.includes(term) ||
                description.includes(term) ||
                category.includes(term) ||
                statusLabel.includes(term) ||
                price.includes(term)
            );
        });
    }, [dataServices, searchTerm]);

    // SKELETON LOADER
    const ServicesSkeleton = () => (
        <>
            <Skeleton type="container" className="w-40 h-10 mx-auto flex items-center justify-center p-1 mb-2">
                <Skeleton type="text" className="w-30 h-5" />
            </Skeleton>
            <Skeleton type="container" className="w-full p-4 space-y-4">
                <Skeleton type="text" className="h-10 w-full rounded-xl" />
                {[...Array(5)].map((_, i) => (
                    <div
                        key={`services-table-loader-skeleton-${i}`}
                        className="flex items-center justify-between gap-4 py-3 border-b border-gray/10 dark:border-gray/20 last:border-0"
                    >
                        <div className="flex items-center gap-3">
                            <Skeleton type="text" className="size-11 rounded-xl shrink-0" />
                            <div className="space-y-1.5">
                                <Skeleton type="text" className="h-3.5 w-36" />
                                <Skeleton type="text" className="h-2.5 w-24" />
                            </div>
                        </div>
                        <Skeleton type="text" className="h-4 w-24 hidden md:block" />
                        <Skeleton type="text" className="h-6 w-20 rounded-full" />
                        <Skeleton type="text" className="h-8 w-16 rounded-lg" />
                    </div>
                ))}
            </Skeleton>
        </>
    );

    // EFFECTS
    // Adaptación automática a móvil
    useEffect(() => {
        setToggleTable(isMobile ? "cards" : "table");
    }, [isMobile]);

    return (
        <>
            <div className="flex-1 min-h-0 flex flex-col sm:space-y-3">
                {/* Buscador + Botón nuevo servicio */}
                <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-0">
                    {/* Buscador de servicios */}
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
                            placeholder="Buscar por nombre, categoría, precio o estado..."
                            className="w-full pl-10 py-2 text-sm rounded-xl system-generic-border-shadow bg-light dark:bg-black-light text-gray-dark dark:text-light-accent placeholder:text-gray/50 placeholder:text-xs focus:outline-none transition"
                        />
                    </div>

                    {/* Botón nuevo servicio */}
                    <div className="text-end mb-3 sm:mb-0">
                        <Link
                            href={ROUTES_LINKS.service_new_route}
                            className="inline-flex items-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs bg-brand dark:bg-brand-dark text-gray-light hover:bg-brand-dark dark:hover:bg-brand/30 transition cursor-pointer"
                            aria-label="Agregar nuevo servicio"
                        >
                            <Plus className="size-3.5" />
                            Añadir Servicio
                        </Link>
                    </div>
                </div>

                {/* Contenedor con Fallback */}
                <Fallback
                    id="services-table-fallback"
                    data={filteredServices}
                    isLoading={isLoading || isPendingDelete}
                    isError={isError}
                    errorMsg={error?.message}
                    customLoader={<ServicesSkeleton />}
                    className="flex-1 min-h-0 flex flex-col"
                    onRetry={() => refetch()}
                    noDataPlaceholder={
                        <EmptyDataFilters
                            message="No encontramos servicios"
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
                        {/* INDICADOR DE COINCIDENCIAS */}
                        <div className="text-xs font-semibold text-center system-bg-theme-light-dark">
                            Coincidencias:{" "}
                            <span className="text-gray-dark dark:text-light-accent font-bold">
                                {filteredServices.length}
                            </span>
                        </div>

                        {/* Acciones y selector de vista */}
                        <div className="flex items-center justify-start gap-3">
                            {/* Toggle Tabla / Cards (Oculto en móvil) */}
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
                    </div>

                    {/* VISTA 1: TABLA (Escritorio / Laptop) */}
                    {toggleTable === "table" && (
                        <section className="w-full flex-1 min-h-0 flex flex-col">
                            <div className="w-full flex-1 min-h-0 overflow-hidden rounded-2xl border border-gray/15 bg-light-accent shadow-theme-xs dark:border-gray/20 dark:bg-black-light flex flex-col">
                                <div className="flex-1 min-h-0 overflow-auto custom-scrollbar">
                                    <Table className="w-full border-collapse" id="services-table">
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
                                            {
                                                filteredServices.map((service) => {
                                                    const hasDiscount =
                                                        service.discount !== null && service.discount > 0;
                                                    const finalPrice = hasDiscount
                                                        ? service.price * (1 - (service.discount || 0) / 100)
                                                        : service.price;

                                                    return (
                                                        <TableRow
                                                            key={service.id}
                                                            className="group transition-colors hover:bg-brand/5 dark:hover:bg-brand/10"
                                                        >
                                                            {/* 1. Servicio (Imagen + Nombre + Descripción + Categoría) */}
                                                            <TableCell className="px-5 py-4 max-w-xs">
                                                                <div className="flex items-center gap-3.5">
                                                                    <div className="relative size-12 rounded-xl overflow-hidden bg-brand/10 border border-gray/15 dark:border-gray/25 shrink-0 flex items-center justify-center">
                                                                        {service.image ? (
                                                                            <Image
                                                                                src={service.image}
                                                                                alt={service.name}
                                                                                fill
                                                                                sizes="48px"
                                                                                className="object-cover"
                                                                            />
                                                                        ) : (
                                                                            <Sparkles className="size-5 text-brand" />
                                                                        )}
                                                                    </div>

                                                                    <div className="space-y-1 flex flex-col min-w-0">
                                                                        <span className="text-sm font-semibold text-gray-dark dark:text-light-accent truncate">
                                                                            {service.name}
                                                                        </span>
                                                                        {service.description && (
                                                                            <p className="text-xs system-text-theme-light-gray line-clamp-1">
                                                                                {service.description}
                                                                            </p>
                                                                        )}
                                                                        <div className="flex items-center gap-2 flex-wrap">
                                                                            {service.category && (
                                                                                <Badge color="primary" variant="light" size="xs" dot={false}>
                                                                                    {service.category}
                                                                                </Badge>
                                                                            )}
                                                                            <span className="text-[11px] italic text-gray/60 dark:text-gray-light/50">
                                                                                ID: {service.id.slice(0, 8)}
                                                                            </span>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </TableCell>

                                                            {/* 2. Precio y Descuento */}
                                                            <TableCell className="px-5 py-4 text-center whitespace-nowrap">
                                                                <div className="flex flex-col items-center gap-1">
                                                                    <span className="text-sm font-bold text-gray-dark dark:text-light-accent">
                                                                        {formatPrice(finalPrice, service.currency)}
                                                                    </span>
                                                                    {hasDiscount && (
                                                                        <div className="flex items-center gap-1.5">
                                                                            <span className="text-[11px] line-through text-gray/60 dark:text-gray-light/50">
                                                                                {formatPrice(service.price, service.currency)}
                                                                            </span>
                                                                            <Badge color="warning" variant="light" size="xs" dot={false}>
                                                                                -{service.discount}%
                                                                            </Badge>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </TableCell>

                                                            {/* 3. Duración */}
                                                            <TableCell className="px-5 py-4 text-center whitespace-nowrap">
                                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gray/8 dark:bg-white/5 text-xs font-medium text-gray-dark dark:text-gray-light">
                                                                    <Clock className="size-3.5 text-brand dark:text-brand-light shrink-0" />
                                                                    {service.durationMinutes} min
                                                                </span>
                                                            </TableCell>

                                                            {/* 4. Estado */}
                                                            <TableCell className="px-5 py-4 text-center whitespace-nowrap">
                                                                <Badge
                                                                    color={service.available ? "success" : "error"}
                                                                    variant="light"
                                                                    size="xs"
                                                                    pulse={service.available}
                                                                >
                                                                    {service.available ? "Disponible" : "No disponible"}
                                                                </Badge>
                                                            </TableCell>

                                                            {/* 5. Fecha de Alta y Última Actualización */}
                                                            <TableCell className="px-5 py-4 text-center whitespace-nowrap">
                                                                <div className="flex flex-col items-center gap-1.5 text-xs text-gray dark:text-gray-light/80">
                                                                    <div className="flex items-center gap-1.5">
                                                                        <Calendar className="size-3.5 text-gray/50 shrink-0" />
                                                                        <span>{getDateInfo(service.createdAt).dateLong}</span>
                                                                    </div>
                                                                    <span className="italic">
                                                                        <span className="text-xs text-brand/80">Últ. mod: </span>
                                                                        {getDateInfo(service.updatedAt).dateShort}
                                                                    </span>
                                                                </div>
                                                            </TableCell>

                                                            {/* 6. Acciones */}
                                                            <TableCell className="px-5 py-4 text-right whitespace-nowrap">
                                                                <ButtonsActions
                                                                    editHref={ROUTES_LINKS.service_edit_route(service.id)}
                                                                    deleteFunction={() => handleDeleteService(service.id)}
                                                                    editTooltip="Editar servicio"
                                                                    deleteTooltip="Eliminar servicio"
                                                                />
                                                            </TableCell>
                                                        </TableRow>
                                                    );
                                                })}
                                        </TableBody>
                                    </Table>
                                </div>
                            </div>
                        </section>
                    )}

                    {/* VISTA 2: CARDS (Móvil y Cuadrícula Responsiva) */}
                    {toggleTable === "cards" && (
                        <section className="w-full flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-1">
                            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                                {
                                    filteredServices.map((service) => {
                                        const hasDiscount =
                                            service.discount !== null && service.discount > 0;
                                        const finalPrice = hasDiscount
                                            ? service.price * (1 - (service.discount || 0) / 100)
                                            : service.price;

                                        return (
                                            <article
                                                key={service.id}
                                                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-gray/20 bg-light-accent shadow-theme-xs hover:border-brand dark:border-gray/25 dark:bg-black-light transition"
                                            >
                                                {/* Imagen de portada de la tarjeta */}
                                                <div className="relative h-36 w-full bg-brand/10 overflow-hidden shrink-0">
                                                    {service.image ? (
                                                        <Image
                                                            src={service.image}
                                                            alt={service.name}
                                                            fill
                                                            sizes="(max-width: 768px) 100vw, 400px"
                                                            className="object-cover"
                                                        />
                                                    ) : (
                                                        <div className="size-full flex items-center justify-center">
                                                            <Sparkles className="size-8 text-brand/60" />
                                                        </div>
                                                    )}
                                                    <div className="absolute inset-0 bg-linear-to-t from-black/65 via-black/15 to-transparent" />

                                                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                                                        <Badge
                                                            color={service.available ? "success" : "error"}
                                                            variant="solid"
                                                            size="xs"
                                                            pulse={service.available}
                                                        >
                                                            {service.available ? "Disponible" : "No disponible"}
                                                        </Badge>
                                                        {hasDiscount && (
                                                            <Badge
                                                                color="warning"
                                                                variant="solid"
                                                                size="xs"
                                                                dot={false}
                                                                startIcon={<Percent className="size-2.5" />}
                                                            >
                                                                -{service.discount}%
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Cuerpo de la tarjeta */}
                                                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                                                    <div className="space-y-1.5">
                                                        <div className="flex items-start justify-between gap-2">
                                                            <h4 className="text-sm font-bold text-gray-dark dark:text-light-accent line-clamp-1">
                                                                {service.name}
                                                            </h4>
                                                            {service.category && (
                                                                <Badge color="primary" variant="light" size="xs" dot={false}>
                                                                    {service.category}
                                                                </Badge>
                                                            )}
                                                        </div>

                                                        {service.description && (
                                                            <p className="text-xs system-text-theme-light-gray line-clamp-2">
                                                                {service.description}
                                                            </p>
                                                        )}
                                                    </div>

                                                    {/* Precio y Duración */}
                                                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray/10 dark:border-gray/20">
                                                        <div className="flex items-baseline gap-1.5">
                                                            <Tag className="size-3.5 text-brand self-center shrink-0" />
                                                            <span className="text-base font-bold text-gray-dark dark:text-light-accent">
                                                                {formatPrice(finalPrice, service.currency)}
                                                            </span>
                                                            {hasDiscount && (
                                                                <span className="text-[11px] line-through text-gray/60 dark:text-gray-light/50">
                                                                    {formatPrice(service.price, service.currency)}
                                                                </span>
                                                            )}
                                                        </div>

                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-gray/8 dark:bg-white/5 text-xs font-medium text-gray-dark dark:text-gray-light">
                                                            <Clock className="size-3 text-brand dark:text-brand-light" />
                                                            {service.durationMinutes} min
                                                        </span>
                                                    </div>

                                                    {/* Footer de Tarjeta: Fechas + Acciones */}
                                                    <div className="flex items-center justify-between pt-3 border-t border-gray/10 dark:border-gray/20">
                                                        <div className="flex flex-col gap-1">
                                                            <span className="inline-flex items-center gap-1.5 text-xs text-gray/70 dark:text-gray-light/60">
                                                                <Calendar className="size-3.5 text-brand" />
                                                                {getDateInfo(service.createdAt).dateLong}
                                                            </span>
                                                            <span className="inline-flex items-center gap-1 text-[11px] text-gray/70 dark:text-gray-light/60 italic">
                                                                <span className="text-brand/80">Últ. mod:</span>
                                                                {getDateInfo(service.updatedAt).dateShort}
                                                            </span>
                                                        </div>

                                                        <ButtonsActions
                                                            editHref={ROUTES_LINKS.service_edit_route(service.id)}
                                                            deleteFunction={() => handleDeleteService(service.id)}
                                                            editTooltip="Editar servicio"
                                                            deleteTooltip="Eliminar servicio"
                                                        />
                                                    </div>
                                                </div>
                                            </article>
                                        );
                                    })}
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

                {/* ALERTS DE ERROR O ÉXITO AL ELIMINAR */}
                {isErrorDelete && (
                    <Alert
                        title="¡Ups!"
                        message={errorDelete?.message}
                        variant="error"
                        timer={2500}
                        position="bottom-right"
                    />
                )}
                {isSuccessDelete && (
                    <Alert
                        title="¡Listo!"
                        message="Se ha eliminado correctamente"
                        variant="success"
                        timer={2500}
                        position="bottom-right"
                    />
                )}
            </div>
        </>
    );
};

export default ServicesTable;
