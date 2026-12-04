'use client';


import { useMutation, useQueries } from "@tanstack/react-query";
import { StaffActionService } from "../services";
import Fallback from "@/components/fallbackQuery/Fallback";
import EditStaffSkeleton from "../components/EditStaffSkeleton";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Select from "@/components/form/select/Select";
import Button from "@/components/ui/button/Button";
import Avatar from "@/components/ui/avatar/Avatar";
import Badge from "@/components/ui/badge/Badge";
import { ROLE_CATALOG, ROUTES_LINKS, STATUS_CATALOG } from "@/utils/constants";
import { getPermissionsCatalog, getStatusStaffCatalog, translateStatusStaff } from "@/utils/systemCatalogs";
import Link from "next/link";
import {
    User,
    UserRound,
    Phone,
    MapPin,
    Building2,
    Building,
    Map,
    Hash,
    Globe,
    Save,
    ArrowLeft,
    Mail,
    Shield,
    ShieldCheck,
    KeyRound,
    Briefcase,
    EyeIcon,
    EyeClosedIcon,
    Loader2,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AddUpdateStaffData, AddUpdateStaffDefault, AddUpdateStaffSchema } from "../schemas/AddUpdateStaffSchema";
import { useEffect, useState } from "react";
import { useUserStore } from "@/store/useUserStore";
import { HeadquartersActionService } from "../../headquarters/services";
import MultiSelect from "@/components/form/select/MultiSelect";
import Radio from "@/components/form/input/Radio";
import Alert from "@/components/ui/alert/Alert";
import { useRouter } from "next/navigation";
import { mockDelay } from "@/utils/fakeData";
import ScheduleEditor from "@/components/shared/ScheduleEditor";
import Image from "next/image";
import ErrorMsgInput from "@/components/form/ErrorMsgInput";

interface Props {
    idStaff: string | undefined; // id del personal... se manda desde app/admin/staff/[id]/page.tsx
    isNewStaff?: boolean;
}


// COMPONENTE.................

const AddOrEditStaff = ({ idStaff, isNewStaff = false }: Props) => {
    const isCreationMode = !idStaff && isNewStaff;

    // Hooks
    const navigate = useRouter();

    // STORES
    const { userInfo } = useUserStore();

    // QUERIES
    const {
        staffInfo,
        hqList,
        isLoading,
        isError,
        error,
        refetch
    } = useQueries({
        queries: [
            {
                queryKey: ['staff-update-view-data', idStaff],
                queryFn: () => StaffActionService.getStaffById(idStaff || ''),
                enabled: !!idStaff,
            },
            {
                queryKey: ['staff-catalog-hq'],
                queryFn: () => HeadquartersActionService.getAllHqByIdOrg(userInfo?.idOrganization || '')
                    .then(res => {
                        const result = res.map(hq => {
                            return {
                                value: hq.id,
                                label: hq.name
                            }
                        })
                        return result;
                    }),
                enabled: !!userInfo?.idOrganization,
            }
        ],
        combine: (results) => {
            return {
                staffInfo: results[0].data,
                hqList: results[1].data,
                // true si cualquiera de las dos está cargando:
                isLoading: results.some((r) => r.isLoading),
                // true si alguna de las dos falló:
                isError: results.some((r) => r.isError),
                // toma el mensaje de error de la que haya fallado:
                error: results[0].error || results[1].error,
                // función para reintentar ambas si el usuario da click en reintentar:
                refetch: () => {
                    if (!isCreationMode) {


                        results[0].refetch();
                        results[1].refetch();
                    }
                }
            };
        }
    });

    const { mutate: handleUpdateStaff, isPending: isPendingUpdate, isSuccess: isSuccessUpdate, isError: isErrorUpdate, error: errorUpdate } = useMutation({
        mutationKey: ['staff-update-view', idStaff],
        mutationFn: (data: AddUpdateStaffData) => StaffActionService.updateStaff(data),
        onSuccess: () => {
            refetch();
        },
        onError: (error: any) => {
            console.error('ERROR AL ACTUALIZAR EL PERFIL ==> ', error)
        },
    });

    const { mutate: handleAddStaff, isPending: isPendingAdd, isSuccess: isSuccessAdd, isError: isErrorAdd, error: errorAdd } = useMutation({
        mutationKey: ['staff-add-view'],
        mutationFn: (data: AddUpdateStaffData) => StaffActionService.createStaff(data),
        onSuccess: async () => {
            await mockDelay(2000);
            navigate.push(ROUTES_LINKS.staff_route);
        },
        onError: (error: any) => {
            console.error('ERROR AL ACTUALIZAR EL PERFIL ==> ', error)
        },
    });

    //STATES
    const [showPassword, setShowPassword] = useState(false);
    const [permisionsCatalog, setPermisionsCatalog] = useState<
        { value: string; label: string }[]
    >([]);
    const [permissionsRadio, setPermissionsRadio] = useState<'current' | 'custom' | 'default'>(idStaff ? 'current' : 'default');

    // HOOK -FORM - ZOD
    const { handleSubmit, register, formState: { errors }, reset, getValues, setValue, watch } = useForm<AddUpdateStaffData>({
        resolver: zodResolver(AddUpdateStaffSchema),
        defaultValues: {
            ...AddUpdateStaffDefault,
            idOrganization: userInfo?.idOrganization || '',
        },
        values: staffInfo
    });

    const selectedPermissions = watch('permissions') || [];
    const selectedSchedules = watch('schedules') || [];
    const watchedName = watch('name');
    const watchedLastName = watch('lastName');
    const watchedJobPosition = watch('jobPosition');
    const watchedStatus = watch('status');

    const displayFullName = `${watchedName || ""} ${watchedLastName || ""}`.trim();


    // FUNCTIONS 
    const onSubmit = (data: AddUpdateStaffData) => {
        !isCreationMode ? handleUpdateStaff(data) : handleAddStaff(data);
    };

    const changeCatalogPermissions = (type: 'current' | 'custom' | 'default') => {
        setPermissionsRadio(type);

        if (type === 'current') {
            const currentPerms = staffInfo?.permissions || [];
            setPermisionsCatalog(getPermissionsCatalog('current', currentPerms));
            setValue('permissions', currentPerms, { shouldValidate: true });
            return;
        }

        if (type === 'default') {
            const catalog = getPermissionsCatalog(getValues('role') || '');
            setPermisionsCatalog(catalog);
            setValue('permissions', catalog.map((p) => p.value), { shouldValidate: true });
            return;
        }

        // type === 'custom': muestra todo el catálogo conservando los permisos ya seleccionados
        const customCatalog = getPermissionsCatalog('custom');
        setPermisionsCatalog(customCatalog);
    };

    // EFFECTS
    // Inicializa el catálogo de permisos cuando llega la data de staffInfo
    useEffect(() => {
        if (staffInfo) {
            setPermisionsCatalog(getPermissionsCatalog('current', staffInfo.permissions || []));
        }
    }, [staffInfo]);

    useEffect(() => {
        if (errorAdd) {
            console.log(errorAdd)
        }
    }, [errorAdd]);


    // RENDERS



    // RENDER PRINCIPAL
    return (
        <>

            {/* Área con scroll */}

            <Fallback
                id="staff-edit-view-fallback"
                isLoading={isLoading}
                isError={isError}
                //data={staffInfo}
                data={isCreationMode ? hqList : staffInfo}
                errorMsg={error?.message}
                customLoader={<EditStaffSkeleton />}
                onRetry={() => refetch()}
            >
                <form
                    onSubmit={handleSubmit(onSubmit)}
                    className="space-y-6 pb-12"
                >
                    {/* Header Card / Info Panel con Status Check */}
                    <div className="relative p-5 sm:p-6 rounded-2xl overflow-hidden system-generic-border system-bg-theme-light-dark shadow-theme-xs flex flex-col md:flex-row md:items-center justify-between gap-4">

                        <Image
                            src={"/images/default-staff.webp"}
                            alt={"Imagen banner default"}
                            fill
                            priority
                            sizes="(max-width: 768px) 100vw, 1200px"
                            className="object-cover z-0"
                        />
                        {/* Gradiente oscuro para legibilidad en ambos temas */}
                        <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/45 to-black/20" />

                        <div className="z-10 w-full flex justify-between">
                            <div className="flex items-center gap-4">
                                {staffInfo?.image ? (
                                    <Avatar
                                        src={staffInfo.image}
                                        alt={`${staffInfo.name} ${staffInfo.lastName}`}
                                        size="xlarge"
                                    />
                                ) : (
                                    <div className="size-14 rounded-full bg-blue-light text-light flex items-center justify-center font-bold text-lg uppercase">
                                        {watchedName?.trim()?.charAt(0) || staffInfo?.name?.charAt(0) || "NP"}
                                    </div>
                                )}
                                <div>
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h2 className="text-lg sm:text-xl font-bold system-text-theme-light">
                                            {displayFullName || (isCreationMode ? "Nuevo Personal" : "Personal")}
                                        </h2>
                                        <Badge
                                            size="sm"
                                            color={watchedStatus === "active" ? "success" : "warning"}
                                        >
                                            {watchedStatus ? translateStatusStaff[watchedStatus] : "Inactivo"}
                                        </Badge>
                                    </div>
                                    <p className="flex gap-1 items-center text-xs sm:text-sm text-brand-light dark:text-brand-light my-0.5">
                                        <Briefcase className="size-3" /> {watchedJobPosition || "Sin cargo asignado"}
                                    </p>
                                    <p className="text-[12px] text-warning mt-0.5 italic">
                                        ID: {staffInfo?.id || '---'}
                                    </p>
                                </div>
                            </div>
                            {/*  Volver */}
                            <div className="flex items-center gap-3 self-start md:self-center">

                                <Link href={ROUTES_LINKS.staff_route}>
                                    <Button
                                        variant="outline"
                                        typeButton="light"
                                        size="sm"
                                        startIcon={<ArrowLeft className="size-4" />}
                                    >
                                        Regresar
                                    </Button>
                                </Link>
                            </div>

                        </div>
                    </div>

                    {/* Grid de Secciones */}
                    <div className="grid grid-cols-1 xl:grid-cols-2 xxl:grid-cols-3 gap-6">
                        {/* 1. INFORMACIÓN PERSONAL */}
                        <section className="p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark shadow-theme-xs space-y-5">
                            <div className="flex items-center gap-2.5 pb-3 border-b border-gray/10 dark:border-gray/20">
                                <div className="p-2 rounded-xl  bg-brand/80 text-light">
                                    <User className="size-5" />
                                </div>
                                <div>
                                    <h3 className="text-base font-semibold text-gray-dark dark:text-light-accent">
                                        Información Personal
                                    </h3>
                                    <p className="text-xs system-text-theme-light-gray">
                                        Identidad básica y credenciales de acceso
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4">
                                <div>
                                    <Label htmlFor="staff-name">
                                        <span className="flex items-center gap-1.5">
                                            <User className="size-3.5 text-gray" />
                                            Nombre
                                        </span>
                                    </Label>
                                    <Input
                                        id="staff-name"
                                        placeholder="Ej. Juan Carlos"
                                        {...register("name")}
                                        error={!!errors.name}
                                        defaultValue={getValues('name')}
                                    />
                                    {errors?.name && errors?.name?.message && <ErrorMsgInput message={errors.name.message} />}
                                </div>
                                <div>
                                    <Label htmlFor="staff-lastname">
                                        <span className="flex items-center gap-1.5">
                                            <UserRound className="size-3.5 text-gray" />
                                            Apellidos
                                        </span>
                                    </Label>
                                    <Input
                                        id="staff-lastname"
                                        placeholder="Ej. Pérez García"
                                        {...register("lastName")}
                                        error={!!errors.lastName}
                                        defaultValue={getValues('lastName')}
                                    />
                                    {errors?.lastName && errors?.lastName?.message && <ErrorMsgInput message={errors.lastName.message} />}

                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4">
                                <div>
                                    <Label htmlFor="staff-job">
                                        <span className="flex items-center gap-1.5">
                                            <Briefcase className="size-3.5 text-gray" />
                                            Puesto de Trabajo
                                        </span>
                                    </Label>
                                    <Input
                                        id="staff-job"
                                        placeholder="Ej. Estilista Senior"
                                        {...register("jobPosition")}
                                        error={!!errors.jobPosition}
                                        defaultValue={getValues('jobPosition')}
                                    />
                                    {errors?.jobPosition && errors?.jobPosition?.message && <ErrorMsgInput message={errors.jobPosition.message} />}
                                </div>
                                <div className="relative">
                                    <Label htmlFor="staff-password">
                                        <span className="flex items-center gap-1.5">
                                            <KeyRound className="size-3.5 text-gray" />
                                            Contraseña
                                        </span>
                                    </Label>
                                    <Input
                                        disabled={!!idStaff}
                                        id="staff-password"
                                        type={showPassword ? "text" : "password"}
                                        placeholder="•••••••• (vacío sin cambios)"
                                        {...register("password")}
                                        defaultValue={getValues('password')}
                                        error={!!errors.password}
                                    />
                                    <button
                                        type="button"

                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3.5 top-1/2 -translate-y-1/10 p-1 text-gray/60 hover:text-gray-dark dark:text-gray-light/60 dark:hover:text-light transition-colors cursor-pointer"
                                        tabIndex={-1}
                                        aria-label={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
                                    >
                                        {showPassword ? (
                                            <EyeIcon className="size-4.5 text-brand" />
                                        ) : (
                                            <EyeClosedIcon className="size-4.5 text-gray/60 dark:text-gray-light/60" />
                                        )}
                                    </button>
                                    {errors?.password && errors?.password?.message && <ErrorMsgInput message={errors.password.message} />}
                                </div>
                            </div>


                        </section>

                        {/* 2. INFORMACIÓN DENTRO DE LA SEDE */}
                        <section className="p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark shadow-theme-xs space-y-5">
                            <div className="flex items-center gap-2.5 pb-3 border-b border-gray/10 dark:border-gray/20">
                                <div className="p-2 rounded-xl bg-blue-light/80 text-light">
                                    <Building2 className="size-5" />
                                </div>
                                <div>
                                    <h3 className="text-base font-semibold text-gray-dark dark:text-light-accent">
                                        Información dentro de la Sede
                                    </h3>
                                    <p className="text-xs system-text-theme-light-gray">
                                        Asignación de sede, rol y permisos en el sistema
                                    </p>
                                </div>
                            </div>


                            {/* Sede Asignada (Select vacío por ahora) */}
                            <div>
                                <Label htmlFor="staff-headquarters">
                                    <span className="flex items-center gap-1.5">
                                        <Building2 className="size-3.5 text-gray" />
                                        Asignar o eliminar de sedes
                                    </span>
                                </Label>
                                <MultiSelect
                                    id="staff-headquarters"
                                    options={hqList || []}
                                    placeholder="Sedes disponibles"
                                    {...register('idHeadquarters')}
                                    defaultSelected={getValues('idHeadquarters') ? getValues('idHeadquarters') : []}
                                    error={!!errors.idHeadquarters}
                                />
                                {errors?.idHeadquarters && errors?.idHeadquarters?.message && <ErrorMsgInput message={errors.idHeadquarters.message} />}
                            </div>

                            {/* estatus y rol del sistema */}
                            <div className="md:grid md:grid-cols-2 gap-4 ">
                                {/* estatus */}
                                <div className="w- ">
                                    <Label htmlFor="staff-status" className="system-text-theme-light-gray">
                                        <span className="flex items-center gap-1.5">
                                            <Hash className="size-3.5 text-gray" />
                                            Estatus
                                        </span>
                                    </Label>
                                    <Select
                                        id="staff-status"
                                        {...register('status')}
                                        options={getStatusStaffCatalog()}
                                        defaultValue={getValues('status')}
                                    />
                                </div>

                                {/* Rol en el sistema */}
                                <div className="">
                                    <Label htmlFor="staff-role">
                                        <span className="flex items-center gap-1.5">
                                            <Shield className="size-3.5 text-gray" />
                                            Rol en el Sistema
                                        </span>
                                    </Label>
                                    <Select
                                        options={ROLE_CATALOG}
                                        {...register('role', {
                                            onChange: () => changeCatalogPermissions(!isCreationMode ? 'current' : 'default'),
                                        })}
                                        defaultValue={getValues('role') ? getValues('role') : ''}
                                        placeholder="Seleccionar rol"
                                    />
                                    {errors?.role && errors?.role?.message && <ErrorMsgInput message={errors.role.message} />}
                                </div>
                            </div>


                            {/* Permisos en el sistema */}
                            <div>
                                <Label htmlFor="staff-permissions">
                                    <span className="flex items-center gap-1.5">
                                        <ShieldCheck className="size-3.5 text-gray" />
                                        Permisos
                                    </span>
                                </Label>
                                <div className="sm:flex justify-evenly">

                                    {
                                        !isCreationMode && (
                                            <Radio
                                                label="Actuales"
                                                name="check-permissions"
                                                value="current"
                                                checked={permissionsRadio === "current"}
                                                onChange={() => changeCatalogPermissions('current')}
                                            />
                                        )
                                    }
                                    <Radio
                                        label="Por defecto"
                                        name="check-permissions"
                                        checked={permissionsRadio === "default"}
                                        onChange={() => changeCatalogPermissions("default")}
                                    />
                                    <Radio
                                        label="Personalizados"
                                        name="check-permissions"
                                        checked={permissionsRadio === "custom"}
                                        onChange={() => changeCatalogPermissions("custom")}

                                    />

                                </div>
                                <div className="mt-2">
                                    {/* <Label htmlFor="staff-permissions">Permisos Asignados</Label> */}
                                    <MultiSelect
                                        options={permisionsCatalog}
                                        placeholder="Permisos del sistema"
                                        {...register('permissions')}
                                        value={selectedPermissions}
                                        error={!!errors.permissions}
                                    />
                                    {errors?.permissions && errors?.permissions?.message && <ErrorMsgInput message={errors.permissions.message} />}
                                    <div className="mt-1 flex items-center justify-between gap-2">
                                        <p className="text-xs system-text-theme-light-gray">
                                            Permisos de sistema asignados por el rol actual.
                                        </p>
                                        {permissionsRadio === 'custom' && selectedPermissions.length > 0 && (
                                            <button
                                                type="button"
                                                onClick={() => setValue('permissions', [], { shouldValidate: true })}
                                                className="text-xs font-medium text-error hover:underline shrink-0 cursor-pointer"
                                            >
                                                Limpiar todos
                                            </button>
                                        )}
                                    </div>
                                </div>


                            </div>

                        </section>

                        {/* 3. DATOS DE CONTACTO */}
                        <section className="p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark shadow-theme-xs space-y-5">
                            <div className="flex items-center gap-2.5 pb-3 border-b border-gray/10 dark:border-gray/20">
                                <div className="p-2 rounded-xl bg-success/80 text-light">
                                    <Mail className="size-5" />
                                </div>
                                <div>
                                    <h3 className="text-base font-semibold text-gray-dark dark:text-light-accent">
                                        Datos de Contacto
                                    </h3>
                                    <p className="text-xs system-text-theme-light-gray">
                                        Vías de comunicación directa y emergencias
                                    </p>
                                </div>
                            </div>

                            <div>
                                <Label htmlFor="staff-email">
                                    <span className="flex items-center gap-1.5">
                                        <Mail className="size-3.5 text-gray" />
                                        Correo Electrónico
                                        <span className="italic text-xs ml-1">
                                            {getValues('emailVerified') ? <span className="text-success">Verificado</span> : <span className="text-warning">Falta verificar</span>}
                                        </span>
                                    </span>
                                </Label>
                                <Input
                                    id="staff-email"
                                    type="email"
                                    placeholder="correo@ejemplo.com"
                                    {...register('email')}
                                    error={!!errors.email}
                                    defaultValue={getValues('email')}
                                />
                                {errors?.email && errors?.email?.message && <ErrorMsgInput message={errors.email.message} />}

                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <Label htmlFor="staff-phone">
                                        <span className="flex items-center gap-1.5">
                                            <Phone className="size-3.5 text-gray" />
                                            Teléfono
                                        </span>
                                    </Label>
                                    <Input
                                        id="staff-phone"
                                        type="tel"
                                        placeholder="+52 55 1234 5678"
                                        {...register('phone')}
                                        defaultValue={getValues('phone') || ''}
                                        error={!!errors.phone}
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="staff-emergency">
                                        <span className="flex items-center gap-1.5">
                                            <Phone className="size-3.5 text-error" />
                                            Contacto de Emergencia
                                        </span></Label>
                                    <Input
                                        id="staff-emergency"
                                        placeholder="Nombre y teléfono familiar"
                                        {...register('emergencyContact')}
                                        defaultValue={getValues('emergencyContact') || ''}
                                    />
                                </div>
                            </div>
                        </section>

                        {/* 4. RESIDENCIA */}
                        <section className="p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark shadow-theme-xs space-y-5">
                            <div className="flex items-center gap-2.5 pb-3 border-b border-gray/10 dark:border-gray/20">
                                <div className="p-2 rounded-xl bg-orange/90 text-light">
                                    <MapPin className="size-5" />
                                </div>
                                <div>
                                    <h3 className="text-base font-semibold text-gray-dark dark:text-light-accent">
                                        Residencia
                                    </h3>
                                    <p className="text-xs system-text-theme-light-gray">
                                        Dirección física y ubicación del colaborador
                                    </p>
                                </div>
                            </div>

                            <div>
                                <Label htmlFor="staff-street">
                                    <span className="flex items-center gap-1.5">
                                        <MapPin className="size-3.5 text-gray" />
                                        Calle y Número
                                    </span>
                                </Label>
                                <Input
                                    id="staff-street"
                                    placeholder="Av. Principal #123, Col. Centro"
                                    {...register('street')}
                                    defaultValue={getValues('street') || ''}
                                    error={!!errors.street}
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <Label htmlFor="staff-city">
                                        <span className="flex items-center gap-1.5">
                                            <Building className="size-3.5 text-gray" />
                                            Ciudad
                                        </span>
                                    </Label>
                                    <Input
                                        id="staff-city"
                                        placeholder="Ciudad de México"
                                        {...register('city')}
                                        defaultValue={getValues('city') || ''}
                                        error={!!errors.city}
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="staff-state">
                                        <span className="flex items-center gap-1.5">
                                            <Map className="size-3.5 text-gray" />
                                            Estado / Provincia
                                        </span>
                                    </Label>
                                    <Input
                                        id="staff-state"
                                        {...register('state')}
                                        defaultValue={getValues('state') || ''}
                                        error={!!errors.state}
                                        placeholder="CDMX"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <Label htmlFor="staff-zip">
                                        <span className="flex items-center gap-1.5">
                                            <Hash className="size-3.5 text-gray" />
                                            Código Postal
                                        </span>
                                    </Label>
                                    <Input
                                        id="staff-zip"
                                        {...register('zipCode')}
                                        defaultValue={getValues('zipCode') || ''}
                                        error={!!errors.zipCode}
                                        placeholder="06000"

                                    />
                                </div>
                                <div>
                                    <Label htmlFor="staff-country">
                                        <span className="flex items-center gap-1.5">
                                            <Globe className="size-3.5 text-gray" />
                                            País
                                        </span>
                                    </Label>
                                    <Input
                                        id="staff-country"
                                        {...register('country')}
                                        defaultValue={getValues('country') || ''}
                                        error={!!errors.country}
                                        placeholder="México"
                                    />
                                </div>
                            </div>
                        </section>

                        {/* 5. HORARIO LABORAL SEMANAL */}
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

                    {/* Footer con botones de acción */}
                    <div className=" flex items-center justify-end gap-3 pt-4 border-t border-gray/10 dark:border-gray/20">
                        <Link href={ROUTES_LINKS.staff_route}>
                            <Button
                                disabled={isPendingUpdate || isPendingAdd}
                                type="button"
                                variant="outline"
                                typeButton="secondary"
                                size="sm"
                            >
                                Cancelar
                            </Button>
                        </Link>
                        <Button
                            disabled={isPendingUpdate || isPendingAdd}
                            type="submit"
                            variant="solid"
                            typeButton="primary"
                            size="sm"
                            startIcon={
                                (isPendingUpdate || isPendingAdd) ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />
                            }
                        >
                            {isCreationMode ? "Registrar Personal" : "Guardar Cambios"}
                        </Button>
                    </div>
                </form>
            </Fallback >

            {/* ALERTS DE ERROR O ÉXITO SI ALGO FALLA AL GUARDAR */}
            {
                (isErrorUpdate || isErrorAdd) && (
                    <Alert title="¡Ups!"
                        message={
                            errorUpdate?.message
                                ? errorUpdate.message
                                : errorAdd?.message
                                    ? errorAdd?.message
                                    : 'Error en la acción el usuario'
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

export default AddOrEditStaff;