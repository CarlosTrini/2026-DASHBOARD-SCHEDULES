import type { Days, StatusClient, SystemPermission } from "@/types/systemTypes";

export const PREFIX_PATH_ADMIN = "/admin";
export const PREFIX_PATH_AUTH = "/auth";

// ============================================== CONSTANTES QUE SIRVEN PARA TYPES
export const ORGANIZATION_STATUS = [
    "trial",       // Periodo de prueba
    "active",      // Suscripción activa
    "suspended",   // Suspendida
    "cancelled",   // Cancelada
] as const;

// Estado contractual / laboral del colaborador (tabla staff.status)
export const STATUS_STAFF = [
    "pending",     // Pendiente de alta / Onboarding
    "active",      // Activo / Laborando
    "inactive",    // Inactivo temporalmente
    "suspended",   // Suspendido
    "terminated",  // Baja definitiva
] as const;

// Ausencias temporales con rango de fechas (tabla staff_time_off.type)
export const TIME_OFF_TYPE = [
    "vacation",    // Vacaciones
    "sick",        // Incapacidad médica
    "leave",       // Permiso / Licencia
    "day_off",     // Día libre / Descanso
    "training",    // En capacitación
    "other",       // Otro motivo
] as const;

export const STATUS_HEADQUARTER = [
    "active",      // Operando normalmente
    "inactive",    // Cerrada / Inactiva
    "maintenance", // En mantenimiento / Remodelación
] as const;

export const STATUS_CLIENT = [
    "active",      // Cliente activo
    "inactive",    // Cliente inactivo
    "blocked",     // Cliente bloqueado (no-shows, etc.)
] as const;

export const STATUS_APPOINTMENT = [
    "pending",
    "confirmed",
    "in_progress",
    "completed",
    "cancelled",
    "no_show",
    "rescheduled",
] as const;

export const APPOINTMENT_SOURCE = [
    "admin",
    "web",
    "whatsapp",
    "phone",
    "walk_in",
] as const;

export const PAYMENT_STATUS_APPOINTMENT = [
    "pending",
    "paid",
    "partial",
    "refunded",
] as const;

export const PAYMENT_KIND = [
    "payment",
    "refund",
] as const;

export const PAYMENT_METHOD = [
    "cash",
    "card",
    "transfer",
    "other",
] as const;

export const ROLE_SYSTEM = [
    "administrator",
    "employee",
    "receptionist",
] as const;

export const SYSTEM_PERMISSIONS = [
    //DASBOARD
    'dashboard:read',

    // Clientes / Pacientes
    'clients:read',
    'clients:create',
    'clients:update',
    'clients:delete',

    // Citas / Agenda
    'appointments:read',
    'appointments:create',
    'appointments:update',
    'appointments:delete',

    // Personal / Staff
    'staff:read',
    'staff:create',
    'staff:update',
    'staff:delete',

    // sedes
    'headquarters:read',
    'headquarters:create',
    'headquarters:update',
    'headquarters:delete',

    // srevicios
    'services:read',
    'services:create',
    'services:update',
    'services:delete',
] as const;



// ============================================== PERMISOS DEFAULT POR ROL  y CONSTANTES SIMPLES
export const DEFAULT_HERO_IMAGE = "/images/default-headquarter.webp";
export const PERMISSIONS_ADMIN: SystemPermission[] = [...SYSTEM_PERMISSIONS];
export const PERMISSIONS_EMPLOYEE: SystemPermission[] = [
    // Clientes / Pacientes
    'clients:read',
    'clients:create',
    'clients:update',
    'clients:delete',

    // Citas / Agenda
    'appointments:read',
    'appointments:create',
    'appointments:update',
    'appointments:delete',

    // sedes
    'headquarters:read',
];
export const PERMISSIONS_RECEPTIONIST: SystemPermission[] = [
    // Clientes / Pacientes
    'clients:read',
    'clients:create',
    'clients:update',
    'clients:delete',

    // Citas / Agenda
    'appointments:read',
    'appointments:create',
    'appointments:update',
    'appointments:delete',

    // sedes
    'headquarters:read',
];

export const STATUS_BADGE_COLOR: Record<StatusClient, "success" | "warning" | "error"> = {
    active: "success",
    inactive: "warning",
    blocked: "error",
};


export const ROUTES_LINKS = {
    // RUTA BASE
    base_route: '/',
    // AUTH
    signin_route: `${PREFIX_PATH_AUTH}/signin`,
    signup_route: `${PREFIX_PATH_AUTH}/signup`,
    // PANEL ADMIN
    overlay_route: `${PREFIX_PATH_ADMIN}/overlay`,
    admin_route: `${PREFIX_PATH_ADMIN}`,
    headquarters_route: `${PREFIX_PATH_ADMIN}/headquarters`,
    headquarter_edit_route: (id: string | number) => `${PREFIX_PATH_ADMIN}/headquarters/${id}`,
    headquarter_new_route: `${PREFIX_PATH_ADMIN}/headquarters/new`,
    clients_route: `${PREFIX_PATH_ADMIN}/clients`,
    client_detail_route: (id: string | number) => `${PREFIX_PATH_ADMIN}/clients/${id}`,
    appointments_route: `${PREFIX_PATH_ADMIN}/appointments`,
    staff_route: `${PREFIX_PATH_ADMIN}/staff`,
    staff_edit_route: (id: string | number) => `${PREFIX_PATH_ADMIN}/staff/${id}`,
    staff_new_route: `${PREFIX_PATH_ADMIN}/staff/new`,
    permissions_route: `${PREFIX_PATH_ADMIN}/permissions`,
    services_route: `${PREFIX_PATH_ADMIN}/services`,
    service_edit_route: (id: string | number) => `${PREFIX_PATH_ADMIN}/services/${id}`,
    service_new_route: `${PREFIX_PATH_ADMIN}/services/new`,
    profile_route: `${PREFIX_PATH_ADMIN}/profile`,
};

export const TRANSLATE_DAYS = {
    'monday': 'Lunes',
    'tuesday': 'Martes',
    'wednesday': 'Miércoles',
    'thursday': 'Jueves',
    'friday': 'Viernes',
    'saturday': 'Sábado',
    'sunday': 'Domingo',
};

export const ALL_WEEK_DAYS: Days[] = [
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
    "sunday",
];

