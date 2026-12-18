'use client';

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQueries } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
    ArrowLeft,
    Building2,
    Clock,
    DollarSign,
    FileText,
    ImageIcon,
    Loader2,
    Percent,
    Save,
    Sparkles,
    Tag,
    Users,
    CheckCircle2,
} from "lucide-react";

import { ServicesActionService } from "../services";
import { HeadquartersActionService } from "../../headquarters/services";
import { StaffActionService } from "../../staff/services";
import {
    AddUpdateServicesData,
    AddUpdateServicesDefault,
    AddUpdateServicesSchema,
} from "../schemas/AddUpdateServicesSchema";
import { useUserStore } from "@/store/useUserStore";
import { useHeadquarterStore } from "@/store/useHeadquarterStore";
import { useOrganizationStore } from "@/store/useOrganizationStore";
import { ROUTES_LINKS } from "@/utils/constants";
import { mockDelay } from "@/utils/fakeData";

import Fallback from "@/components/fallbackQuery/Fallback";
import Skeleton from "@/components/skeleton/Skeleton";
import Input from "@/components/form/input/InputField";
import TextArea from "@/components/form/input/TextArea";
import Label from "@/components/form/Label";
import Select from "@/components/form/select/Select";
import MultiSelect from "@/components/form/select/MultiSelect";
import Switch from "@/components/form/switch/Switch";
import DropzoneComponent from "@/components/form/drops/DropZone";
import ErrorMsgInput from "@/components/form/ErrorMsgInput";
import Button from "@/components/ui/button/Button";
import Badge from "@/components/ui/badge/Badge";
import Alert from "@/components/ui/alert/Alert";

interface Props {
    idServices: string | undefined; // id del servicio... se manda desde app/admin/services/[id]/page.tsx
    isNewServices?: boolean;
}

const DEFAULT_SERVICE_BANNER = "/images/default-services.webp";

const EditServicesSkeleton = () => (
    <div className="w-full space-y-6 pb-10 animate-pulse">
        <div className="h-32 sm:h-36 w-full rounded-2xl system-generic-border system-bg-theme-light-dark p-5 sm:p-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
                <Skeleton type="text" className="size-14 rounded-2xl shrink-0" />
                <div className="space-y-2">
                    <Skeleton type="text" className="h-5 w-48" />
                    <Skeleton type="text" className="h-3.5 w-32" />
                </div>
            </div>
            <Skeleton type="text" className="h-9 w-28 rounded-xl" />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {[...Array(4)].map((_, i) => (
                <div
                    key={`services-edit-skel-${i}`}
                    className="p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark space-y-4"
                >
                    <Skeleton type="text" className="h-5 w-40" />
                    <Skeleton type="text" className="h-11 w-full rounded-lg" />
                    <Skeleton type="text" className="h-11 w-full rounded-lg" />
                </div>
            ))}
        </div>
    </div>
);

const AddOrEditServices = ({ idServices, isNewServices = false }: Props) => {
    const isCreationMode = !idServices && isNewServices;

    // HOOKS
    const navigate = useRouter();

    // STORES
    const { userInfo } = useUserStore();
    const { currentHeadquarter } = useHeadquarterStore();
    const { currentOrganization } = useOrganizationStore();
    const orgCurrency = currentOrganization?.defaultCurrency || "MXN";

    // STATES
    const [files, setFiles] = useState<File[]>([]);

    // QUERIES
    const {
        serviceInfo,
        hqList,
        staffList,
        categoriesList,
        isLoading,
        isError,
        error,
        refetch,
    } = useQueries({
        queries: [
            {
                queryKey: ["services-update-view", idServices],
                queryFn: () => ServicesActionService.getServiceById(idServices || ""),
                enabled: !!idServices,
            },
            {
                queryKey: ["services-catalog-hq"],
                queryFn: () =>
                    HeadquartersActionService.getAllHqByIdOrg(userInfo?.idOrganization || "").then(
                        (res) => res.map((hq) => ({ value: hq.id, label: hq.name }))
                    ),
                enabled: !!userInfo?.idOrganization,
            },
            {
                queryKey: ["services-catalog-staff", currentHeadquarter?.id],
                queryFn: () =>
                    StaffActionService.getAllStaff(1, 100, currentHeadquarter?.id || "").then(
                        (res) =>
                            res.docs.map((s) => ({
                                value: s.id,
                                label: `${s.name} ${s.lastName}`,
                            }))
                    ),
                enabled: !!currentHeadquarter?.id,
            },
            {
                queryKey: ["services-catalog-categories", userInfo?.idOrganization],
                queryFn: () =>
                    ServicesActionService.getServiceCategories(userInfo?.idOrganization).then(
                        (res) => res.map((cat) => ({ value: cat.id, label: cat.name }))
                    ),
                enabled: !!userInfo?.idOrganization,
            },
        ],
        combine: (results) => ({
            serviceInfo: results[0].data,
            hqList: results[1].data,
            staffList: results[2].data,
            categoriesList: results[3].data || [],
            isLoading: results.some((r) => r.isLoading),
            isError: results.some((r) => r.isError),
            error: results[0].error || results[1].error || results[2].error || results[3].error,
            refetch: () => {
                if (idServices) results[0].refetch();
                results[1].refetch();
                results[2].refetch();
                results[3].refetch();
            },
        }),
    });

    // MUTATIONS
    const {
        mutate: handleUpdateServices,
        isPending: isPendingUpdate,
        isSuccess: isSuccessUpdate,
        isError: isErrorUpdate,
        error: errorUpdate,
    } = useMutation({
        mutationKey: ["services-update-view", idServices],
        mutationFn: (data: AddUpdateServicesData) =>
            ServicesActionService.updateService(data),
        onSuccess: () => {
            refetch();
        },
        onError: (err: any) => {
            console.error("ERROR AL ACTUALIZAR EL SERVICIO ==>", err);
        },
    });

    const {
        mutate: handleAddServices,
        isPending: isPendingAdd,
        isSuccess: isSuccessAdd,
        isError: isErrorAdd,
        error: errorAdd,
    } = useMutation({
        mutationKey: ["services-add-view"],
        mutationFn: (data: AddUpdateServicesData) =>
            ServicesActionService.createService(data),
        onSuccess: async () => {
            await mockDelay(1200);
            navigate.push(ROUTES_LINKS.services_route);
        },
        onError: (err: any) => {
            console.error("ERROR AL CREAR EL SERVICIO ==>", err);
        },
    });

    // HOOK-FORM + ZOD
    const {
        handleSubmit,
        register,
        formState: { errors },
        getValues,
        setValue,
        watch,
    } = useForm<AddUpdateServicesData>({
        resolver: zodResolver(AddUpdateServicesSchema),
        defaultValues: {
            ...AddUpdateServicesDefault,
            currency: orgCurrency,
            idHeadquarters: currentHeadquarter?.id ? [currentHeadquarter.id] : [],
        },
        values: serviceInfo,
    });

    const watchedPrice = watch("price") || 0;
    const watchedDiscount = watch("discountPercent") || 0;
    const watchedCurrency = orgCurrency;
    const watchedAvailable = watch("available");
    const watchedName = watch("name");
    const watchedCategory = watch("category");

    const hasDiscount = watchedDiscount > 0;
    const finalPrice = hasDiscount
        ? watchedPrice * (1 - watchedDiscount / 100)
        : watchedPrice;

    // EFFECTS
    useEffect(() => {
        setValue("currency", orgCurrency);
    }, [orgCurrency, setValue]);

    // FUNCTIONS
    const onSubmit = (data: AddUpdateServicesData) => {
        // PASO 1: Si el usuario seleccionó una nueva imagen, aquí se subiría al storage (S3/R2/Cloudinary)
        if (files.length > 0) {
            // const imageUrl = await handleUploadImage(files[0]);
            // data.image = imageUrl;
        }

        const payload: AddUpdateServicesData = {
            ...data,
            id: isCreationMode ? undefined : data.id,
            idOrganization: userInfo?.idOrganization,
            currency: orgCurrency,
        };

        // PASO 2: Crear o actualizar servicio
        !isCreationMode ? handleUpdateServices(payload) : handleAddServices(payload);
    };

    const isSubmitting = isPendingUpdate || isPendingAdd;

    return (
        <>
            {/* Navegación superior */}
            <div className="flex items-center justify-between gap-3 mb-3">
                <Link
                    href={ROUTES_LINKS.services_route}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-gray hover:text-brand dark:text-gray-light dark:hover:text-brand-light transition-colors"
                >
                    <ArrowLeft className="size-4" />
                    Volver a los servicios
                </Link>
            </div>

            <Fallback
                id="services-edit-view-fallback"
                isLoading={isLoading}
                isError={isError}
                data={isCreationMode ? hqList : serviceInfo}
                errorMsg={error?.message}
                customLoader={<EditServicesSkeleton />}
                onRetry={() => refetch()}
            >
                <form
                    onSubmit={handleSubmit(onSubmit)}
                    className="space-y-6 pb-12"
                >
                    {/* Header Card / Banner */}
                    <div className="relative p-5 sm:p-6 rounded-2xl overflow-hidden system-generic-border system-bg-theme-light-dark shadow-theme-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <Image
                            src={DEFAULT_SERVICE_BANNER}
                            alt="Imagen banner servicios"
                            fill
                            priority
                            sizes="(max-width: 768px) 100vw, 1200px"
                            className="object-cover z-0"
                        />
                        {/* Gradiente oscuro para legibilidad en ambos temas */}
                        <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/40 to-black/15" />

                        <div className="z-10 w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-4 min-w-0">
                                <div className="relative size-14 rounded-2xl overflow-hidden bg-warning/25 border border-white/20 text-light flex items-center justify-center shrink-0">
                                    {serviceInfo?.image ? (
                                        <Image
                                            src={serviceInfo.image}
                                            alt={serviceInfo.name}
                                            fill
                                            sizes="56px"
                                            className="object-cover"
                                        />
                                    ) : (
                                        <Sparkles className="size-6 text-warning-light" />
                                    )}
                                </div>

                                <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h2 className="text-lg sm:text-xl font-bold text-white truncate">
                                            {watchedName || (isCreationMode ? "Nuevo Servicio" : "Servicio")}
                                        </h2>
                                        <Badge
                                            size="sm"
                                            color={watchedAvailable ? "success" : "error"}
                                            variant="solid"
                                        >
                                            {watchedAvailable ? "Disponible" : "No disponible"}
                                        </Badge>
                                    </div>
                                    <p className="flex items-center gap-1.5 text-xs sm:text-sm text-warning-light mt-0.5">
                                        <Tag className="size-3.5 shrink-0" />
                                        <span>{watchedCategory || "Sin categoría asignada"}</span>
                                    </p>
                                    {!isCreationMode && serviceInfo?.id && (
                                        <p className="text-[10px] text-white/70 mt-0.5 italic">
                                            ID: {serviceInfo.id}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Grid de Secciones */}
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                        {/* 1. INFORMACIÓN DEL SERVICIO */}
                        <section className="p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark shadow-theme-xs space-y-5">
                            <div className="flex items-center gap-2.5 pb-3 border-b border-gray/10 dark:border-gray/20">
                                <div className="p-2 rounded-xl bg-warning/85 text-light shrink-0">
                                    <Sparkles className="size-5" />
                                </div>
                                <div>
                                    <h3 className="text-base font-semibold text-gray-dark dark:text-light-accent">
                                        Información del Servicio
                                    </h3>
                                    <p className="text-xs system-text-theme-light-gray">
                                        Nombre comercial, categoría y descripción general
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <Label htmlFor="service-name">
                                        <span className="flex items-center gap-1.5">
                                            <Sparkles className="size-3.5 text-gray" />
                                            Nombre del Servicio
                                        </span>
                                    </Label>
                                    <Input
                                        id="service-name"
                                        placeholder="Ej. Atención general"
                                        {...register("name")}
                                        error={!!errors.name}
                                        defaultValue={getValues("name")}
                                    />
                                    {errors?.name?.message && (
                                        <ErrorMsgInput message={errors.name.message} />
                                    )}
                                </div>

                                <div>
                                    <Label htmlFor="service-category">
                                        <span className="flex items-center gap-1.5">
                                            <Tag className="size-3.5 text-gray" />
                                            Categoría
                                        </span>
                                    </Label>
                                    <Select
                                        id="service-category"
                                        options={categoriesList}
                                        placeholder="Seleccionar categoría"
                                        {...register("categoryId", {
                                            onChange: (e) => {
                                                const found = categoriesList.find((c) => c.value === e.target.value);
                                                setValue("category", found?.label || "");
                                            },
                                        })}
                                        defaultValue={getValues("categoryId") || ""}
                                    />
                                </div>
                            </div>

                            <div>
                                <Label htmlFor="service-description">
                                    <span className="flex items-center gap-1.5">
                                        <FileText className="size-3.5 text-gray" />
                                        Descripción
                                    </span>
                                </Label>
                                <TextArea
                                    id="service-description"
                                    rows={3}
                                    placeholder="Describe brevemente qué incluye este servicio..."
                                    {...register("description")}
                                    error={!!errors.description}
                                    defaultValue={getValues("description") || ""}
                                />
                            </div>

                            {/* Switch Disponibilidad */}
                            <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl border border-gray/15 dark:border-gray/25 bg-gray/5 dark:bg-white/3">
                                <div className="space-y-0.5">
                                    <p className="flex items-center gap-1.5 text-sm font-semibold text-gray-dark dark:text-light-accent">
                                        <CheckCircle2 className="size-3.5 text-success" />
                                        Servicio Disponible
                                    </p>
                                    <p className="text-xs system-text-theme-light-gray">
                                        Habilita o pausa este servicio para nuevas citas
                                    </p>
                                </div>
                                <Switch
                                    id="service-available"
                                    size="md"
                                    {...register("available")}
                                    defaultChecked={getValues("available")}
                                />
                            </div>
                        </section>

                        {/* 2. PRECIO, DESCUENTO Y DURACIÓN */}
                        <section className="p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark shadow-theme-xs space-y-5">
                            <div className="flex items-center gap-2.5 pb-3 border-b border-gray/10 dark:border-gray/20">
                                <div className="p-2 rounded-xl bg-success/80 text-light shrink-0">
                                    <DollarSign className="size-5" />
                                </div>
                                <div>
                                    <h3 className="text-base font-semibold text-gray-dark dark:text-light-accent">
                                        Precio y Duración
                                    </h3>
                                    <p className="text-xs system-text-theme-light-gray">
                                        Tarifa base, descuentos aplicables y tiempo estimado
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <Label htmlFor="service-price">
                                        <span className="flex items-center gap-1.5">
                                            <DollarSign className="size-3.5 text-gray" />
                                            Precio Base
                                        </span>
                                    </Label>
                                    <Input
                                        id="service-price"
                                        type="number"
                                        min={0}
                                        step={10}
                                        placeholder="Ej. 500"
                                        {...register("price", { valueAsNumber: true })}
                                        error={!!errors.price}
                                        defaultValue={getValues("price")}
                                    />
                                    {errors?.price?.message && (
                                        <ErrorMsgInput message={errors.price.message} />
                                    )}
                                </div>

                                <div>
                                    <Label htmlFor="service-currency">
                                        <span className="flex items-center gap-1.5">
                                            <Tag className="size-3.5 text-gray" />
                                            Moneda (heredada de la organización)
                                        </span>
                                    </Label>
                                    <Input
                                        id="service-currency"
                                        value={orgCurrency}
                                        disabled={true}
                                        readOnly
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <Label htmlFor="service-discount">
                                        <span className="flex items-center gap-1.5">
                                            <Percent className="size-3.5 text-gray" />
                                            Descuento (%)
                                        </span>
                                    </Label>
                                    <Input
                                        id="service-discount"
                                        type="number"
                                        min={0}
                                        max={100}
                                        placeholder="0 - 100"
                                        {...register("discountPercent", {
                                            setValueAs: (v) =>
                                                v === "" || v === null || Number.isNaN(Number(v))
                                                    ? 0
                                                    : Number(v),
                                        })}
                                        error={!!errors.discountPercent}
                                        defaultValue={getValues("discountPercent") ?? 0}
                                    />
                                    {errors?.discountPercent?.message && (
                                        <ErrorMsgInput message={errors.discountPercent.message} />
                                    )}
                                </div>

                                <div>
                                    <Label htmlFor="service-duration">
                                        <span className="flex items-center gap-1.5">
                                            <Clock className="size-3.5 text-gray" />
                                            Duración (minutos)
                                        </span>
                                    </Label>
                                    <Input
                                        id="service-duration"
                                        type="number"
                                        min={5}
                                        step={5}
                                        placeholder="Ej. 30"
                                        {...register("durationMinutes", { valueAsNumber: true })}
                                        error={!!errors.durationMinutes}
                                        defaultValue={getValues("durationMinutes")}
                                    />
                                    {errors?.durationMinutes?.message && (
                                        <ErrorMsgInput message={errors.durationMinutes.message} />
                                    )}
                                </div>
                            </div>

                            {/* Resumen en vivo de precio final */}
                            <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-brand/20 bg-brand/5 dark:bg-brand/10">
                                <div>
                                    <p className="text-xs font-medium system-text-theme-light-gray">
                                        Precio final al cliente
                                    </p>
                                    <p className="text-lg font-bold text-brand dark:text-brand-light">
                                        {new Intl.NumberFormat("es-MX", {
                                            style: "currency",
                                            currency: watchedCurrency,
                                        }).format(Number.isFinite(finalPrice) ? finalPrice : 0)}
                                    </p>
                                </div>
                                {hasDiscount && (
                                    <Badge color="warning" variant="light" size="md" dot={false}>
                                        Ahorro {watchedDiscount}%
                                    </Badge>
                                )}
                            </div>
                        </section>

                        {/* 3. ASIGNACIÓN DE SEDES Y PERSONAL */}
                        <section className="p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark shadow-theme-xs space-y-5">
                            <div className="flex items-center gap-2.5 pb-3 border-b border-gray/10 dark:border-gray/20">
                                <div className="p-2 rounded-xl bg-blue-light/80 text-light shrink-0">
                                    <Building2 className="size-5" />
                                </div>
                                <div>
                                    <h3 className="text-base font-semibold text-gray-dark dark:text-light-accent">
                                        Sedes y Personal
                                    </h3>
                                    <p className="text-xs system-text-theme-light-gray">
                                        Define en qué sedes se ofrece y quién puede realizarlo
                                    </p>
                                </div>
                            </div>

                            <div>
                                <Label htmlFor="service-headquarters">
                                    <span className="flex items-center gap-1.5">
                                        <Building2 className="size-3.5 text-gray" />
                                        Sedes donde se ofrece
                                    </span>
                                </Label>
                                <MultiSelect
                                    id="service-headquarters"
                                    options={hqList || []}
                                    placeholder="Selecciona una o más sedes"
                                    {...register("idHeadquarters")}
                                    defaultSelected={getValues("idHeadquarters") || []}
                                    error={!!errors.idHeadquarters}
                                />
                                {errors?.idHeadquarters?.message && (
                                    <ErrorMsgInput message={errors.idHeadquarters.message} />
                                )}
                            </div>

                            <div>
                                <Label htmlFor="service-staff">
                                    <span className="flex items-center gap-1.5">
                                        <Users className="size-3.5 text-gray" />
                                        Personal asignado (opcional)
                                    </span>
                                </Label>
                                <MultiSelect
                                    id="service-staff"
                                    options={staffList || []}
                                    placeholder="Cualquier colaborador disponible"
                                    {...register("idStaff")}
                                    defaultSelected={getValues("idStaff") || []}
                                    error={!!errors.idStaff}
                                />
                                <p className="mt-1 text-xs system-text-theme-light-gray">
                                    Si lo dejas vacío, cualquier especialista activo de la sede podrá atenderlo.
                                </p>
                            </div>
                        </section>

                        {/* 4. IMAGEN DEL SERVICIO */}
                        <section className="p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark shadow-theme-xs space-y-5">
                            <div className="flex items-center gap-2.5 pb-3 border-b border-gray/10 dark:border-gray/20">
                                <div className="p-2 rounded-xl bg-brand/80 text-light shrink-0">
                                    <ImageIcon className="size-5" />
                                </div>
                                <div>
                                    <h3 className="text-base font-semibold text-gray-dark dark:text-light-accent">
                                        Imagen del Servicio
                                    </h3>
                                    <p className="text-xs system-text-theme-light-gray">
                                        Fotografía representativa para el catálogo y reservas
                                    </p>
                                </div>
                            </div>

                            <DropzoneComponent
                                maxFiles={1}
                                onChange={(uploadedFiles) => {
                                    setFiles(uploadedFiles as File[]);
                                }}
                            />
                        </section>
                    </div>

                    {/* Footer con botones de acción */}
                    <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray/10 dark:border-gray/20">
                        <Link href={ROUTES_LINKS.services_route}>
                            <Button
                                disabled={isSubmitting}
                                type="button"
                                variant="outline"
                                typeButton="secondary"
                                size="md"
                            >
                                Cancelar
                            </Button>
                        </Link>
                        <Button
                            disabled={isSubmitting}
                            type="submit"
                            variant="solid"
                            typeButton="primary"
                            size="md"
                            startIcon={
                                isSubmitting ? (
                                    <Loader2 className="size-4 animate-spin" />
                                ) : (
                                    <Save className="size-4" />
                                )
                            }
                        >
                            {isCreationMode ? "Registrar Servicio" : "Guardar Cambios"}
                        </Button>
                    </div>

                    {errors?.idOrganization?.message && (
                        <ErrorMsgInput message={errors.idOrganization.message} />
                    )}
                </form>
            </Fallback>

            {/* ALERTS DE ERROR O ÉXITO */}
            {(isErrorUpdate || isErrorAdd) && (
                <Alert
                    title="¡Ups!"
                    message={
                        errorUpdate?.message ||
                        errorAdd?.message ||
                        "Error al guardar el servicio"
                    }
                    variant="error"
                    timer={2500}
                    position="bottom-right"
                />
            )}
            {(isSuccessUpdate || isSuccessAdd) && (
                <Alert
                    title="¡Listo!"
                    message={`Se ha ${isSuccessUpdate ? "actualizado" : "creado"} correctamente`}
                    variant="success"
                    timer={2500}
                    position="bottom-right"
                />
            )}
        </>
    );
};

export default AddOrEditServices;
