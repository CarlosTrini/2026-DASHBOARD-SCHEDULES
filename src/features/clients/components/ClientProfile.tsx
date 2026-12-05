'use client';

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
    AlertTriangle,
    ArrowLeft,
    Building2,
    Calendar,
    CalendarCheck2,
    Clock,
    CreditCard,
    FileText,
    ImageIcon,
    Loader2,
    Mail,
    MessageCircle,
    Pencil,
    Phone,
    Plus,
    Save,
    Sparkles,
    Tag,
    User,
} from "lucide-react";

import {
    ClientsActionService,
    type ClientHistoryEnriched,
    type ScheduleDetailEnriched,
} from "../services";
import {
    AddClientHistoryData,
    AddClientHistoryDefault,
    AddClientHistorySchema,
} from "../schemas/AddUpdateClientSchema";
import type { Client, StatusClient } from "@/types/systemTypes";
import { ROUTES_LINKS } from "@/utils/constants";
import { translateStatusClient } from "@/utils/systemCatalogs";
import { getDateInfo } from "@/utils/dates";
import { useUserStore } from "@/store/useUserStore";
import { useHeadquarterStore } from "@/store/useHeadquarterStore";
import { usePagination } from "@/hooks/usePagination";

import Fallback from "@/components/fallbackQuery/Fallback";
import Skeleton from "@/components/skeleton/Skeleton";
import Badge from "@/components/ui/badge/Badge";
import Button from "@/components/ui/button/Button";
import { Modal } from "@/components/ui/modal";
import Pagination from "@/components/common/Pagination";
import Alert from "@/components/ui/alert/Alert";
import Input from "@/components/form/input/InputField";
import TextArea from "@/components/form/input/TextArea";
import Label from "@/components/form/Label";
import ErrorMsgInput from "@/components/form/ErrorMsgInput";
import DropzoneComponent from "@/components/form/drops/DropZone";
import AddOrEditClientModal from "./AddOrEditClientModal";

interface Props {
    idClient: string;
}

const STATUS_BADGE_COLOR: Record<StatusClient, "success" | "warning" | "error"> = {
    active: "success",
    inactive: "warning",
    blocked: "error",
};

const formatCurrency = (amount: number, currency: string = "MXN") =>
    new Intl.NumberFormat("es-MX", {
        style: "currency",
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    }).format(amount);

const getInitials = (name: string, lastName: string) =>
    `${name?.charAt(0) || ""}${lastName?.charAt(0) || ""}`.toUpperCase();

const fileToDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("No se pudo leer la imagen"));
        reader.readAsDataURL(file);
    });

const formatRecommendedDate = (value: string) => {
    if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
        return getDateInfo(value).dateLong;
    }
    return value;
};

const ClientProfile: React.FC<Props> = ({ idClient }) => {
    const { userInfo } = useUserStore();
    const { currentHeadquarter } = useHeadquarterStore();
    const queryClient = useQueryClient();

    const {
        page: historyPage,
        limit: historyLimit,
        paginationInfo: historyPagination,
        setPage: setHistoryPage,
        setPaginationInfo: setHistoryPagination,
    } = usePagination({ initLimit: 5, initPage: 1 });

    // STATES
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isAddHistoryOpen, setIsAddHistoryOpen] = useState(false);
    const [historyFiles, setHistoryFiles] = useState<File[]>([]);
    const [selectedEntry, setSelectedEntry] = useState<ClientHistoryEnriched | null>(null);
    const [feedback, setFeedback] = useState<{
        variant: "success" | "error";
        message: string;
    } | null>(null);

    // 1. QUERY CLIENTE
    const {
        data: client,
        isLoading: isLoadingClient,
        isError: isErrorClient,
        error: errorClient,
        refetch: refetchClient,
    } = useQuery<Client>({
        queryKey: ["client-detail", idClient],
        queryFn: () => ClientsActionService.getClientById(idClient),
        enabled: Boolean(idClient),
    });

    // 2. QUERY HISTORIAL PAGINADO (LÍNEA DE TIEMPO)
    const {
        data: historyList,
        isLoading: isLoadingHistory,
        isError: isErrorHistory,
        refetch: refetchHistory,
    } = useQuery<ClientHistoryEnriched[]>({
        queryKey: ["client-history", idClient, historyPage, historyLimit],
        queryFn: () =>
            ClientsActionService.getClientHistory(idClient, historyPage, historyLimit).then(
                (res) => {
                    setHistoryPagination({ ...res });
                    return res.docs;
                }
            ),
        enabled: Boolean(idClient),
        placeholderData: (prev) => prev,
    });

    // 3. LAZY QUERY DE LA CITA VINCULADA (Solo si el ítem seleccionado tiene idSchedule)
    const {
        data: linkedSchedule,
        isLoading: isLoadingSchedule,
    } = useQuery<ScheduleDetailEnriched>({
        queryKey: ["client-history-schedule", selectedEntry?.idSchedule],
        queryFn: () => ClientsActionService.getScheduleDetailById(selectedEntry!.idSchedule!),
        enabled: Boolean(selectedEntry?.idSchedule),
    });

    // FORM PARA AGREGAR NOTA MANUAL AL EXPEDIENTE
    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<AddClientHistoryData>({
        resolver: zodResolver(AddClientHistorySchema),
        defaultValues: AddClientHistoryDefault,
    });

    const { mutate: addHistoryEntry, isPending: isSavingHistory } = useMutation({
        mutationKey: ["add-client-history"],
        mutationFn: async (data: AddClientHistoryData) => {
            const uploadedImages =
                historyFiles.length > 0
                    ? await Promise.all(historyFiles.map((file) => fileToDataUrl(file)))
                    : undefined;

            return ClientsActionService.addClientHistory({
                idOrganization: client?.idOrganization || userInfo?.idOrganization || "org_dental_sonrisas_01",
                idHeadquarter: currentHeadquarter?.id || client?.idHeadquarter || "11111111-1111-4111-8111-111111111101",
                idClient,
                idStaff: userInfo?.id || "22222222-2222-4222-8222-222222222201",
                title: data.title,
                description: data.description,
                notes: data.notes || undefined,
                images: uploadedImages,
                nextVisitRecommendation: data.nextVisitRecommendation || undefined,
                performedAt: getDateInfo().iso,
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["client-history", idClient] });
            reset(AddClientHistoryDefault);
            setHistoryFiles([]);
            setIsAddHistoryOpen(false);
            setFeedback({ variant: "success", message: "Registro agregado al expediente" });
        },
        onError: (err: Error) => {
            setFeedback({
                variant: "error",
                message: err.message || "Error al guardar el registro",
            });
        },
    });

    // SKELETON DEL PERFIL
    const ProfileSkeleton = () => (
        <div className="w-full space-y-5 animate-pulse">
            <Skeleton type="container" className="w-full p-6 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Skeleton type="text" className="size-16 rounded-full shrink-0" />
                    <div className="space-y-2">
                        <Skeleton type="text" className="h-5 w-48" />
                        <Skeleton type="text" className="h-3.5 w-36" />
                    </div>
                </div>
                <Skeleton type="text" className="h-9 w-28 rounded-xl" />
            </Skeleton>
            <Skeleton type="container" className="w-full p-6 space-y-4">
                <Skeleton type="text" className="h-5 w-40" />
                <Skeleton type="text" className="h-20 w-full rounded-xl" />
                <Skeleton type="text" className="h-20 w-full rounded-xl" />
            </Skeleton>
        </div>
    );

    return (
        <>
            <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-1 space-y-5 pb-6">
                {/* Navegación superior */}
                <div className="flex items-center justify-between gap-3">
                    <Link
                        href={ROUTES_LINKS.clients_route}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-gray hover:text-brand dark:text-gray-light dark:hover:text-brand-light transition-colors"
                    >
                        <ArrowLeft className="size-4" />
                        Volver a clientes
                    </Link>
                </div>

                {/* CONTENIDO PRINCIPAL DEL CLIENTE */}
                <Fallback
                    id="client-profile-fallback"
                    data={client}
                    isLoading={isLoadingClient}
                    isError={isErrorClient}
                    errorMsg={errorClient?.message}
                    customLoader={<ProfileSkeleton />}
                    onRetry={() => refetchClient()}
                >
                    {client && (
                        <>
                            {/* TARJETA HERO DEL CLIENTE */}
                            <section className="rounded-2xl border system-generic-border-shadow system-bg-theme-light-dark p-5 sm:p-6 space-y-5">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                    <div className="flex items-center gap-4 min-w-0">
                                        <div className="relative size-16 sm:size-18 rounded-full overflow-hidden bg-brand/15 border-2 border-brand/30 shrink-0 flex items-center justify-center text-lg font-bold text-brand dark:text-brand-light">
                                            {getInitials(client.name, client.lastName)}
                                        </div>

                                        <div className="min-w-0 space-y-1.5">
                                            <div className="flex items-center gap-2.5 flex-wrap">
                                                <h2 className="text-lg sm:text-xl font-bold text-gray-dark dark:text-light-accent truncate">
                                                    {client.name} {client.lastName}
                                                </h2>
                                                <Badge
                                                    color={STATUS_BADGE_COLOR[client.status]}
                                                    variant="light"
                                                    size="xs"
                                                    pulse={client.status === "active"}
                                                >
                                                    {translateStatusClient[client.status]}
                                                </Badge>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs system-text-theme-light-gray">
                                                <span className="inline-flex items-center gap-1.5">
                                                    <Mail className="size-3.5 text-brand" />
                                                    {client.email}
                                                </span>
                                                <span className="inline-flex items-center gap-1.5">
                                                    <Phone className="size-3.5 text-brand" />
                                                    {client.phone}
                                                </span>
                                                {client.whatsapp && (
                                                    <span className="inline-flex items-center gap-1 text-success font-medium">
                                                        <MessageCircle className="size-3.5" />
                                                        WhatsApp activo
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setIsEditModalOpen(true)}
                                        >
                                            <Pencil className="size-3.5" />
                                            Editar cliente
                                        </Button>
                                    </div>
                                </div>

                                {/* Resumen rápido: Última visita, Inasistencias, Etiquetas y Notas */}
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-gray/15 dark:border-white/10">
                                    <div className="p-3 rounded-xl bg-gray/5 dark:bg-white/3 border border-gray/10 dark:border-white/10">
                                        <span className="text-[11px] uppercase tracking-wider font-semibold text-gray/70 dark:text-gray-light/60">
                                            Última visita
                                        </span>
                                        <p className="mt-1 text-sm font-semibold text-gray-dark dark:text-light-accent flex items-center gap-1.5">
                                            <Calendar className="size-4 text-brand shrink-0" />
                                            {client.lastVisitAt
                                                ? getDateInfo(client.lastVisitAt).dateLong
                                                : "Sin visitas aún"}
                                        </p>
                                    </div>

                                    <div className="p-3 rounded-xl bg-gray/5 dark:bg-white/3 border border-gray/10 dark:border-white/10">
                                        <span className="text-[11px] uppercase tracking-wider font-semibold text-gray/70 dark:text-gray-light/60">
                                            Inasistencias (No-shows)
                                        </span>
                                        <p className="mt-1 text-sm font-semibold text-gray-dark dark:text-light-accent flex items-center gap-1.5">
                                            <AlertTriangle
                                                className={`size-4 shrink-0 ${
                                                    (client.noShowCount || 0) > 0
                                                        ? "text-warning"
                                                        : "text-success"
                                                }`}
                                            />
                                            {client.noShowCount || 0} registradas
                                        </p>
                                    </div>

                                    <div className="p-3 rounded-xl bg-gray/5 dark:bg-white/3 border border-gray/10 dark:border-white/10">
                                        <span className="text-[11px] uppercase tracking-wider font-semibold text-gray/70 dark:text-gray-light/60">
                                            Etiquetas
                                        </span>
                                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                                            {client.tags && client.tags.length > 0 ? (
                                                client.tags.map((tag) => (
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
                                                ))
                                            ) : (
                                                <span className="text-xs italic text-gray/60">
                                                    Sin etiquetas
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {client.notes && (
                                    <div className="p-3.5 rounded-xl bg-warning/8 dark:bg-warning/10 border border-warning/20 text-xs text-gray-dark dark:text-light-accent flex items-start gap-2.5">
                                        <FileText className="size-4 text-warning shrink-0 mt-0.5" />
                                        <div>
                                            <span className="font-semibold">Notas del cliente: </span>
                                            <span className="system-text-theme-light-gray">
                                                {client.notes}
                                            </span>
                                        </div>
                                    </div>
                                )}
                            </section>

                            {/* LÍNEA DE TIEMPO / EXPEDIENTE */}
                            <section className="rounded-2xl border system-generic-border-shadow system-bg-theme-light-dark p-5 sm:p-6 space-y-5">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray/15 dark:border-white/10">
                                    <div>
                                        <h3 className="text-base font-bold text-gray-dark dark:text-light-accent flex items-center gap-2">
                                            <Clock className="size-4 text-brand" />
                                            Línea de tiempo y expediente
                                        </h3>
                                        <p className="text-xs system-text-theme-light-gray mt-0.5">
                                            Haz clic en cualquier registro para ver el detalle completo, fotos y cita vinculada.
                                        </p>
                                    </div>

                                    <Button
                                        type="button"
                                        size="sm"
                                        onClick={() => setIsAddHistoryOpen(true)}
                                    >
                                        <Plus className="size-4" />
                                        Agregar registro
                                    </Button>
                                </div>

                                <Fallback
                                    id="client-history-fallback"
                                    data={historyList}
                                    isLoading={isLoadingHistory}
                                    isError={isErrorHistory}
                                    onRetry={() => refetchHistory()}
                                    noDataPlaceholder={
                                        <div className="py-10 text-center space-y-2">
                                            <FileText className="size-8 text-gray/40 mx-auto" />
                                            <p className="text-sm font-medium text-gray-dark dark:text-light-accent">
                                                Este cliente aún no tiene registros en su expediente
                                            </p>
                                            <p className="text-xs system-text-theme-light-gray">
                                                Cuando complete una cita o agregues una nota, aparecerá aquí cronológicamente.
                                            </p>
                                        </div>
                                    }
                                >
                                    <div className="relative pl-6 space-y-4 before:absolute before:left-2.25 before:top-2 before:bottom-2 before:w-0.5 before:bg-gray/20 dark:before:bg-white/15">
                                        {historyList?.map((item) => (
                                            <article
                                                key={item.id}
                                                onClick={() => setSelectedEntry(item)}
                                                className="relative group cursor-pointer rounded-xl border border-gray/15 dark:border-white/10 bg-light dark:bg-black-light/60 p-4 hover:border-brand dark:hover:border-brand-light transition-all shadow-theme-xs"
                                            >
                                                {/* Nodo de la línea de tiempo */}
                                                <span className="absolute -left-5.75 top-5 size-3 rounded-full bg-brand ring-4 ring-light-accent dark:ring-black" />

                                                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                                                    <div className="space-y-1">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <h4 className="text-sm font-bold text-gray-dark dark:text-light-accent group-hover:text-brand dark:group-hover:text-brand-light transition-colors">
                                                                {item.title}
                                                            </h4>
                                                            {item.idSchedule ? (
                                                                <Badge
                                                                    color="info"
                                                                    variant="light"
                                                                    size="xs"
                                                                    dot={false}
                                                                    startIcon={<CalendarCheck2 className="size-2.5" />}
                                                                >
                                                                    Cita vinculada
                                                                </Badge>
                                                            ) : (
                                                                <Badge color="light" variant="light" size="xs" dot={false}>
                                                                    Nota / Seguimiento
                                                                </Badge>
                                                            )}
                                                        </div>

                                                        <p className="text-xs system-text-theme-light-gray line-clamp-2">
                                                            {item.description}
                                                        </p>
                                                    </div>

                                                    <span className="text-xs font-medium text-gray/70 dark:text-gray-light/60 whitespace-nowrap shrink-0">
                                                        {getDateInfo(item.performedAt).dateLong}
                                                    </span>
                                                </div>

                                                {/* Metadata inferior + miniaturas */}
                                                <div className="mt-3 pt-2.5 border-t border-gray/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] system-text-theme-light-gray">
                                                    <div className="flex flex-wrap items-center gap-3">
                                                        <span className="inline-flex items-center gap-1">
                                                            <User className="size-3.5 text-brand" />
                                                            {item.staffName}
                                                        </span>
                                                        <span className="inline-flex items-center gap-1">
                                                            <Building2 className="size-3.5 text-gray/60" />
                                                            {item.headquarterName}
                                                        </span>
                                                    </div>

                                                    {item.images && item.images.length > 0 && (
                                                        <span className="inline-flex items-center gap-1 text-brand dark:text-brand-light font-medium">
                                                            <ImageIcon className="size-3.5" />
                                                            {item.images.length} foto{item.images.length === 1 ? "" : "s"}
                                                        </span>
                                                    )}
                                                </div>
                                            </article>
                                        ))}
                                    </div>

                                    <div className="pt-2">
                                        <Pagination
                                            paginationInfo={historyPagination}
                                            onPageChange={setHistoryPage}
                                            currentPage={historyPage}
                                        />
                                    </div>
                                </Fallback>
                            </section>
                        </>
                    )}
                </Fallback>
            </div>

            {/* MODAL 1: EDITAR CLIENTE */}
            <AddOrEditClientModal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                clientToEdit={client || null}
                onSuccessFeedback={(message) => setFeedback({ variant: "success", message })}
                onErrorFeedback={(message) => setFeedback({ variant: "error", message })}
            />

            {/* MODAL 2: DETALLE DE REGISTRO DEL EXPEDIENTE + CITA VINCULADA */}
            <Modal
                isOpen={Boolean(selectedEntry)}
                onClose={() => setSelectedEntry(null)}
                className="max-w-2xl max-h-[90vh] overflow-y-auto custom-scrollbar"
                title={
                    selectedEntry && (
                        <div>
                            <h3 className="text-base font-bold text-gray-dark dark:text-light-accent">
                                {selectedEntry.title}
                            </h3>
                            <p className="text-xs font-normal system-text-theme-light-gray">
                                {getDateInfo(selectedEntry.performedAt).dateLong} • {selectedEntry.headquarterName}
                            </p>
                        </div>
                    )
                }
            >
                {selectedEntry && (
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center gap-3 text-xs system-text-theme-light-gray">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gray/8 dark:bg-white/5">
                                <User className="size-3.5 text-brand" />
                                Atendió: <strong className="text-gray-dark dark:text-light-accent">{selectedEntry.staffName}</strong>
                            </span>
                            {selectedEntry.serviceName && (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gray/8 dark:bg-white/5">
                                    <Sparkles className="size-3.5 text-brand" />
                                    {selectedEntry.serviceName}
                                </span>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <h4 className="text-xs font-semibold uppercase tracking-wider text-gray/70 dark:text-gray-light/60">
                                Qué se realizó
                            </h4>
                            <p className="text-sm text-gray-dark dark:text-light-accent leading-relaxed">
                                {selectedEntry.description}
                            </p>
                        </div>

                        {selectedEntry.notes && (
                            <div className="p-3 rounded-xl bg-gray/5 dark:bg-white/5 border border-gray/10 dark:border-white/10 text-xs">
                                <span className="font-semibold text-gray-dark dark:text-light-accent">
                                    Notas internas:{" "}
                                </span>
                                <span className="system-text-theme-light-gray">
                                    {selectedEntry.notes}
                                </span>
                            </div>
                        )}

                        {selectedEntry.nextVisitRecommendation && (
                            <div className="p-3 rounded-xl bg-brand/8 dark:bg-brand/15 border border-brand/20 text-xs text-gray-dark dark:text-light-accent flex items-center gap-2">
                                <Calendar className="size-4 text-brand dark:text-brand-light shrink-0" />
                                <div>
                                    <span className="font-semibold text-brand dark:text-brand-light">
                                        Próxima visita recomendada:{" "}
                                    </span>
                                    {formatRecommendedDate(selectedEntry.nextVisitRecommendation)}
                                </div>
                            </div>
                        )}

                        {/* GALERÍA DE EVIDENCIA */}
                        {selectedEntry.images && selectedEntry.images.length > 0 && (
                            <div className="space-y-2">
                                <h4 className="text-xs font-semibold uppercase tracking-wider text-gray/70 dark:text-gray-light/60">
                                    Evidencia fotográfica ({selectedEntry.images.length})
                                </h4>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                                    {selectedEntry.images.map((img, idx) => (
                                        <a
                                            key={`${selectedEntry.id}-img-${idx}`}
                                            href={img}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="relative h-28 rounded-xl overflow-hidden border border-gray/15 dark:border-white/10 group"
                                        >
                                            <Image
                                                src={img}
                                                alt={`Evidencia ${idx + 1}`}
                                                fill
                                                unoptimized
                                                sizes="200px"
                                                className="object-cover group-hover:scale-105 transition-transform"
                                            />
                                        </a>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* DETALLE LAZY-LOAD DE LA CITA VINCULADA */}
                        {selectedEntry.idSchedule && (
                            <div className="pt-3 border-t border-gray/15 dark:border-white/10 space-y-2.5">
                                <h4 className="text-xs font-semibold uppercase tracking-wider text-info flex items-center gap-1.5">
                                    <CalendarCheck2 className="size-3.5" />
                                    Datos de la cita vinculada
                                </h4>

                                {isLoadingSchedule ? (
                                    <div className="flex items-center gap-2 text-xs system-text-theme-light-gray py-3">
                                        <Loader2 className="size-4 animate-spin text-brand" />
                                        Cargando información de la cita...
                                    </div>
                                ) : linkedSchedule ? (
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-info/5 dark:bg-info/10 border border-info/20 text-xs">
                                        <div>
                                            <span className="text-[11px] system-text-theme-light-gray block">
                                                Servicio
                                            </span>
                                            <span className="font-semibold text-gray-dark dark:text-light-accent">
                                                {linkedSchedule.serviceName}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-[11px] system-text-theme-light-gray block">
                                                Duración
                                            </span>
                                            <span className="font-semibold text-gray-dark dark:text-light-accent">
                                                {linkedSchedule.durationMinutes} min
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-[11px] system-text-theme-light-gray block">
                                                Importe final
                                            </span>
                                            <span className="font-semibold text-gray-dark dark:text-light-accent inline-flex items-center gap-1">
                                                <CreditCard className="size-3 text-info" />
                                                {formatCurrency(
                                                    linkedSchedule.finalPrice,
                                                    linkedSchedule.currency
                                                )}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-[11px] system-text-theme-light-gray block">
                                                Estatus cita
                                            </span>
                                            <Badge color="info" variant="light" size="xs" dot={false}>
                                                {linkedSchedule.status}
                                            </Badge>
                                        </div>
                                        <div>
                                            <span className="text-[11px] system-text-theme-light-gray block">
                                                Pago
                                            </span>
                                            <Badge
                                                color={
                                                    linkedSchedule.paymentStatus === "paid"
                                                        ? "success"
                                                        : "warning"
                                                }
                                                variant="light"
                                                size="xs"
                                                dot={false}
                                            >
                                                {linkedSchedule.paymentStatus || "pending"}
                                            </Badge>
                                        </div>
                                        <div>
                                            <span className="text-[11px] system-text-theme-light-gray block">
                                                Canal
                                            </span>
                                            <span className="font-medium capitalize text-gray-dark dark:text-light-accent">
                                                {linkedSchedule.source || "admin"}
                                            </span>
                                        </div>
                                    </div>
                                ) : (
                                    <p className="text-xs italic system-text-theme-light-gray">
                                        No se pudo recuperar el detalle de la cita.
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </Modal>

            {/* MODAL 3: AGREGAR REGISTRO MANUAL AL EXPEDIENTE */}
            <Modal
                isOpen={isAddHistoryOpen}
                onClose={() => {
                    setIsAddHistoryOpen(false);
                    setHistoryFiles([]);
                }}
                className="max-w-xl max-h-[90vh] overflow-y-auto custom-scrollbar"
                title="Nuevo registro en expediente"
            >
                <form
                    onSubmit={handleSubmit((data) => addHistoryEntry(data))}
                    className="space-y-4"
                >
                    <div>
                        <Label htmlFor="history-title">Título o resumen *</Label>
                        <Input
                            id="history-title"
                            type="text"
                            placeholder="Ej. Seguimiento, Revisión, Atención general..."
                            {...register("title")}
                            error={Boolean(errors.title)}
                        />
                        {errors.title && <ErrorMsgInput message={errors.title.message || ""} />}
                    </div>

                    <div>
                        <Label htmlFor="history-description">Descripción de lo realizado *</Label>
                        <TextArea
                            id="history-description"
                            rows={3}
                            placeholder="Detalla qué se realizó o las observaciones principales del registro..."
                            {...register("description")}
                            error={Boolean(errors.description)}
                        />
                        {errors.description && <ErrorMsgInput message={errors.description.message || ""} />}
                    </div>

                    <div>
                        <Label htmlFor="history-notes">Notas internas (opcional)</Label>
                        <Input
                            id="history-notes"
                            type="text"
                            placeholder="Comentarios internos adicionales..."
                            {...register("notes")}
                        />
                    </div>

                    <div>
                        <Label htmlFor="history-next">Próxima visita recomendada (opcional)</Label>
                        <Input
                            id="history-next"
                            type="date"
                            {...register("nextVisitRecommendation")}
                        />
                    </div>

                    <div>
                        <Label>Fotografías o evidencia del expediente (opcional, máx. 5)</Label>
                        <DropzoneComponent
                            maxFiles={5}
                            onChange={(files) => setHistoryFiles(files)}
                        />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray/15 dark:border-white/10">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                setIsAddHistoryOpen(false);
                                setHistoryFiles([]);
                            }}
                        >
                            Cancelar
                        </Button>
                        <Button type="submit" size="sm" disabled={isSavingHistory}>
                            {isSavingHistory ? (
                                <>
                                    <Loader2 className="size-4 animate-spin" />
                                    Guardando...
                                </>
                            ) : (
                                <>
                                    <Save className="size-4" />
                                    Guardar registro
                                </>
                            )}
                        </Button>
                    </div>
                </form>
            </Modal>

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

export default ClientProfile;
