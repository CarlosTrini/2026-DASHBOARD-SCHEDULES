import type { Days, RoleSystem, SystemPermission } from "@/types/systemTypes";
import { ALL_WEEK_DAYS, PERMISSIONS_ADMIN, PERMISSIONS_EMPLOYEE, PERMISSIONS_RECEPTIONIST, TRANSLATE_DAYS } from "./constants";

// PERMISOS
export const translatePermissionsCatalog = (permission: SystemPermission): string => {
    const translateSection = {
        dashboard: 'Dashboard',
        clients: 'Clientes',
        schedules: 'Citas',
        staff: 'Personal',
        headquarters: 'Sedes',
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

export const getScheduleDaysCatalog = () => {
    const catalog = ALL_WEEK_DAYS.map(d => ({
        label: TRANSLATE_DAYS[d],
        value: d
    }));

    return catalog;
}