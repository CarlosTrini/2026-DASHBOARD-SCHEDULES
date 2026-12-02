'use client';

import React, { useMemo, useState } from "react";
import Image from "next/image";
import {
    Calendar,
    Mail,
    Pencil,
    Trash2,
    Search,
    Phone,
    Building2,
    MapPin,
    Plus,
    Clock,
    Dot,
    ChevronDown,
    Star,
    MessageCircle,
    UserPlusIcon,
    Building,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import Fallback from "@/components/fallbackQuery/Fallback";
import { useParamsUrl } from "@/hooks/useParamsUrl";
import { useHeadquarterStore } from "@/store/useHeadquarterStore";
import EmptyDataFilters from "@/components/shared/EmptyDataFilters";
import Button from "@/components/ui/button/Button";
import Badge from "@/components/ui/badge/Badge";
import Tooltip from "@/components/ui/tooltip/Tooltip";
import { Dropdown } from "@/components/ui/dropdown/Dropdown";
import type { Headquarters } from "@/types/headquarters";
import type { Days } from "@/types/systemTypes";
import { HeadquartersActionService } from "../services";
import { useUserStore } from "@/store/useUserStore";
import { ROUTES_LINKS, TRANSLATE_DAYS } from "@/utils/constants";
import Link from "next/link";
import ButtonsActions from "@/components/shared/ButtonsActions";


const DAYS_BY_INDEX: Days[] = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
];

const HeadquartersCards: React.FC = () => {

    // HOOKS
    const { updateAddParam, deleteParam, getParam } = useParamsUrl();
    const { currentHeadquarter } = useHeadquarterStore();
    const { userInfo } = useUserStore();

    // STATES
    const [searchTerm, setSearchTerm] = useState(getParam('search') || '');
    const [openScheduleId, setOpenScheduleId] = useState<string | null>(null);

    // QUERY
    // Consulta de las sedes pertenecientes a la organización del usuario
    const { data: dataHq, isLoading, isError, error, refetch } = useQuery<Headquarters[]>({
        queryKey: ["headquarters-cards", userInfo?.idOrganization],
        queryFn: () => HeadquartersActionService.getAllHqByIdOrg(userInfo?.idOrganization || ''),
        placeholderData: (previousData) => previousData,
    });

    // FILTRADO EN MEMORIA
    const filteredHq = useMemo(() => {
        if (!dataHq) return [];
        if (!searchTerm.trim()) return dataHq;
        const term = searchTerm.toLowerCase().trim();
        return dataHq.filter((hq) => {
            const name = hq.name.toLowerCase();
            const city = hq.city?.toLowerCase() || "";
            const state = hq.state?.toLowerCase() || "";
            const street = hq.street?.toLowerCase() || "";
            const phone = hq.phone?.toLowerCase() || "";
            const email = hq.email?.toLowerCase() || "";
            return (
                name.includes(term) ||
                city.includes(term) ||
                state.includes(term) ||
                street.includes(term) ||
                phone.includes(term) ||
                email.includes(term)
            );
        });
    }, [dataHq, searchTerm]);

    // Formato amigable de fecha
    const formatDate = (dateStr?: string) => {
        if (!dateStr) return "-";
        const date = new Date(dateStr);
        return isNaN(date.getTime())
            ? dateStr
            : date.toLocaleDateString("es-ES", {
                day: "2-digit",
                month: "short",
                year: "numeric",
            });
    };

    // SKELETON LOADER PARA LA CUADRÍCULA DE SEDES
    const HeadquarterSkeleton = () => (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5 w-full animate-pulse">
            {[...Array(6)].map((_, i) => (
                <div
                    key={`hq-skeleton-${i}`}
                    className="flex flex-col rounded-2xl border border-gray/15 bg-light-accent dark:border-gray/20 dark:bg-black-light overflow-hidden shadow-theme-xs"
                >
                    <div className="h-40 w-full bg-gray/15 dark:bg-white/5" />
                    <div className="p-5 space-y-3.5 flex-1 flex flex-col justify-between">
                        <div className="space-y-2">
                            <div className="h-5 w-3/4 rounded-lg bg-gray/15 dark:bg-white/5" />
                            <div className="h-3.5 w-full rounded bg-gray/10 dark:bg-white/5" />
                            <div className="h-3.5 w-1/2 rounded bg-gray/10 dark:bg-white/5" />
                        </div>
                        <div className="pt-3 border-t border-gray/10 dark:border-gray/20 flex items-center justify-between">
                            <div className="h-3 w-20 rounded bg-gray/10 dark:bg-white/5" />
                            <div className="flex gap-2">
                                <div className="size-7 rounded-lg bg-gray/15 dark:bg-white/5" />
                                <div className="size-7 rounded-lg bg-gray/15 dark:bg-white/5" />
                            </div>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );

    return (
        <div className="flex-1 min-h-0 flex flex-col space-y-3.5">
            {/* Buscador + Botón Añadir Sede */}
            <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {/* Buscador */}
                <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-gray dark:text-light" />
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => {
                            const value = e.target.value;
                            setSearchTerm(value);
                            if (!value.trim()) {
                                deleteParam('search');
                            } else {
                                updateAddParam('search', value);
                            }
                        }}
                        placeholder="Buscar sede por nombre, ciudad o dirección..."
                        className="w-full pl-10 pr-4 py-2 text-sm rounded-xl system-generic-border-shadow bg-light dark:bg-black-light text-gray-dark dark:text-light-accent placeholder:text-gray/50 placeholder:text-xs focus:outline-none focus:ring-2 focus:ring-brand/30 transition"
                    />
                </div>

                {/* Botón Nueva Sede */}
                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <Link
                        href={ROUTES_LINKS.headquarter_new_route}
                        className="flex items-center gap-1.5 py-1.5 px-2 rounded-lg text-xs bg-brand dark:bg-brand-dark text-gray-light hover:bg-brand-dark dark:hover:bg-brand/30 transition cursor-pointer"
                        aria-label="Agregar nueva sede"
                    >
                        <Building className="size-3" />Añadir sede
                    </Link>
                </div>

            </div>
            <div className="text-center">
                <span className="text-xs font-semibold text-gray/70 dark:text-gray-light/70">
                    Sedes registradas:{" "}
                    <span className="text-gray-dark dark:text-light-accent font-bold">
                        {filteredHq.length}
                    </span>
                </span>
            </div>

            {/* Contenedor con Fallback */}
            <Fallback
                id="headquarters-cards-fallback"
                data={filteredHq}
                isLoading={isLoading}
                isError={isError}
                errorMsg={error?.message}
                customLoader={<HeadquarterSkeleton />}
                className="flex-1 min-h-0 flex flex-col"
                onRetry={() => refetch()}
                noDataPlaceholder={
                    <EmptyDataFilters
                        message="No encontramos sedes"
                        searchTerm={searchTerm}
                        onReset={searchTerm ? () => {
                            setSearchTerm('');
                            deleteParam('search');
                        } : undefined}
                    />
                }
            >
                {/* GRID DE CARDS DE SEDES */}
                <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-1 pb-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
                        {filteredHq.map((hq) => {
                            const isCurrent = currentHeadquarter?.id === hq.id;
                            const isActive = (hq.status ?? "active") === "active";

                            return (
                                <article
                                    key={hq.id}
                                    className={`group relative flex flex-col justify-between rounded-xl border system-bg-theme-light-dark transition-all duration-200 shadow-theme-xs hover:shadow-theme-md ${isCurrent
                                        ? "border-2 border-brand dark:border-brand-light"
                                        : "border-gray/15 hover:border-brand/50 dark:border-gray/20"
                                        }`}
                                >
                                    {/* 1. IMAGEN DE CABECERA */}
                                    <div className="relative h-50 w-full rounded-t-xl overflow-hidden bg-gray/10 shrink-0">
                                        <Image
                                            src={hq.image || ''}
                                            alt={hq.name}
                                            fill
                                            className="object-cover group-hover:scale-105 transition-transform duration-300"
                                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                        />
                                        <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/20 to-transparent" />


                                    </div>


                                    {/* 2. CONTENIDO PRINCIPAL DE LA SEDE */}
                                    <div className="p-5 flex-1 flex flex-col justify-between">
                                        {/* Badges superiores sobre el titulo */}
                                        <div className="mb-2 flex items-center justify-between gap-2 flex-wrap pointer-events-none">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                <Badge
                                                    color={isActive ? "success" : "error"}
                                                    size="md"
                                                    variant="solid"
                                                    dot={true}
                                                    pulse={isActive}
                                                >
                                                    {isActive ? "Activa" : "Inactiva"}
                                                </Badge>
                                                {hq.isMain && (
                                                    <Badge
                                                        color="warning"
                                                        size="md"
                                                        variant="light"
                                                        dot={false}
                                                        startIcon={<Star className="size-3 fill-current" />}
                                                    >
                                                        Principal
                                                    </Badge>
                                                )}
                                            </div>
                                            {isCurrent ? (
                                                <Badge color="info" size="md" variant="solid" className="animate-pulse">
                                                    Sede actual
                                                </Badge>
                                            ) : (
                                                <span />
                                            )}
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-base sm:text-lg text-gray-dark dark:text-light-accent group-hover:text-brand transition-colors line-clamp-1">
                                                {hq.name}
                                            </h3>

                                            {/* Dirección */}
                                            <div className="mt-3 flex items-start gap-2 text-xs text-gray dark:text-gray-light">
                                                <MapPin className="size-4 text-brand/70 dark:text-brand-light/70 shrink-0 mt-0.5" />
                                                <span className="line-clamp-2">
                                                    {hq.street || "Sin calle"} {hq.number ? `No. ${hq.number}` : ""}
                                                    {hq.city ? `, ${hq.city}` : ""}
                                                    {hq.state ? `, ${hq.state}` : ""}
                                                    {hq.zipCode ? ` (C.P. ${hq.zipCode})` : ""}
                                                </span>
                                            </div>

                                            {/* Teléfono, WhatsApp & Correo */}
                                            <div className="mt-2.5 space-y-1.5 text-xs text-gray dark:text-gray-light">
                                                {hq.phone && (
                                                    <div className="flex items-center gap-2">
                                                        <Phone className="size-3.5 text-gray/60 dark:text-gray-light/60 shrink-0" />
                                                        <a
                                                            href={`tel:${hq.phone}`}
                                                            className="hover:text-brand dark:hover:text-brand-light transition-colors"
                                                        >
                                                            {hq.phone}
                                                        </a>
                                                    </div>
                                                )}
                                                {hq.whatsapp && (
                                                    <div className="flex items-center gap-2">
                                                        <MessageCircle className="size-3.5 text-success shrink-0" />
                                                        <a
                                                            href="#whatsapp"
                                                            onClick={(e) => e.preventDefault()}
                                                            className="hover:text-success transition-colors cursor-default"
                                                        >
                                                            {hq.whatsapp}
                                                        </a>
                                                    </div>
                                                )}
                                                {hq.email && (
                                                    <div className="flex items-center gap-2 truncate">
                                                        <Mail className="size-3.5 text-gray/60 dark:text-gray-light/60 shrink-0" />
                                                        <a
                                                            href={`mailto:${hq.email}`}
                                                            className="truncate hover:text-brand dark:hover:text-brand-light transition-colors"
                                                        >
                                                            {hq.email}
                                                        </a>
                                                    </div>
                                                )}
                                            </div>

                                            {/* HORARIOS */}
                                            {(() => {
                                                const todayKey = DAYS_BY_INDEX[new Date().getDay()];
                                                const todaySchedule = hq.schedules?.find((s) => s.dayOfWeek === todayKey);

                                                return (
                                                    <>
                                                        {/* Dropdown flotante de horarios */}
                                                        <div className="relative mt-3">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setOpenScheduleId((prev) => (prev === hq.id ? null : hq.id))
                                                                }
                                                                className="dropdown-toggle w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-gray/15 dark:border-gray/25 bg-gray/5 dark:bg-white/3 hover:border-brand/40 transition-colors text-xs cursor-pointer"
                                                            >
                                                                <span className="flex items-center gap-1.5 font-semibold text-brand dark:text-brand-light">
                                                                    <Clock className="size-3.5" />
                                                                    Horarios de atención
                                                                </span>
                                                                <span className="flex items-center gap-1.5 text-[11px] text-gray dark:text-gray-light">
                                                                    {todaySchedule?.isActive
                                                                        ? `Hoy ${todaySchedule.startTime} - ${todaySchedule.endTime}`
                                                                        : "Hoy cerrado"}
                                                                    <ChevronDown
                                                                        className={`size-3.5 transition-transform duration-200 ${openScheduleId === hq.id ? "rotate-180 text-brand" : ""}`}
                                                                    />
                                                                </span>
                                                            </button>

                                                            <Dropdown
                                                                isOpen={openScheduleId === hq.id}
                                                                onClose={() => setOpenScheduleId(null)}
                                                                className="w-full p-2.5 mt-1.5 border! border-gray/50!"

                                                            >
                                                                <div className="space-y-1">
                                                                    {hq.schedules?.map((schedule) => {
                                                                        const isToday = schedule.dayOfWeek === todayKey;
                                                                        return (
                                                                            <div
                                                                                key={`dropdown-${schedule.dayOfWeek}-${hq.id}`}
                                                                                className={`flex items-center justify-between text-xs rounded-lg px-2 py-1.5 ${isToday
                                                                                    ? "bg-brand/10 dark:bg-brand/20 font-semibold text-brand dark:text-brand-light"
                                                                                    : "text-gray dark:text-gray-light"
                                                                                    }`}
                                                                            >
                                                                                <span className="flex items-center gap-1">
                                                                                    <Dot className="size-4 -ml-1 shrink-0" />
                                                                                    {TRANSLATE_DAYS[schedule.dayOfWeek]}
                                                                                </span>
                                                                                <span>
                                                                                    {
                                                                                        schedule.isActive
                                                                                            ? `${schedule.startTime} - ${schedule.endTime}`
                                                                                            : <span className={`${isActive ? "text-error" : ""}`}>Cerrado</span>
                                                                                    }
                                                                                </span>
                                                                            </div>
                                                                        );
                                                                    })}
                                                                </div>
                                                            </Dropdown>
                                                        </div>
                                                    </>
                                                );
                                            })()}
                                        </div>

                                        {/* 3. FOOTER DE ACCIONES */}
                                        <div className="border-t border-gray/10 dark:border-gray/20 pt-3.5 mt-4 flex items-center justify-between">
                                            <div className="inline-flex items-center gap-1.5 text-[11px] text-gray/70 dark:text-gray-light/60">
                                                <Calendar className="size-3 text-gray/50 shrink-0" />
                                                <span>Alta: {formatDate(hq.createdAt)}</span>
                                            </div>

                                            {/* <div className="flex items-center gap-1">
                                                <Tooltip content="Editar sede">
                                                    <button
                                                        type="button"
                                                        onClick={() => { }}
                                                        className="p-1.5 rounded-lg text-brand hover:bg-brand/10 dark:text-brand-light dark:hover:bg-brand/20 transition cursor-pointer"
                                                        aria-label="Editar sede"
                                                    >
                                                        <Pencil className="size-4" />
                                                    </button>
                                                </Tooltip>

                                                <Tooltip content="Eliminar sede">
                                                    <button
                                                        type="button"
                                                        onClick={() => { }}
                                                        className="p-1.5 rounded-lg text-error hover:bg-error/10 dark:hover:bg-error/20 transition cursor-pointer"
                                                        aria-label="Eliminar sede"
                                                    >
                                                        <Trash2 className="size-4" />
                                                    </button>
                                                </Tooltip>
                                            </div> */}
                                            <ButtonsActions
                                                editHref={`${ROUTES_LINKS.headquarter_edit_route(hq.id)}`}
                                                deleteFunction={() => { }}
                                                editTooltip="Editar sede"
                                                deleteTooltip="Eliminar sede"
                                            />
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                </div>
            </Fallback>
        </div>
    );
};

export default HeadquartersCards;
