export const PREFIX_PATH_ADMIN = "/admin";
export const PREFIX_PATH_AUTH = "/auth";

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
    clients_route: `${PREFIX_PATH_ADMIN}/clients`,
    schedules_route: `${PREFIX_PATH_ADMIN}/schedules`,
    opending_hours_route: `${PREFIX_PATH_ADMIN}/opening_hours`,  // PENDIENTE DE DEFINIR PERMANENCIA
    staff_route: `${PREFIX_PATH_ADMIN}/staff`,
    staff_edit_route: (id: string | number) => `${PREFIX_PATH_ADMIN}/staff/${id}`,
    permissions_route: `${PREFIX_PATH_ADMIN}/permissions`,
    services_route: `${PREFIX_PATH_ADMIN}/services` // PENDIENTE DE DEFINIR PERMANENCIA
};

export const TRANSLATE_DAYS = {
    'monday': 'Lunes',
    'tuesday': 'Martes',
    'wednesday': 'Miercoles',
    'thursday': 'Jueves',
    'friday': 'Viernes',
    'saturday': 'Sabado',
    'sunday': 'Domingo'
}

export const ROLE_OPTIONS = [
    { value: "administrator", label: "Administrador" },
    { value: "employee", label: "Empleado" },
    { value: "receptionist", label: "Recepcionista" },
];

export const STATUS_STAFF = [
    "active",
    "inactive",
    "vacation",
    "sick",
    "leave",
    "dayOff"
] as const;

export const ROLE_SYSTEM = [
    "administrator",
    "employee",
    "receptionist",
    ''
] as const;

export const SYSTEM_PERMISSIONS = [
    // Citas / Agenda
    'schedules:read',
    'schedules:create',
    'schedules:manage',

    // Clientes / Pacientes
    'clients:read',
    'clients:manage',

    // Personal / Staff
    'staff:read',
    'staff:manage',

    // Servicios
    'services:read',
    'services:manage',

    // Horarios de atención y Sede
    'opening_hours:manage',
    'headquarters:manage',

    // Analítica y Reportes
    'analytics:read',
] as const;