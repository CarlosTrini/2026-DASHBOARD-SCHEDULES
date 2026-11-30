'use client';

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { useQuery } from "@tanstack/react-query";
import { StaffActionService } from "./services";
import Fallback from "@/components/fallbackQuery/Fallback";
import EditStaffSkeleton from "./components/EditStaffSkeleton";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Select from "@/components/form/select/Select";
import Checkbox from "@/components/form/input/Checkbox";
import Button from "@/components/ui/button/Button";
import Avatar from "@/components/ui/avatar/Avatar";
import Badge from "@/components/ui/badge/Badge";
import { ROLE_OPTIONS, ROUTES_LINKS } from "@/utils/constants";
import Link from "next/link";
import {
    User,
    Phone,
    MapPin,
    Building2,
    Save,
    ArrowLeft,
    Mail,
    Shield,
    KeyRound,
    Briefcase,
    EyeIcon,
    EyeClosedIcon,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AddUpdateStaffData, AddUpdateStaffDefault, AddUpdateStaffSchema } from "./schemas/AddUpdateStaffSchema";
import { useEffect, useState } from "react";

interface Props {
    idStaff: string; // id del personal... se manda desde app/admin/staff/[id]/page.tsx
}


// COMPONENTE.................

const EditStaffView = ({ idStaff }: Props) => {

    //STATES
    const [showPassword, setShowPassword] = useState(false);


    // TANSTACK QUERY
    const { data: staffInfo, isLoading, isError, error, refetch } = useQuery({
        queryKey: ['staff-edit-view', idStaff],
        queryFn: () => StaffActionService.getStaffById(idStaff),
        retry: 2,
    });

    // HOOK -FORM - ZOD
    const { handleSubmit, register, formState: { errors }, reset, getValues } = useForm<AddUpdateStaffData>({
        resolver: zodResolver(AddUpdateStaffSchema),
        // defaultValues: AddUpdateStaffDefault,
        defaultValues: staffInfo
    });

    // FUNCTIONS 
    const onSubmit = (data: AddUpdateStaffData) => {
        console.log('ESTA ES LA DATA DEL FORMULARIO ==>', data);
    };



    // Opciones de permisos basadas en los permisos que tiene actualmente el colaborador
    const permissionOptions =
        staffInfo?.permissions?.map((permission) => ({
            value: permission,
            label: permission,
        })) ?? [];


    // EFFECTS
    useEffect(() => {
        console.log('ERRORES ==>', errors)
    }, [errors]);


    // RENDERS
    const ErrorMsgInput = ({ message = '' }: { message: string }) => (<p className="text-xs text-error dark:text-error mt-1">{message}</p>)


    // RENDER PRINCIPAL
    return (
        <div className="max-h-[calc(100dvh-8rem)] flex flex-col min-h-0  overflow-hidden">
            {/* Breadcrumb */}
            <div className="shrink-0">
                <PageBreadcrumb pageTitle="Edición de personal" />
            </div>

            {/* Área con scroll */}
            <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar mt-3 sm:mt-6 pr-1">
                <Fallback
                    id="staff-edit-view"
                    isLoading={isLoading}
                    isError={isError}
                    data={staffInfo}
                    errorMsg={error?.message}
                    customLoader={<EditStaffSkeleton />}
                    onRetry={() => refetch()}
                >
                    <form
                        onSubmit={handleSubmit(onSubmit)}
                        className="space-y-6 pb-12"
                    >
                        {/* Header Card / Info Panel con Status Check */}
                        <div className="p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark shadow-theme-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex items-center gap-4">
                                {staffInfo?.image ? (
                                    <Avatar
                                        src={staffInfo.image}
                                        alt={`${staffInfo.name} ${staffInfo.lastName}`}
                                        size="xlarge"
                                    />
                                ) : (
                                    <div className="size-14 rounded-full bg-brand/10 text-brand flex items-center justify-center font-bold text-lg uppercase">
                                        {staffInfo?.name?.charAt(0) ?? "U"}
                                    </div>
                                )}
                                <div>
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h2 className="text-lg sm:text-xl font-bold text-gray-dark dark:text-light-accent">
                                            {staffInfo ? `${staffInfo.name} ${staffInfo.lastName}` : "Personal"}
                                        </h2>
                                        <Badge
                                            size="sm"
                                            color={staffInfo?.status === "active" ? "success" : "warning"}
                                        >
                                            {staffInfo?.status === "active" ? "Activo" : staffInfo?.status ?? "Inactivo"}
                                        </Badge>
                                    </div>
                                    <p className="flex gap-1 items-center text-xs sm:text-sm text-brand dark:text-brand-light my-0.5">
                                        <Briefcase className="size-3" /> {staffInfo?.jobPosition ?? "Sin cargo asignado"}
                                    </p>
                                    <p className="text-[10px] system-text-theme-light-gray mt-0.5 italic">
                                        ID: {staffInfo?.id}
                                    </p>
                                </div>
                            </div>

                            {/*  Volver */}
                            <div className="flex items-center gap-3 self-start md:self-center">

                                <Link href={ROUTES_LINKS.staff_route}>
                                    <Button
                                        variant="outline"
                                        typeButton="primary"
                                        size="sm"
                                        startIcon={<ArrowLeft className="size-4" />}
                                    >
                                        Regresar
                                    </Button>
                                </Link>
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

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <Label htmlFor="name">Nombre</Label>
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
                                        <Label htmlFor="staff-lastname">Apellidos</Label>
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

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <Label htmlFor="staff-job">Puesto de Trabajo</Label>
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
                                            disabled={true}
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
                                    <Label htmlFor="staff-headquarter">Asignar Sede</Label>
                                    <Select
                                        name="idHeadquarter"
                                        options={[]}
                                        placeholder="Sin sedes disponibles (seleccionar)"
                                        disabled={false}
                                    />
                                    <p className="mt-1 text-xs system-text-theme-light-gray">
                                        Sede principal asignada para turnos y horarios.
                                    </p>
                                </div>

                                {/* Rol en el sistema */}
                                <div>
                                    <Label htmlFor="staff-role">
                                        <span className="flex items-center gap-1.5">
                                            <Shield className="size-3.5 text-gray" />
                                            Rol en el Sistema
                                        </span>
                                    </Label>
                                    <Select
                                        name="role"
                                        options={ROLE_OPTIONS}
                                        defaultValue={staffInfo?.role ?? "employee"}
                                        placeholder="Seleccionar rol"
                                    />
                                </div>

                                {/* Permisos en el sistema */}
                                <div>
                                    <Label htmlFor="staff-permissions">Permisos Asignados</Label>
                                    <Select
                                        name="permissions"
                                        options={permissionOptions}
                                        defaultValue={staffInfo?.permissions?.[0] ?? ""}
                                        placeholder={
                                            permissionOptions.length > 0
                                                ? "Permisos actuales del colaborador"
                                                : "Sin permisos asignados"
                                        }
                                    />
                                    <p className="mt-1 text-xs system-text-theme-light-gray">
                                        Permisos de sistema asignados por el rol actual.
                                    </p>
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
                                    <Label htmlFor="staff-email">Correo Electrónico</Label>
                                    <Input
                                        id="staff-email"
                                        name="email"
                                        type="email"
                                        defaultValue={staffInfo?.email ?? ""}
                                        placeholder="correo@ejemplo.com"
                                    />
                                    <div className="mt-2.5">
                                        <Checkbox
                                            id="staff-email-verified"
                                            name="emailVerified"
                                            label="Correo Electrónico Verificado"
                                            defaultChecked={staffInfo?.emailVerified}
                                        />
                                    </div>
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
                                            name="phone"
                                            type="tel"
                                            defaultValue={staffInfo?.phone ?? ""}
                                            placeholder="+52 55 1234 5678"
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="staff-emergency">Contacto de Emergencia</Label>
                                        <Input
                                            id="staff-emergency"
                                            name="emergencyContact"
                                            defaultValue={staffInfo?.emergencyContact ?? ""}
                                            placeholder="Nombre y teléfono familiar"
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
                                    <Label htmlFor="staff-street">Calle y Número</Label>
                                    <Input
                                        id="staff-street"
                                        name="street"
                                        defaultValue={staffInfo?.street ?? ""}
                                        placeholder="Av. Principal #123, Col. Centro"
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <Label htmlFor="staff-city">Ciudad</Label>
                                        <Input
                                            id="staff-city"
                                            name="city"
                                            defaultValue={staffInfo?.city ?? ""}
                                            placeholder="Ciudad de México"
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="staff-state">Estado / Provincia</Label>
                                        <Input
                                            id="staff-state"
                                            name="state"
                                            defaultValue={staffInfo?.state ?? ""}
                                            placeholder="CDMX"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <Label htmlFor="staff-zip">Código Postal</Label>
                                        <Input
                                            id="staff-zip"
                                            name="zipCode"
                                            defaultValue={staffInfo?.zipCode ?? ""}
                                            placeholder="06000"
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="staff-country">País</Label>
                                        <Input
                                            id="staff-country"
                                            name="country"
                                            defaultValue={staffInfo?.country ?? ""}
                                            placeholder="México"
                                        />
                                    </div>
                                </div>
                            </section>


                        </div>

                        {/* Footer con botones de acción */}
                        <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray/10 dark:border-gray/20">
                            <Link href={ROUTES_LINKS.staff_route}>
                                <Button type="button" variant="outline" typeButton="secondary" size="md">
                                    Cancelar
                                </Button>
                            </Link>
                            <Button
                                type="submit"
                                variant="solid"
                                typeButton="primary"
                                size="md"
                                startIcon={<Save className="size-4" />}
                            >
                                Guardar Cambios
                            </Button>
                        </div>
                    </form>
                </Fallback >
            </div >
        </div >
    );
};

export default EditStaffView;
