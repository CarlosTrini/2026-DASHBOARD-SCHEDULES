'use client';

import type { ProfileResponse } from "@/types/apiTypes";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import { ROLE_CATALOG, translateEffectiveStaffStatus } from "@/utils/systemCatalogs";
import {
    Briefcase,
    Building2,
    CheckCheck,
    Hash,
    Lock,
    MailCheck,
    MailWarning,
    MapPin,
    Shield,
} from "lucide-react";

interface Props {
    profile: ProfileResponse;
    currentHeadquarterName?: string;
}

const ProfileSidebar = ({ profile, currentHeadquarterName }: Props) => {
    const roleLabel =
        ROLE_CATALOG.find((item) => item.value === profile.role)?.label || profile.role;
    const effectiveStatus = profile.effectiveStatus || profile.status;
    const statusLabel = translateEffectiveStaffStatus[effectiveStatus] || profile.status;
    const activeHqLabel =
        currentHeadquarterName || profile.headquartersNames[0] || "Sin sede asignada";

    return (
        <aside className="lg:col-span-4 lg:sticky lg:top-4 space-y-6">
            <section className="p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark shadow-theme-xs space-y-5">
                <div className="flex items-center gap-2.5 pb-3 border-b border-gray/10 dark:border-gray/20">
                    <div className="p-2 rounded-xl bg-blue-light/80 text-light">
                        <Building2 className="size-5" />
                    </div>
                    <div>
                        <h3 className="text-base font-semibold text-gray-dark dark:text-light-accent">
                            Información Laboral
                        </h3>
                        <p className="text-xs system-text-theme-light-gray flex items-center gap-1">
                            <Lock className="size-3 shrink-0" />
                            Gestionada por tu organización (solo lectura)
                        </p>
                    </div>
                </div>

                <div className="space-y-4">
                    {/* Organización */}
                    <div>
                        <Label htmlFor="profile-org">
                            <span className="flex items-center gap-1.5">
                                <Building2 className="size-3.5 text-gray" />
                                Organización
                            </span>
                        </Label>
                        <Input
                            id="profile-org"
                            value={profile.organizationName}
                            disabled
                            readOnly
                        />
                    </div>

                    {/* Sede activa y sedes asignadas */}
                    <div>
                        <Label htmlFor="profile-hq">
                            <span className="flex items-center gap-1.5">
                                <MapPin className="size-3.5 text-gray" />
                                Sede activa
                            </span>
                        </Label>
                        <Input
                            id="profile-hq"
                            value={activeHqLabel}
                            disabled
                            readOnly
                        />
                        {profile.headquartersNames.length > 1 && (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                                {profile.headquartersNames.map((hqName) => (
                                    <span
                                        key={hqName}
                                        className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-gray/10 dark:bg-gray/20 system-text-theme-muted"
                                    >
                                        {hqName}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Puesto */}
                    <div>
                        <Label htmlFor="profile-job">
                            <span className="flex items-center gap-1.5">
                                <Briefcase className="size-3.5 text-gray" />
                                Puesto de Trabajo
                            </span>
                        </Label>
                        <Input
                            id="profile-job"
                            value={profile.jobPosition || "Sin cargo asignado"}
                            disabled
                            readOnly
                        />
                    </div>

                    {/* Rol */}
                    <div>
                        <Label htmlFor="profile-role">
                            <span className="flex items-center gap-1.5">
                                <Shield className="size-3.5 text-gray" />
                                Rol en el Sistema
                            </span>
                        </Label>
                        <Input
                            id="profile-role"
                            value={roleLabel}
                            disabled
                            readOnly
                        />
                    </div>

                    {/* Estatus */}
                    <div>
                        <Label htmlFor="profile-status">
                            <span className="flex items-center gap-1.5">
                                <Hash className="size-3.5 text-gray" />
                                Estatus
                            </span>
                        </Label>
                        <Input
                            id="profile-status"
                            value={statusLabel}
                            disabled
                            readOnly
                        />
                    </div>

                    {/* Estado de verificación de correo */}
                    <div>
                        <Label htmlFor="profile-email-verified">
                            <span className="flex items-center gap-1.5">
                                <MailCheck className="size-3.5 text-gray" />
                                Verificación de Correo
                            </span>
                        </Label>
                        <div
                            id="profile-email-verified"
                            className="flex items-center justify-between gap-2 min-h-11 px-3.5 py-2 rounded-lg border border-gray-light/80 dark:border-gray/25 bg-light/70 dark:bg-gray-dark/60"
                        >
                            {profile.emailVerified ? (
                                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-success">
                                    <CheckCheck className="size-4 shrink-0" />
                                    Email verificado
                                </span>
                            ) : (
                                <>
                                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-warning">
                                        <MailWarning className="size-4 shrink-0" />
                                        Sin verificar
                                    </span>
                                    <Button
                                        type="button"
                                        size="xs"
                                        variant="outline"
                                        typeButton="primary"
                                    >
                                        Verificar
                                    </Button>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </section>
        </aside>
    );
};

export default ProfileSidebar;
