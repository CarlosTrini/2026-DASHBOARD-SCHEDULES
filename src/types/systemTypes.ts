import { ROLE_SYSTEM, STATUS_STAFF, SYSTEM_PERMISSIONS } from "@/utils/constants";

// systemTypes.ts
export type Days = "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";
export type StatusSchedule = 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'rescheduled';
export type StatusDay = 'open' | 'closed' | 'half-day';
export type RoleSystem = (typeof ROLE_SYSTEM)[number];
export type StatusStaff = (typeof STATUS_STAFF)[number];
// Catálogo de permisos básicos del sistema (módulo:acción)
export type SystemPermission = (typeof SYSTEM_PERMISSIONS)[number];


// Catálogo completo de permisos para admins/owners
export const ALL_SYSTEM_PERMISSIONS: SystemPermission[] = [
    'schedules:read',
    'schedules:create',
    'schedules:manage',
    'clients:read',
    'clients:manage',
    'staff:read',
    'staff:manage',
    'services:read',
    'services:manage',
    'opening_hours:manage',
    'headquarters:manage',
    'analytics:read',
];

// Permisos básicos predeterminados para colaboradores operativos
export const DEFAULT_STAFF_PERMISSIONS: SystemPermission[] = [
    'schedules:read',
    'schedules:create',
    'clients:read',
    'services:read',
];

// Bloque horario (tabla availability_slots)
export interface TimeSlot {
    id: string;
    startTime: string; // HH:mm
    endTime: string;   // HH:mm
    isAvailable: boolean; // false = bloque cerrado
}

// Horario de un día para una sede (tabla availability)
export interface AvailabilityTime {
    id: string;
    idHeadquarter: string;
    dayOfWeek: Days;
    status: StatusDay;
    timeSlots: TimeSlot[];
}

// Vista agregada de los 7 días de una sede. No es tabla: se arma con availability + availability_slots
export interface AvailabilitySchedule {
    idHeadquarter: string;
    monday: AvailabilityTime;
    tuesday: AvailabilityTime;
    wednesday: AvailabilityTime;
    thursday: AvailabilityTime;
    friday: AvailabilityTime;
    saturday: AvailabilityTime;
    sunday: AvailabilityTime;
}

// Usuario del sistema. No tiene tabla en la base de datos (ver pendientes de la documentación) se genera de data del staff...
export interface UserSystem {
    id: string;
    idOrganization: string; // Tenant al que pertenece el usuario
    idHeadquarter: string[];
    name: string;
    lastName?: string;
    email: string;
    emailVerified: boolean;
    role: RoleSystem;
    permissions: SystemPermission[];
    image?: string;
    status: StatusStaff;
    token: string;
}

// Horario de un día para el colaborador
export interface StaffDaySchedule {
    dayOfWeek: Days;          // 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday'
    isActive: boolean;        // true = labora, false = día de descanso
    startTime: string;        // formato HH:mm (ej. "09:00")
    endTime: string;          // formato HH:mm (ej. "18:00")
    breakStartTime?: string;  // formato HH:mm (ej. "14:00")
    breakEndTime?: string;    // formato HH:mm (ej. "15:00")
}

// Configuración semanal de horarios del colaborador vinculada por sede
// export interface StaffScheduleConfig {
//     idHeadquarter: string;          // Sede a la que aplica este horario
//     schedule: StaffDaySchedule[];   // Configuración para los días de la semana
// }

// Personal (tabla staff). Un solo rol y un solo estatus a la vez
export interface Staff {
    id: string;
    idOrganization: string; // Tenant al que pertenece el personal
    idHeadquarter: string[];
    name: string;
    lastName: string;
    email: string;
    emailVerified: boolean;
    password: string;
    role: RoleSystem;
    permissions: SystemPermission[];
    jobPosition: string;
    image?: string;
    status: StatusStaff;
    phone?: string;
    emergencyContact?: string;
    street: string;
    city: string;
    state?: string;
    zipCode?: string;
    country?: string;
    schedules?: StaffDaySchedule[]; // Horarios de trabajo del colaborador por sede
    updatedAt: string;
    createdAt: string;
}

// heardquartes (sedes)
export type { Headquarters } from "./headquarters";


// Relación personal-sede (tabla staff_headquarters)
// export interface StaffHeadquarters {
//     idStaff: string;
//     idHeadquarter: string;
// }

// Servicios (tabla services)
export interface Service {
    id: string;
    idOrganization: string; // Tenant al que pertenece el servicio
    name: string;
    description?: string;
    price: number;
    discount: number | null; // 0 a 100, en porcentaje. null = sin descuento
    durationMinutes: number;
    image?: string;
    available: boolean;
}

// Relación servicio-sede (tabla headquarters_services)
export interface HeadquartersService {
    idHeadquarter: string;
    idService: string;
}

// Clientes (tabla clients)
export interface Client {
    id: string;
    idOrganization: string; // Tenant al que pertenece el cliente
    idHeadquarter: string;
    name: string;
    lastName: string;
    userName: string;
    email: string;
    image?: string;
    createdAt: string;
}

// Citas (tabla schedules)
export interface Schedule {
    id: string;
    idOrganization: string; // Tenant al que pertenece la cita
    idHeadquarter: string;
    idClient: string;
    idService: string;
    status: StatusSchedule;
    startAt: string; // ISO 8601
    endAt: string;   // ISO 8601
    notes?: string;
    createdAt: string;
}



// LOGIN - REGISTER
// authLoginData; esta interface se crea en zod viene del schema de signin...
// authRegisterData; esta interface se crea en zod viene del schema de signup...