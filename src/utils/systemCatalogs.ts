import type { Days, RoleSystem, SystemPermission } from "@/types/systemTypes";
import { ALL_WEEK_DAYS, PERMISSIONS_ADMIN, PERMISSIONS_EMPLOYEE, PERMISSIONS_RECEPTIONIST, STATUS_HEADQUARTER, STATUS_STAFF, TRANSLATE_DAYS } from "./constants";
import { Option } from "@/components/form/select/Select";

// PERMISOS
export const translatePermissionsCatalog = (permission: SystemPermission): string => {
    const translateSection = {
        dashboard: 'Dashboard',
        clients: 'Clientes',
        schedules: 'Citas',
        staff: 'Personal',
        headquarters: 'Sedes',
        services: 'Servicios',
    };

    const translateAction = {
        create: 'Crear',
        update: 'Actualizar datos de',
        read: 'Ver información',
        delete: 'Eliminar',
    };

    const [section, action] = permission.split(':');
    return `${translateAction[action as keyof typeof translateAction]} ${translateSection[section as keyof typeof translateSection]}`;
}

export const getPermissionsCatalog = (
    type: RoleSystem | 'custom' | 'current',
    currentPermissions?: SystemPermission[]
): { value: SystemPermission; label: string }[] => {
    if (!type || (type === 'current' && !currentPermissions)) {
        // type current requiere el catálogo de permisos actuales del usuario a editar
        return [];
    }

    const catalogs: Record<RoleSystem | 'custom' | 'current', SystemPermission[]> = {
        'administrator': [...PERMISSIONS_ADMIN],
        'employee': [...PERMISSIONS_EMPLOYEE],
        'receptionist': [...PERMISSIONS_RECEPTIONIST],
        '': [],
        'custom': [...PERMISSIONS_ADMIN],
        'current': currentPermissions ? [...currentPermissions] : []
    };

    return catalogs[type].map(p => ({
        value: p,
        label: translatePermissionsCatalog(p)
    }));
};

// DIAS DE HORARIOS

export const getScheduleDaysCatalog = (): Option[] => {
    const catalog = ALL_WEEK_DAYS.map(d => ({
        label: TRANSLATE_DAYS[d],
        value: d
    }));

    return catalog;
}

// ESTATUS HEADQUARTERS
export const translageStatusHeadquarters = {
    "active": 'Activo',      // Operando normalmente
    "inactive": 'Inactivo',    // Cerrada / Inactiva
    "maintenance": 'Matenimiento',
}
export const getStatusHeadquartersCatalog = (): Option[] => STATUS_HEADQUARTER.map(s => ({ value: s, label: translageStatusHeadquarters[s] }))

// ESTATUS STAFF
export const translateStatusStaff = {
    "active": 'Activo',
    "inactive": 'Inactivo temporalmente',
    "vacation": 'Vacaciones',
    "sick": 'Incapacidad médica',
    "leave": 'Permiso / Licencia',
    "dayOff": 'Día libre / Descanso',
    "training": 'En capacitación',
    "pending": 'Pendiente de alta / Onboarding',
    "suspended": 'Suspendido',
    "terminated": 'Baja definitiva',
};
export const getStatusStaffCatalog = (): Option[] => STATUS_STAFF.map(s => ({ value: s, label: translateStatusStaff[s] }))


// ZONAS HORARIAS (IANA)
export const getTimezonesCatalog = (): Option[] => {
    return [
        // México
        { value: "America/Mexico_City", label: "(UTC-06:00) Ciudad de México / Centro" },
        { value: "America/Monterrey", label: "(UTC-06:00) Monterrey" },
        { value: "America/Cancun", label: "(UTC-05:00) Cancún / Quintana Roo" },
        { value: "America/Mazatlan", label: "(UTC-07:00) Mazatlán / Pacífico" },
        { value: "America/Chihuahua", label: "(UTC-06:00) Chihuahua" },
        { value: "America/Hermosillo", label: "(UTC-07:00) Hermosillo / Sonora" },
        { value: "America/Tijuana", label: "(UTC-08:00) Tijuana / Baja California" },

        // Latinoamérica
        { value: "America/Guatemala", label: "(UTC-06:00) Guatemala / Centroamérica" },
        { value: "America/Costa_Rica", label: "(UTC-06:00) Costa Rica" },
        { value: "America/Bogota", label: "(UTC-05:00) Bogotá / Colombia" },
        { value: "America/Lima", label: "(UTC-05:00) Lima / Perú" },
        { value: "America/Panama", label: "(UTC-05:00) Panamá" },
        { value: "America/Caracas", label: "(UTC-04:00) Caracas / Venezuela" },
        { value: "America/Santiago", label: "(UTC-04:00) Santiago / Chile" },
        { value: "America/Argentina/Buenos_Aires", label: "(UTC-03:00) Buenos Aires / Argentina" },
        { value: "America/Sao_Paulo", label: "(UTC-03:00) São Paulo / Brasil" },

        // Estados Unidos y España
        { value: "America/New_York", label: "(UTC-05:00) Nueva York (EST)" },
        { value: "America/Chicago", label: "(UTC-06:00) Chicago (CST)" },
        { value: "America/Denver", label: "(UTC-07:00) Denver (MST)" },
        { value: "America/Los_Angeles", label: "(UTC-08:00) Los Ángeles (PST)" },
        { value: "Europe/Madrid", label: "(UTC+01:00) Madrid / España" },
    ];
};