import type {
    DashboardPeriodPreset,
    EffectiveStaffStatus,
    PaymentKind,
    PaymentMethod,
    RoleSystem,
    StatusStaff,
    SystemPermission,
    TimeOffType,
} from "@/types/systemTypes";
import {
    ALL_WEEK_DAYS,
    PERMISSIONS_ADMIN,
    PERMISSIONS_EMPLOYEE,
    PERMISSIONS_RECEPTIONIST,
    STATUS_CLIENT,
    STATUS_HEADQUARTER,
    STATUS_STAFF,
    TIME_OFF_TYPE,
    TRANSLATE_DAYS,
} from "./constants";
import { Option } from "@/components/form/select/Select";

// PERMISOS
export const translatePermissionsCatalog = (permission: SystemPermission): string => {
    const translateSection = {
        dashboard: "Dashboard",
        clients: "Clientes",
        appointments: "Citas",
        staff: "Personal",
        headquarters: "Sedes",
        services: "Servicios",
    };

    const translateAction = {
        create: "Crear",
        update: "Actualizar datos de",
        read: "Ver información",
        delete: "Eliminar",
    };

    const [section, action] = permission.split(":");
    return `${translateAction[action as keyof typeof translateAction]} ${translateSection[section as keyof typeof translateSection]}`;
};

export const getPermissionsCatalog = (
    type: RoleSystem | "custom" | "current" | "",
    currentPermissions?: SystemPermission[]
): { value: SystemPermission; label: string }[] => {
    if (!type || (type === "current" && !currentPermissions)) {
        return [];
    }

    const catalogs: Record<RoleSystem | "custom" | "current", SystemPermission[]> = {
        administrator: [...PERMISSIONS_ADMIN],
        employee: [...PERMISSIONS_EMPLOYEE],
        receptionist: [...PERMISSIONS_RECEPTIONIST],
        custom: [...PERMISSIONS_ADMIN],
        current: currentPermissions ? [...currentPermissions] : [],
    };

    return catalogs[type].map((p) => ({
        value: p,
        label: translatePermissionsCatalog(p),
    }));
};

// DÍAS DE HORARIOS
export const getScheduleDaysCatalog = (): Option[] => {
    return ALL_WEEK_DAYS.map((d) => ({
        label: TRANSLATE_DAYS[d],
        value: d,
    }));
};

// ESTATUS HEADQUARTERS
export const translageStatusHeadquarters = {
    active: "Activo",
    inactive: "Inactivo",
    maintenance: "Mantenimiento",
};
export const getStatusHeadquartersCatalog = (): Option[] =>
    STATUS_HEADQUARTER.map((s) => ({ value: s, label: translageStatusHeadquarters[s] }));

// ESTATUS CONTRACTUAL STAFF (tabla staff.status)
export const translateStatusStaff: Record<StatusStaff, string> = {
    pending: "Pendiente de alta / Onboarding",
    active: "Activo",
    inactive: "Inactivo temporalmente",
    suspended: "Suspendido",
    terminated: "Baja definitiva",
};
export const getStatusStaffCatalog = (): Option[] =>
    STATUS_STAFF.map((s) => ({ value: s, label: translateStatusStaff[s] }));

// AUSENCIAS TEMPORALES STAFF (tabla staff_time_off.type)
export const translateTimeOffType: Record<TimeOffType, string> = {
    vacation: "Vacaciones",
    sick: "Incapacidad médica",
    leave: "Permiso / Licencia",
    day_off: "Día libre / Descanso",
    training: "En capacitación",
    other: "Otra ausencia",
};
export const getTimeOffTypeCatalog = (): Option[] =>
    TIME_OFF_TYPE.map((t) => ({ value: t, label: translateTimeOffType[t] }));

// ESTATUS EFECTIVO STAFF (vista v_staff_current_status = estado laboral o ausencia vigente)
export const translateEffectiveStaffStatus: Record<EffectiveStaffStatus, string> = {
    ...translateStatusStaff,
    ...translateTimeOffType,
};

// ESTATUS CLIENTES
export const translateStatusClient = {
    active: "Activo",
    inactive: "Inactivo",
    blocked: "Bloqueado",
};
export const getStatusClientCatalog = (): Option[] =>
    STATUS_CLIENT.map((s) => ({ value: s, label: translateStatusClient[s] }));

// ESTATUS Y CATÁLOGOS DE CITAS (APPOINTMENTS)
export const translateStatusAppointment = {
    pending: "Pendiente",
    confirmed: "Confirmada",
    in_progress: "En curso",
    completed: "Completada",
    cancelled: "Cancelada",
    no_show: "No asistió",
    rescheduled: "Reagendada",
} as const;

export const translateAppointmentSource = {
    admin: "Panel admin",
    web: "Web",
    whatsapp: "WhatsApp",
    phone: "Teléfono",
    walk_in: "Presencial",
} as const;

export const translatePaymentStatus = {
    pending: "Pendiente",
    paid: "Pagado",
    partial: "Parcial",
    refunded: "Reembolsado",
} as const;

export const translatePaymentKind: Record<PaymentKind, string> = {
    payment: "Pago",
    refund: "Reembolso",
};

export const translatePaymentMethod: Record<PaymentMethod, string> = {
    cash: "Efectivo",
    card: "Tarjeta",
    transfer: "Transferencia",
    other: "Otro",
};

// ============================================== CATÁLOGOS PARA SELECTS
export const ROLE_CATALOG: Option[] = [
    { value: "administrator", label: "Administrador" },
    { value: "employee", label: "Empleado" },
    { value: "receptionist", label: "Recepcionista" },
];

export const STATUS_CATALOG: Option[] = [...STATUS_STAFF].map((s) => ({
    value: s,
    label: translateStatusStaff[s],
}));

export const STATUS_HEADQUARTER_CATALOG: Option[] = [
    { value: "active", label: "Activa" },
    { value: "inactive", label: "Inactiva" },
    { value: "maintenance", label: "En mantenimiento" },
];

export const STATUS_CLIENT_CATALOG: Option[] = [
    { value: "active", label: "Activo" },
    { value: "inactive", label: "Inactivo" },
    { value: "blocked", label: "Bloqueado" },
];

export const STATUS_APPOINTMENT_CATALOG: Option[] = [
    { value: "pending", label: "Pendiente" },
    { value: "confirmed", label: "Confirmada" },
    { value: "in_progress", label: "En curso" },
    { value: "completed", label: "Completada" },
    { value: "cancelled", label: "Cancelada" },
    { value: "no_show", label: "No asistió" },
    { value: "rescheduled", label: "Reagendada" },
];

export const APPOINTMENT_SOURCE_CATALOG: Option[] = [
    { value: "admin", label: "Panel administrativo" },
    { value: "whatsapp", label: "WhatsApp" },
    { value: "web", label: "Reserva web" },
    { value: "phone", label: "Teléfono" },
    { value: "walk_in", label: "Presencial (Walk-in)" },
];

export const PAYMENT_STATUS_CATALOG: Option[] = [
    { value: "pending", label: "Pendiente" },
    { value: "paid", label: "Pagado" },
    { value: "partial", label: "Anticipo / Parcial" },
    { value: "refunded", label: "Reembolsado" },
];

export const PAYMENT_KIND_CATALOG: Option[] = [
    { value: "payment", label: "Cobro / Anticipo" },
    { value: "refund", label: "Reembolso" },
];

export const PAYMENT_METHOD_CATALOG: Option[] = [
    { value: "cash", label: "Efectivo" },
    { value: "card", label: "Tarjeta" },
    { value: "transfer", label: "Transferencia" },
    { value: "other", label: "Otro" },
];

// PAÍSES ISO-3166-1 alpha-2
export const COUNTRY_CODE_CATALOG: Option[] = [
    { value: "MX", label: "México (MX)" },
    { value: "CO", label: "Colombia (CO)" },
    { value: "AR", label: "Argentina (AR)" },
    { value: "CL", label: "Chile (CL)" },
    { value: "PE", label: "Perú (PE)" },
    { value: "ES", label: "España (ES)" },
    { value: "US", label: "Estados Unidos (US)" },
    { value: "GT", label: "Guatemala (GT)" },
    { value: "CR", label: "Costa Rica (CR)" },
    { value: "PA", label: "Panamá (PA)" },
];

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

// PARA EL FILTRO DE PERIODOS EN EL DASHBOARD
export const PERIOD_DASHBOARD_CATALOG: Array<{ value: DashboardPeriodPreset; label: string }> = [
    { value: "today", label: "Hoy" },
    { value: "week", label: "Semana actual" },
    { value: "month", label: "Mes actual" },
    { value: "year", label: "Año actual" },
    { value: "custom", label: "Rango personalizado" },
];
