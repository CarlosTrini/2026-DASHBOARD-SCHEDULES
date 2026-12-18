'use client';

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Select from "@/components/form/select/Select";
import Switch from "@/components/form/switch/Switch";
import DropzoneComponent from "@/components/form/drops/DropZone";
import ScheduleEditor from "@/components/shared/ScheduleEditor";
import Button from "@/components/ui/button/Button";
import Badge from "@/components/ui/badge/Badge";
import { DEFAULT_HERO_IMAGE, ROUTES_LINKS } from "@/utils/constants";
import { COUNTRY_CODE_CATALOG, getStatusHeadquartersCatalog, getTimezonesCatalog } from "@/utils/systemCatalogs";
import {
    ArrowLeft,
    Building,
    Building2,
    Globe,
    Hash,
    Mail,
    Map,
    MapPin,
    MessageCircle,
    Phone,
    Save,
    Star,
    Store,
    Clock,
    ImageIcon,
    Activity,
    Loader2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useUserStore } from "@/store/useUserStore";
import { useOrganizationStore } from "@/store/useOrganizationStore";
import { AddUpdateHeadquartersData, AddUpdateHeadquartersDefault, AddUpdateHeadquartersSchema } from "../schemas/AddUpdateHeadquartersSchema";
import { HeadquartersActionService } from "../services";
import { useMutation, useQuery } from "@tanstack/react-query";
import Fallback from "@/components/fallbackQuery/Fallback";
import Alert from "@/components/ui/alert/Alert";
import EditHeadquartersSkeleton from "./EditHeadquartersSkeleton";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import ErrorMsgInput from "@/components/form/ErrorMsgInput";

interface Props {
    idHeadquarter?: string;
    isNewHeadquarter?: boolean;
}

const AddOrEditHeadquarters: React.FC<Props> = ({
    idHeadquarter,
    isNewHeadquarter = !idHeadquarter,
}) => {
    const isCreationMode = !idHeadquarter && isNewHeadquarter;

    // Hooks
    const navigate = useRouter();

    // STORES
    const { userInfo } = useUserStore();
    const { currentOrganization } = useOrganizationStore();

    // STATES
    const [files, setFiles] = useState<File[]>([]);


    // QUERIES
    // QUERIES
    const {
        data: hqInfo,
        isLoading,
        isError,
        error,
        refetch
    } = useQuery({
        queryKey: ['headquarter-update-view-data', idHeadquarter],
        queryFn: () => HeadquartersActionService.getHqsById(idHeadquarter || ''),
        enabled: !!idHeadquarter,
    });

    const { mutate: handleUpdateHq, isPending: isPendingUpdate, isSuccess: isSuccessUpdate, isError: isErrorUpdate, error: errorUpdate } = useMutation({
        mutationKey: ['headquarter-update-view'],
        mutationFn: (data: AddUpdateHeadquartersData) => HeadquartersActionService.updateHeadquarter(data),
        onSuccess: () => {
            refetch();
        },
        onError: (error: any) => {
            console.error('ERROR AL ACTUALIZAR LA SEDE ==> ', error)
        },
    });

    const { mutate: handleAddHq, isPending: isPendingAdd, isSuccess: isSuccessAdd, isError: isErrorAdd, error: errorAdd } = useMutation({
        mutationKey: ['headquarter-add-view'],
        mutationFn: (data: AddUpdateHeadquartersData) => HeadquartersActionService.createHeadquarter(data),
        onSuccess: async () => {
            navigate.push(ROUTES_LINKS.headquarters_route);
        },
        onError: (error: any) => {
            console.error('ERROR AL ACTUALIZAR LA SEDE ==> ', error)
        },
    });

    // HOOK -FORM - ZOD
    const { handleSubmit, register, formState: { errors }, getValues, setValue, watch } = useForm<AddUpdateHeadquartersData>({
        resolver: zodResolver(AddUpdateHeadquartersSchema),
        defaultValues: {
            ...AddUpdateHeadquartersDefault,
            timezone: currentOrganization?.defaultTimezone || AddUpdateHeadquartersDefault.timezone,
            countryCode: currentOrganization?.countryCode || "MX",
        },
        values: hqInfo
    });
    // HOOK-FORM -WATCHS
    const selectedSchedules = watch('schedules') || [];
    const isMain = watch('isMain');
    const watchedName = watch('name');
    const watchedStatus = watch('status');
    const watchedCity = watch('city');
    const watchedState = watch('state');

    const watchedLocation = [watchedCity, watchedState].filter(Boolean).join(", ");

    useEffect(() => {
        if (isCreationMode && userInfo?.idOrganization) {
            setValue('idOrganization', userInfo.idOrganization);
        }
    }, [isCreationMode, userInfo?.idOrganization, setValue]);


    // FUNCTIONS 
    const onSubmit = (data: AddUpdateHeadquartersData) => {
        // PASO 1
        // Solo si el usuario seleccionó una nueva imagen, se sube y se reemplaza data.image (el href en string)
        if (files.length > 0) {
            // const image = await handleUploadImage(files[0]);
            // data.image = image;
        }

        // PASO 2
        // Ahora ya se guarda la sede en base con su imagen
        !isCreationMode ? handleUpdateHq(data) : handleAddHq(data);
    };

    // RENDERS




    // RENDERIZADO PRINCIPAL
    return (

        <>
            {/* Navegación superior */}
            <div className="flex items-center justify-between gap-3 mb-3">
                <Link
                    href={ROUTES_LINKS.headquarters_route}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-gray hover:text-brand dark:text-gray-light dark:hover:text-brand-light transition-colors"
                >
                    <ArrowLeft className="size-4" />
                    Volver a las sedes
                </Link>
            </div>

            <Fallback
                id="headquarter-edit-view-fallback"
                isLoading={isLoading}
                isError={isError}
                data={isCreationMode ? [{}] : hqInfo} //  se manda [{}] para que retornes componentes para poder crear una nueva sede
                errorMsg={error?.message}
                customLoader={<EditHeadquartersSkeleton />}
                onRetry={() => refetch()}
            >
                <form
                    onSubmit={handleSubmit(onSubmit)}
                    className="space-y-6 pb-12"
                >
                    {/* HERO COMPACTO DE LA SEDE */}
                    <section className="relative h-44 sm:h-52 w-full rounded-2xl overflow-hidden system-generic-border shadow-theme-xs">
                        <Image
                            src={isCreationMode ? DEFAULT_HERO_IMAGE : (hqInfo?.image || DEFAULT_HERO_IMAGE)}
                            alt={isCreationMode ? "Vista predeterminada de sede" : "Imagen de la sede"}
                            fill
                            priority
                            sizes="(max-width: 768px) 100vw, 1200px"
                            className="object-cover"
                        />
                        {/* Gradiente oscuro para legibilidad en ambos temas */}
                        <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/45 to-black/20" />

                        <div className="relative z-10 h-full p-4 sm:p-6 flex flex-col justify-between">
                            {/* Fila superior: badges + botón regresar */}
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <Badge
                                        color={
                                            watchedStatus === "active"
                                                ? "success"
                                                : watchedStatus === "maintenance"
                                                    ? "warning"
                                                    : "error"
                                        }
                                        size="sm"
                                        variant="solid"
                                        dot={true}
                                    >
                                        {watchedStatus === "active"
                                            ? isCreationMode
                                                ? "Nueva sucursal"
                                                : "Activa"
                                            : watchedStatus === "maintenance"
                                                ? "En mantenimiento"
                                                : "Inactiva"}
                                    </Badge>
                                    {isMain && (
                                        <Badge
                                            color="warning"
                                            size="sm"
                                            variant="solid"
                                            dot={false}
                                            startIcon={<Star className="size-3 fill-current" />}
                                        >
                                            Principal
                                        </Badge>
                                    )}
                                </div>
                            </div>

                            {/* Fila inferior: título y organización */}
                            <div>
                                <h2 className="text-lg sm:text-2xl font-bold text-white tracking-tight line-clamp-1">
                                    {watchedName || (isCreationMode ? "Registrar nueva sede" : hqInfo?.name || "Sede")}
                                </h2>
                                <p className="mt-0.5 flex items-center gap-1.5 text-xs sm:text-sm text-white/80">
                                    <Building2 className="size-3.5 text-brand-light shrink-0" />
                                    <span>
                                        {watchedLocation
                                            ? `${watchedLocation}${!isCreationMode ? ` • ID: ${idHeadquarter}` : ""}`
                                            : isCreationMode
                                                ? `${currentOrganization?.name || "Organización"} • Configura ubicación, contacto y horarios`
                                                : `${currentOrganization?.name || "Organización"} • ID: ${idHeadquarter}`}
                                    </span>
                                </p>
                            </div>
                        </div>
                    </section>

                    {/* GRID PRINCIPAL DE SECCIONES */}
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

                        {/* 1. SEDE */}
                        <section className="p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark shadow-theme-xs space-y-5">
                            <div className="flex items-center gap-2.5 pb-3 border-b border-gray/10 dark:border-gray/20">
                                <div className="p-2 rounded-xl bg-blue-light/80 text-light shrink-0">
                                    <Building2 className="size-5" />
                                </div>
                                <div>
                                    <h3 className="text-base font-semibold text-gray-dark dark:text-light-accent">
                                        Información de la Sede
                                    </h3>
                                    <p className="text-xs system-text-theme-light-gray">
                                        Identificación, estado operativo y zona horaria
                                    </p>
                                </div>
                            </div>

                            <div>
                                <Label htmlFor="hq-name">
                                    <span className="flex items-center gap-1.5">
                                        <Store className="size-3.5 text-gray" />
                                        Nombre de la Sede
                                    </span>
                                </Label>
                                <Input
                                    id="hq-name"
                                    placeholder="Ej. Sede Polanco"
                                    {...register("name")}
                                    error={!!errors.name}
                                    defaultValue={getValues("name")}
                                />
                                {errors?.name && errors?.name?.message && <ErrorMsgInput message={errors.name.message} />}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                                {/* no editable por ahroa... se armará solo media nombre */}
                                {/* <div>
                                    <Label htmlFor="hq-slug">
                                        <span className="flex items-center gap-1.5">
                                            <Link2 className="size-3.5 text-gray" />
                                            Slug (URL pública)
                                        </span>
                                    </Label>
                                    <Input
                                        id="hq-slug"
                                        name="slug"
                                        placeholder="ej. dental-sonrisas-polanco"
                                    />
                                </div> */}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <Label htmlFor="hq-status">
                                        <span className="flex items-center gap-1.5">
                                            <Activity className="size-3.5 text-gray" />
                                            Estatus
                                        </span>
                                    </Label>
                                    <Select
                                        id="hq-status"
                                        options={getStatusHeadquartersCatalog()}
                                        placeholder="Seleccionar estatus"
                                        {...register("status")}
                                        defaultValue={getValues("status") || ""}
                                    />
                                    {errors?.status && errors?.status?.message && <ErrorMsgInput message={errors.status.message} />}
                                </div>

                                <div>
                                    <Label htmlFor="hq-timezone">
                                        <span className="flex items-center gap-1.5">
                                            <Clock className="size-3.5 text-gray" />
                                            Zona Horaria
                                        </span>
                                    </Label>
                                    <Select
                                        id="hq-timezone"
                                        options={[getTimezonesCatalog()[0]]}
                                        disabled={true}
                                        placeholder="Seleccionar zona horaria"
                                        {...register("timezone")}
                                        defaultValue={getValues("timezone")}
                                    />
                                    {errors?.timezone && errors?.timezone?.message && <ErrorMsgInput message={errors.timezone.message} />}
                                </div>
                            </div>
                            {/* Switch Sede Principal (isMain) */}
                            <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl border border-warning-dark dark:border-warning bg-warning/5 dark:bg-warning/5">
                                <div className="space-y-0.5">
                                    <p className="flex items-center gap-1.5 text-sm font-semibold text-gray-dark dark:text-light-accent">
                                        <Star className="size-3.5 text-warning" />
                                        Sede Principal
                                    </p>
                                    <p className="text-xs system-text-theme-light-gray">
                                        Define si esta sucursal es la matriz principal de la organización
                                    </p>
                                </div>
                                <Switch
                                    id="hq-is-main"
                                    size="md"
                                    {...register("isMain", {
                                        // onChange: (e) => setIsMain(e.target.checked),
                                    })}
                                    defaultChecked={getValues("isMain") || false}
                                    error={!!errors.isMain}
                                />
                            </div>
                        </section>

                        {/* 2. UBICACIÓN */}
                        <section className="p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark shadow-theme-xs space-y-5">
                            <div className="flex items-center gap-2.5 pb-3 border-b border-gray/10 dark:border-gray/20">
                                <div className="p-2 rounded-xl bg-orange/90 text-light shrink-0">
                                    <MapPin className="size-5" />
                                </div>
                                <div>
                                    <h3 className="text-base font-semibold text-gray-dark dark:text-light-accent">
                                        Ubicación
                                    </h3>
                                    <p className="text-xs system-text-theme-light-gray">
                                        Dirección física donde se atienden las citas
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                                <div className="sm:col-span-2">
                                    <Label htmlFor="hq-street">
                                        <span className="flex items-center gap-1.5">
                                            <MapPin className="size-3.5 text-gray" />
                                            Calle
                                        </span>
                                    </Label>
                                    <Input
                                        id="hq-street"
                                        placeholder="Ej. Av. Insurgentes Sur"
                                        {...register("street")}
                                        error={!!errors.street}
                                        defaultValue={getValues("street") || ""}
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="hq-ext-number">
                                        <span className="flex items-center gap-1.5">
                                            <Hash className="size-3.5 text-gray" />
                                            Núm. Ext.
                                        </span>
                                    </Label>
                                    <Input
                                        id="hq-ext-number"
                                        placeholder="Ej. 1450"
                                        {...register("extNumber")}
                                        error={!!errors.extNumber}
                                        defaultValue={getValues("extNumber") || ""}
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="hq-int-number">
                                        <span className="flex items-center gap-1.5">
                                            <Hash className="size-3.5 text-gray" />
                                            Núm. Int.
                                        </span>
                                    </Label>
                                    <Input
                                        id="hq-int-number"
                                        placeholder="Opcional"
                                        {...register("intNumber")}
                                        error={!!errors.intNumber}
                                        defaultValue={getValues("intNumber") || ""}
                                    />
                                </div>
                            </div>

                            <div>
                                <Label htmlFor="hq-neighborhood">
                                    <span className="flex items-center gap-1.5">
                                        <MapPin className="size-3.5 text-gray" />
                                        Colonia / Barrio (opcional)
                                    </span>
                                </Label>
                                <Input
                                    id="hq-neighborhood"
                                    placeholder="Ej. Roma Norte"
                                    {...register("neighborhood")}
                                    defaultValue={getValues("neighborhood") || ""}
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <Label htmlFor="hq-city">
                                        <span className="flex items-center gap-1.5">
                                            <Building className="size-3.5 text-gray" />
                                            Ciudad
                                        </span>
                                    </Label>
                                    <Input
                                        id="hq-city"
                                        placeholder="Ej. Ciudad de México"
                                        {...register("city")}
                                        error={!!errors.city}
                                        defaultValue={getValues("city") || ""}
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="hq-state">
                                        <span className="flex items-center gap-1.5">
                                            <Map className="size-3.5 text-gray" />
                                            Estado / Provincia
                                        </span>
                                    </Label>
                                    <Input
                                        id="hq-state"
                                        placeholder="Ej. CDMX"
                                        {...register("state")}
                                        error={!!errors.state}
                                        defaultValue={getValues("state") || ""}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <Label htmlFor="hq-zip">
                                        <span className="flex items-center gap-1.5">
                                            <Hash className="size-3.5 text-gray" />
                                            Código Postal
                                        </span>
                                    </Label>
                                    <Input
                                        id="hq-zip"
                                        placeholder="Ej. 03920"
                                        {...register("zipCode")}
                                        error={!!errors.zipCode}
                                        defaultValue={getValues("zipCode") || ""}
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="hq-country">
                                        <span className="flex items-center gap-1.5">
                                            <Globe className="size-3.5 text-gray" />
                                            País
                                        </span>
                                    </Label>
                                    <Select
                                        id="hq-country"
                                        options={COUNTRY_CODE_CATALOG}
                                        placeholder="Seleccionar país"
                                        {...register("countryCode")}
                                        defaultValue={getValues("countryCode") || "MX"}
                                    />
                                    {errors?.countryCode?.message && <ErrorMsgInput message={errors.countryCode.message} />}
                                </div>
                            </div>
                        </section>

                        {/* 3. CONTACTO */}
                        <section className="p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark shadow-theme-xs space-y-5">
                            <div className="flex items-center gap-2.5 pb-3 border-b border-gray/10 dark:border-gray/20">
                                <div className="p-2 rounded-xl bg-success/80 text-light shrink-0">
                                    <Mail className="size-5" />
                                </div>
                                <div>
                                    <h3 className="text-base font-semibold text-gray-dark dark:text-light-accent">
                                        Contacto
                                    </h3>
                                    <p className="text-xs system-text-theme-light-gray">
                                        Canales de atención al cliente para esta sucursal
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div>
                                    <Label htmlFor="hq-email">
                                        <span className="flex items-center gap-1.5">
                                            <Mail className="size-3.5 text-gray" />
                                            Correo Electrónico
                                        </span>
                                    </Label>
                                    <Input
                                        id="hq-email"
                                        type="email"
                                        placeholder="contacto@organizacion.com"
                                        {...register("email")}
                                        error={!!errors.email}
                                        defaultValue={getValues("email") || ""}
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <Label htmlFor="hq-phone">
                                            <span className="flex items-center gap-1.5">
                                                <Phone className="size-3.5 text-gray" />
                                                Teléfono
                                            </span>
                                        </Label>
                                        <Input
                                            id="hq-phone"
                                            type="tel"
                                            placeholder="+52 55 1234 5678"
                                            {...register("phone")}
                                            error={!!errors.phone}
                                            defaultValue={getValues("phone") || ""}
                                        />
                                    </div>

                                    <div>
                                        <Label htmlFor="hq-whatsapp">
                                            <span className="flex items-center gap-1.5">
                                                <MessageCircle className="size-3.5 text-success" />
                                                WhatsApp
                                            </span>
                                        </Label>
                                        <Input
                                            id="hq-whatsapp"
                                            type="tel"
                                            placeholder="5215512345678"
                                            {...register("whatsapp")}
                                            error={!!errors.whatsapp}
                                            defaultValue={getValues("whatsapp") || ""}
                                        />
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* 4. IMAGEN DE LA SEDE (DropZone) */}
                        <section className="p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark shadow-theme-xs space-y-5">
                            <div className="flex items-center gap-2.5 pb-3 border-b border-gray/10 dark:border-gray/20">
                                <div className="p-2 rounded-xl bg-brand/80 text-light shrink-0">
                                    <ImageIcon className="size-5" />
                                </div>
                                <div>
                                    <h3 className="text-base font-semibold text-gray-dark dark:text-light-accent">
                                        Imagen de Portada
                                    </h3>
                                    <p className="text-xs system-text-theme-light-gray">
                                        Sube una fotografía representativa de las instalaciones
                                    </p>
                                </div>
                            </div>

                            <DropzoneComponent
                                maxFiles={1}
                                onChange={(files) => {
                                    setFiles(files as File[]);
                                }}
                            />
                        </section>

                        {/* 5. HORARIOS DE OPERACIÓN (Componente unificado ScheduleEditor) */}
                        <ScheduleEditor
                            schedules={selectedSchedules}
                            onChange={(updatedSchedules) => {
                                setValue('schedules', updatedSchedules, {
                                    shouldValidate: true,
                                    shouldDirty: true,
                                })
                            }
                            }
                            error={errors.schedules?.message}
                        />
                    </div>

                    {/* Footer de acciones */}
                    <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray/10 dark:border-gray/20">
                        <Link href={ROUTES_LINKS.headquarters_route}>
                            <Button
                                disabled={isPendingUpdate || isPendingAdd}
                                type="button"
                                variant="outline"
                                typeButton="secondary"
                                size="md"
                            >
                                Cancelar
                            </Button>
                        </Link>
                        <Button
                            disabled={isPendingUpdate || isPendingAdd}
                            type="submit"
                            variant="solid"
                            typeButton="primary"
                            size="md"
                            startIcon={
                                isPendingUpdate || isPendingAdd
                                    ? <Loader2 className="size-4 animate-spin" />
                                    : <Save className="size-4" />
                            }
                        >
                            {isCreationMode ? "Registrar Sede" : "Guardar Cambios"}
                        </Button>
                    </div>
                </form>
            </Fallback>

            {/* ALERTS DE ERROR O ÉXITO SI ALGO FALLA AL GUARDAR */}
            {
                (isErrorUpdate || isErrorAdd) && (
                    <Alert title="¡Ups!"
                        message={
                            errorUpdate?.message
                                ? errorUpdate.message
                                : errorAdd?.message
                                    ? errorAdd?.message
                                    : 'Error en la acción de la sede'
                        }
                        variant="error" timer={2500} position="bottom-right"
                    />
                )
            }
            {
                (isSuccessUpdate || isSuccessAdd) && (
                    <Alert title="¡Listo!" message={`Se ha ${isSuccessUpdate ? 'actualizado' : 'creado'} correctamente`} variant="success" timer={2500} position="bottom-right" />
                )
            }
        </>

    );
};

export default AddOrEditHeadquarters;
