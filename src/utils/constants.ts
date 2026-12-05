import { Option } from "@/components/form/select/Select";
import type { Days, SystemPermission } from "@/types/systemTypes";

export const PREFIX_PATH_ADMIN = "/admin";
export const PREFIX_PATH_AUTH = "/auth";

// ============================================== CONSTANTES QUE SIRVE PARA TYPES
export const STATUS_STAFF = [
    "active",      // Activo / Laborando
    "inactive",    // Inactivo temporalmente
    "vacation",    // Vacaciones
    "sick",        // Incapacidad médica
    "leave",       // Permiso / Licencia
    "dayOff",      // Día libre / Descanso
    "training",    // En capacitación
    "pending",     // Pendiente de alta / Onboarding
    "suspended",   // Suspendido
    "terminated",  // Baja definitiva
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

export const STATUS_SCHEDULE = [
    "pending",
    "confirmed",
    "in_progress",
    "completed",
    "cancelled",
    "no_show",
    "rescheduled",
] as const;

export const SCHEDULE_SOURCE = [
    "admin",
    "web",
    "whatsapp",
    "phone",
    "walk_in",
] as const;

export const PAYMENT_STATUS_SCHEDULE = [
    "pending",
    "paid",
    "partial",
    "refunded",
] as const;

export const ROLE_SYSTEM = [
    "administrator",
    "employee",
    "receptionist",
    ''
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
    'schedules:read',
    'schedules:create',
    'schedules:update',
    'schedules:delete',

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
    'schedules:read',
    'schedules:create',
    'schedules:update',
    'schedules:delete',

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
    'schedules:read',
    'schedules:create',
    'schedules:update',
    'schedules:delete',

    // sedes
    'headquarters:read',
];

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
    schedules_route: `${PREFIX_PATH_ADMIN}/schedules`,
    opending_hours_route: `${PREFIX_PATH_ADMIN}/opening_hours`,  // PENDIENTE DE DEFINIR PERMANENCIA
    staff_route: `${PREFIX_PATH_ADMIN}/staff`,
    staff_edit_route: (id: string | number) => `${PREFIX_PATH_ADMIN}/staff/${id}`,
    staff_new_route: `${PREFIX_PATH_ADMIN}/staff/new`,
    permissions_route: `${PREFIX_PATH_ADMIN}/permissions`,
    services_route: `${PREFIX_PATH_ADMIN}/services`,
    service_edit_route: (id: string | number) => `${PREFIX_PATH_ADMIN}/services/${id}`,
    service_new_route: `${PREFIX_PATH_ADMIN}/services/new`,
};

export const TRANSLATE_DAYS = {
    'monday': 'Lunes',
    'tuesday': 'Martes',
    'wednesday': 'Miercoles',
    'thursday': 'Jueves',
    'friday': 'Viernes',
    'saturday': 'Sabado',
    'sunday': 'Domingo'
};

export const ALL_WEEK_DAYS: Days[] = [
    "sunday",
    "saturday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
];

// ============================================== CATÁLOGOS PARA SELECTS
export const ROLE_CATALOG: Option[] = [
    { value: "administrator", label: "Administrador" },
    { value: "employee", label: "Empleado" },
    { value: "receptionist", label: "Recepcionista" },
];

export const STATUS_CATALOG: Option[] = [...STATUS_STAFF].map(s => ({ value: s, label: s }));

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

export const STATUS_SCHEDULE_CATALOG: Option[] = [
    { value: "pending", label: "Pendiente" },
    { value: "confirmed", label: "Confirmada" },
    { value: "in_progress", label: "En curso" },
    { value: "completed", label: "Completada" },
    { value: "cancelled", label: "Cancelada" },
    { value: "no_show", label: "No asistió" },
    { value: "rescheduled", label: "Reagendada" },
];

export const SCHEDULE_SOURCE_CATALOG: Option[] = [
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