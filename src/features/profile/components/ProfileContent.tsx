'use client';

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
    Briefcase,
    Building,
    CheckCheck,
    EyeClosedIcon,
    EyeIcon,
    Globe,
    Hash,
    KeyRound,
    Loader2,
    Mail,
    MailWarning,
    Map,
    MapPin,
    Pencil,
    Phone,
    RotateCcw,
    Save,
    User,
    UserRound,
} from "lucide-react";

import { ProfileActionService } from "../services";
import type { UpdateProfilePayload } from "@/types/apiTypes";
import {
    UpdateProfileData,
    UpdateProfileDefault,
    UpdateProfileSchema,
} from "../schemas/UpdateProfileSchema";
import ProfileSidebar from "./ProfileSidebar";
import ProfileSkeleton from "./ProfileSkeleton";
import Fallback from "@/components/fallbackQuery/Fallback";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Select from "@/components/form/select/Select";
import ErrorMsgInput from "@/components/form/ErrorMsgInput";
import Button from "@/components/ui/button/Button";
import Badge from "@/components/ui/badge/Badge";
import Alert from "@/components/ui/alert/Alert";
import AvatarSystem from "@/components/shared/AvatarSystem";
import { useUserStore } from "@/store/useUserStore";
import { useHeadquarterStore } from "@/store/useHeadquarterStore";
import {
    COUNTRY_CODE_CATALOG,
    translateEffectiveStaffStatus,
} from "@/utils/systemCatalogs";

const ProfileContent = () => {
    // STATES
    const [showPassword, setShowPassword] = useState(false);

    // STORES
    const { userInfo, setUserInfo } = useUserStore();
    const { currentHeadquarter } = useHeadquarterStore();
    const queryClient = useQueryClient();

    // QUERIES
    const {
        data: profileInfo,
        isLoading,
        isError,
        error,
        refetch,
    } = useQuery({
        queryKey: ["profile-view-data", userInfo?.id],
        queryFn: () => ProfileActionService.getMyProfile(userInfo?.id || ""),
        enabled: Boolean(userInfo?.id),
    });

    // MUTATIONS
    const {
        mutate: handleUpdateProfile,
        isPending: isPendingUpdate,
        isSuccess: isSuccessUpdate,
        isError: isErrorUpdate,
        error: errorUpdate,
    } = useMutation({
        mutationKey: ["profile-update-view", userInfo?.id],
        mutationFn: (data: UpdateProfilePayload) => ProfileActionService.updateMyProfile(data),
        onSuccess: (updatedProfile) => {
            // Sincroniza los cambios visibles del header/dropdown en el store de sesión
            if (userInfo) {
                setUserInfo({
                    ...userInfo,
                    name: updatedProfile.name,
                    lastName: updatedProfile.lastName,
                    email: updatedProfile.email,
                });
            }
            queryClient.invalidateQueries({ queryKey: ["profile-view-data", userInfo?.id] });
            queryClient.invalidateQueries({ queryKey: ["staff-table"] });
        },
        onError: (err) => {
            console.error("ERROR AL ACTUALIZAR PERFIL ==>", err);
        },
    });

    // HOOK FORM - ZOD
    const {
        handleSubmit,
        register,
        reset,
        setValue,
        watch,
        formState: { errors, isDirty },
    } = useForm<UpdateProfileData>({
        resolver: zodResolver(UpdateProfileSchema),
        defaultValues: UpdateProfileDefault,
    });

    // Mapea ProfileResponse -> UpdateProfileData completo (descartando solo los campos auxiliares de UI)
    const mapProfileToFormValues = (profile: NonNullable<typeof profileInfo>): UpdateProfileData => {
        const {
            organizationName: _orgName,
            headquartersNames: _hqNames,
            effectiveStatus: _effStatus,
            currentTimeOff: _timeOff,
            password: _pwd,
            ...fullStaffData
        } = profile;

        return {
            ...fullStaffData,
            password: "",
            confirmPassword: "",
            image: fullStaffData.image || "",
            emergencyContactName: fullStaffData.emergencyContactName || "",
            emergencyContactPhone: fullStaffData.emergencyContactPhone || "",
            countryCode: fullStaffData.countryCode || "MX",
        };
    };

    // Sincroniza el formulario con toda la data del perfil al cargar
    useEffect(() => {
        if (!profileInfo) return;
        reset(mapProfileToFormValues(profileInfo));
    }, [profileInfo, reset]);

    const watchedName = watch("name");
    const watchedLastName = watch("lastName");
    const watchedCountryCode = watch("countryCode");

    const displayFullName = `${watchedName || ""} ${watchedLastName || ""}`.trim();
    const displayEffectiveStatus =
        profileInfo?.effectiveStatus || profileInfo?.status || "active";

    // FUNCTIONS
    const onSubmit = (data: UpdateProfileData) => {
        const { confirmPassword: _confirmPwd, ...staffPayload } = data;
        handleUpdateProfile({
            ...staffPayload,
            password: staffPayload.password?.trim() || undefined,
        });
    };

    const handleResetForm = () => {
        if (!profileInfo) return;
        reset(mapProfileToFormValues(profileInfo));
    };

    // RENDER PRINCIPAL
    return (
        <>
            <Fallback
                id="profile-view-fallback"
                isLoading={isLoading}
                isError={isError}
                data={profileInfo}
                errorMsg={error?.message}
                customLoader={<ProfileSkeleton />}
                onRetry={() => refetch()}
            >
                {profileInfo && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pb-12">
                        {/* CONTENIDO PRINCIPAL (Un solo formulario con toda la data editable) */}
                        <form
                            onSubmit={handleSubmit(onSubmit)}
                            className="lg:col-span-8 space-y-6"
                        >
                            {/* Header centrado con foto de perfil, lápiz mock y detalles clave */}
                            <section className="p-6 rounded-2xl system-generic-border system-bg-theme-light-dark shadow-theme-xs flex flex-col items-center text-center">
                                <div className="relative inline-flex">
                                    <div className="rounded-full ring-4 ring-brand/15 dark:ring-brand/25">
                                        <AvatarSystem
                                            image={profileInfo.image}
                                            text={displayFullName || "Usuario"}
                                            size="xxlarge"
                                        />
                                    </div>
                                    {/* Botón mock para editar foto de perfil */}
                                    <button
                                        type="button"
                                        aria-label="Editar foto de perfil"
                                        title="Cambiar foto de perfil"
                                        className="absolute bottom-0 right-0 flex size-8 items-center justify-center rounded-full bg-brand text-light shadow-theme-sm ring-2 ring-light dark:ring-gray-dark hover:bg-brand-dark transition-colors cursor-pointer"
                                    >
                                        <Pencil className="size-3.5" />
                                    </button>
                                </div>

                                <h2 className="mt-4 text-lg sm:text-xl font-bold text-gray-dark dark:text-light-accent">
                                    {displayFullName || "Mi Perfil"}
                                </h2>

                                <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs sm:text-sm system-text-theme-light-gray">
                                    <Briefcase className="size-3.5 text-brand" />
                                    {profileInfo.jobPosition || "Sin cargo asignado"}
                                </p>

                                {/* Detalles compactos: estatus y verificación de correo */}
                                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                                    <Badge
                                        size="sm"
                                        variant="light"
                                        color={displayEffectiveStatus === "active" ? "success" : "warning"}
                                    >
                                        {translateEffectiveStaffStatus[displayEffectiveStatus]}
                                    </Badge>

                                    {profileInfo.emailVerified ? (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-success/10 text-success">
                                            <CheckCheck className="size-3.5" />
                                            Email verificado
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full text-xs font-medium bg-warning/10 text-warning">
                                            <MailWarning className="size-3.5" />
                                            Correo no verificado
                                            <button
                                                type="button"
                                                className="font-semibold underline underline-offset-2 text-brand dark:text-brand-light hover:opacity-80 cursor-pointer"
                                            >
                                                Verificar
                                            </button>
                                        </span>
                                    )}
                                </div>
                            </section>

                            {/* 1. DATOS PERSONALES Y CONTACTO */}
                            <section className="p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark shadow-theme-xs space-y-5">
                                <div className="flex items-center gap-2.5 pb-3 border-b border-gray/10 dark:border-gray/20">
                                    <div className="p-2 rounded-xl bg-brand/80 text-light">
                                        <User className="size-5" />
                                    </div>
                                    <div>
                                        <h3 className="text-base font-semibold text-gray-dark dark:text-light-accent">
                                            Datos Personales y Contacto
                                        </h3>
                                        <p className="text-xs system-text-theme-light-gray">
                                            Información básica de tu cuenta y vías de contacto
                                        </p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <Label htmlFor="profile-name">
                                            <span className="flex items-center gap-1.5">
                                                <User className="size-3.5 text-gray" />
                                                Nombre
                                            </span>
                                        </Label>
                                        <Input
                                            id="profile-name"
                                            placeholder="Ej. Carlos"
                                            {...register("name")}
                                            error={!!errors.name}
                                        />
                                        {errors.name?.message && (
                                            <ErrorMsgInput message={errors.name.message} />
                                        )}
                                    </div>

                                    <div>
                                        <Label htmlFor="profile-lastname">
                                            <span className="flex items-center gap-1.5">
                                                <UserRound className="size-3.5 text-gray" />
                                                Apellidos
                                            </span>
                                        </Label>
                                        <Input
                                            id="profile-lastname"
                                            placeholder="Ej. Mendoza"
                                            {...register("lastName")}
                                            error={!!errors.lastName}
                                        />
                                        {errors.lastName?.message && (
                                            <ErrorMsgInput message={errors.lastName.message} />
                                        )}
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <Label htmlFor="profile-email">
                                            <span className="flex items-center gap-1.5">
                                                <Mail className="size-3.5 text-gray" />
                                                Correo Electrónico
                                            </span>
                                        </Label>
                                        <Input
                                            id="profile-email"
                                            type="email"
                                            placeholder="correo@ejemplo.com"
                                            {...register("email")}
                                            error={!!errors.email}
                                        />
                                        {errors.email?.message && (
                                            <ErrorMsgInput message={errors.email.message} />
                                        )}
                                    </div>

                                    <div>
                                        <Label htmlFor="profile-phone">
                                            <span className="flex items-center gap-1.5">
                                                <Phone className="size-3.5 text-gray" />
                                                Teléfono
                                            </span>
                                        </Label>
                                        <Input
                                            id="profile-phone"
                                            type="tel"
                                            placeholder="55 1234 5678"
                                            {...register("phone")}
                                            error={!!errors.phone}
                                        />
                                        {errors.phone?.message && (
                                            <ErrorMsgInput message={errors.phone.message} />
                                        )}
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-gray/10 dark:border-gray/20">
                                    <div>
                                        <Label htmlFor="profile-emergency-name">
                                            <span className="flex items-center gap-1.5">
                                                <User className="size-3.5 text-error" />
                                                Contacto de Emergencia (Opcional)
                                            </span>
                                        </Label>
                                        <Input
                                            id="profile-emergency-name"
                                            placeholder="Nombre del contacto"
                                            {...register("emergencyContactName")}
                                        />
                                    </div>

                                    <div>
                                        <Label htmlFor="profile-emergency-phone">
                                            <span className="flex items-center gap-1.5">
                                                <Phone className="size-3.5 text-error" />
                                                Teléfono de Emergencia (Opcional)
                                            </span>
                                        </Label>
                                        <Input
                                            id="profile-emergency-phone"
                                            type="tel"
                                            placeholder="55 9988 7766"
                                            {...register("emergencyContactPhone")}
                                        />
                                    </div>
                                </div>
                            </section>

                            {/* 2. RESIDENCIA */}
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
                                            Domicilio particular registrado
                                        </p>
                                    </div>
                                </div>

                                <div>
                                    <Label htmlFor="profile-street">
                                        <span className="flex items-center gap-1.5">
                                            <MapPin className="size-3.5 text-gray" />
                                            Calle y Número
                                        </span>
                                    </Label>
                                    <Input
                                        id="profile-street"
                                        placeholder="Av. Principal #123"
                                        {...register("street")}
                                        error={!!errors.street}
                                    />
                                    {errors.street?.message && (
                                        <ErrorMsgInput message={errors.street.message} />
                                    )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <Label htmlFor="profile-city">
                                            <span className="flex items-center gap-1.5">
                                                <Building className="size-3.5 text-gray" />
                                                Ciudad
                                            </span>
                                        </Label>
                                        <Input
                                            id="profile-city"
                                            placeholder="Ciudad de México"
                                            {...register("city")}
                                            error={!!errors.city}
                                        />
                                        {errors.city?.message && (
                                            <ErrorMsgInput message={errors.city.message} />
                                        )}
                                    </div>

                                    <div>
                                        <Label htmlFor="profile-state">
                                            <span className="flex items-center gap-1.5">
                                                <Map className="size-3.5 text-gray" />
                                                Estado / Provincia
                                            </span>
                                        </Label>
                                        <Input
                                            id="profile-state"
                                            placeholder="CDMX"
                                            {...register("state")}
                                            error={!!errors.state}
                                        />
                                        {errors.state?.message && (
                                            <ErrorMsgInput message={errors.state.message} />
                                        )}
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <Label htmlFor="profile-zip">
                                            <span className="flex items-center gap-1.5">
                                                <Hash className="size-3.5 text-gray" />
                                                Código Postal
                                            </span>
                                        </Label>
                                        <Input
                                            id="profile-zip"
                                            placeholder="06000"
                                            {...register("zipCode")}
                                            error={!!errors.zipCode}
                                        />
                                        {errors.zipCode?.message && (
                                            <ErrorMsgInput message={errors.zipCode.message} />
                                        )}
                                    </div>

                                    <div>
                                        <Label htmlFor="profile-country">
                                            <span className="flex items-center gap-1.5">
                                                <Globe className="size-3.5 text-gray" />
                                                País
                                            </span>
                                        </Label>
                                        <Select
                                            id="profile-country"
                                            options={COUNTRY_CODE_CATALOG}
                                            placeholder="Seleccionar país"
                                            value={watchedCountryCode || "MX"}
                                            onChange={(e) =>
                                                setValue("countryCode", e.target.value, {
                                                    shouldValidate: true,
                                                    shouldDirty: true,
                                                })
                                            }
                                        />
                                        {errors.countryCode?.message && (
                                            <ErrorMsgInput message={errors.countryCode.message} />
                                        )}
                                    </div>
                                </div>
                            </section>

                            {/* 3. SEGURIDAD Y CONTRASEÑA (Opcional dentro del mismo submit) */}
                            <section className="p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark shadow-theme-xs space-y-5">
                                <div className="flex items-center justify-between gap-3 pb-3 border-b border-gray/10 dark:border-gray/20">
                                    <div className="flex items-center gap-2.5">
                                        <div className="p-2 rounded-xl bg-warning/85 text-light">
                                            <KeyRound className="size-5" />
                                        </div>
                                        <div>
                                            <h3 className="text-base font-semibold text-gray-dark dark:text-light-accent">
                                                Seguridad y Contraseña
                                            </h3>
                                            <p className="text-xs system-text-theme-light-gray">
                                                Déjalo vacío si no deseas cambiar tu contraseña actual
                                            </p>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        className="inline-flex items-center gap-1.5 text-xs font-medium text-gray hover:text-brand dark:text-gray-light dark:hover:text-brand-light transition-colors cursor-pointer shrink-0"
                                    >
                                        {showPassword ? (
                                            <>
                                                <EyeIcon className="size-4 text-brand" />
                                                Ocultar
                                            </>
                                        ) : (
                                            <>
                                                <EyeClosedIcon className="size-4" />
                                                Mostrar
                                            </>
                                        )}
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <Label htmlFor="profile-password">
                                            <span className="flex items-center gap-1.5">
                                                <KeyRound className="size-3.5 text-gray" />
                                                Nueva Contraseña (Opcional)
                                            </span>
                                        </Label>
                                        <Input
                                            id="profile-password"
                                            type={showPassword ? "text" : "password"}
                                            placeholder="Mínimo 8 caracteres"
                                            autoComplete="new-password"
                                            {...register("password")}
                                            error={!!errors.password}
                                        />
                                        {errors.password?.message && (
                                            <ErrorMsgInput message={errors.password.message} />
                                        )}
                                    </div>

                                    <div>
                                        <Label htmlFor="profile-confirm-password">
                                            <span className="flex items-center gap-1.5">
                                                <KeyRound className="size-3.5 text-gray" />
                                                Confirmar Contraseña
                                            </span>
                                        </Label>
                                        <Input
                                            id="profile-confirm-password"
                                            type={showPassword ? "text" : "password"}
                                            placeholder="Repite la nueva contraseña"
                                            autoComplete="new-password"
                                            {...register("confirmPassword")}
                                            error={!!errors.confirmPassword}
                                        />
                                        {errors.confirmPassword?.message && (
                                            <ErrorMsgInput message={errors.confirmPassword.message} />
                                        )}
                                    </div>
                                </div>
                            </section>

                            {/* Footer de acciones único */}
                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray/10 dark:border-gray/20">
                                <Button
                                    type="button"
                                    variant="outline"
                                    typeButton="secondary"
                                    size="sm"
                                    disabled={!isDirty || isPendingUpdate}
                                    onClick={handleResetForm}
                                    startIcon={<RotateCcw className="size-4" />}
                                >
                                    Restablecer
                                </Button>
                                <Button
                                    type="submit"
                                    variant="solid"
                                    typeButton="primary"
                                    size="sm"
                                    disabled={!isDirty || isPendingUpdate}
                                    startIcon={
                                        isPendingUpdate ? (
                                            <Loader2 className="size-4 animate-spin" />
                                        ) : (
                                            <Save className="size-4" />
                                        )
                                    }
                                >
                                    Guardar Cambios
                                </Button>
                            </div>
                        </form>

                        {/* SIDEBAR DERECHO (Solo lectura / disabled) */}
                        <ProfileSidebar
                            profile={profileInfo}
                            currentHeadquarterName={currentHeadquarter?.name}
                        />
                    </div>
                )}
            </Fallback>

            {/* ALERTS DE ERROR O ÉXITO */}
            {isErrorUpdate && (
                <Alert
                    title="¡Ups!"
                    message={errorUpdate?.message || "No se pudo actualizar tu perfil"}
                    variant="error"
                    timer={2500}
                    position="bottom-right"
                />
            )}
            {isSuccessUpdate && (
                <Alert
                    title="¡Listo!"
                    message="Tu perfil se ha actualizado correctamente"
                    variant="success"
                    timer={2500}
                    position="bottom-right"
                />
            )}
        </>
    );
};

export default ProfileContent;
