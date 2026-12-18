import { ROLE_SYSTEM, STATUS_STAFF, SYSTEM_PERMISSIONS } from "@/utils/constants";

// systemTypes.ts
export type Days = "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";
export type StatusAppointment = 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled' | 'no_show' | 'rescheduled';
export type AppointmentSource = 'admin' | 'web' | 'whatsapp' | 'phone' | 'walk_in';
export type StatusDay = 'open' | 'closed' | 'half-day';
export type RoleSystem = (typeof ROLE_SYSTEM)[number];
export type StatusStaff = (typeof STATUS_STAFF)[number];
// Catálogo de permisos básicos del sistema (módulo:acción)
export type SystemPermission = (typeof SYSTEM_PERMISSIONS)[number];
// Tipo derivado de los permisos del sistema
export type DashboardPeriodPreset = "today" | "week" | "month" | "year" | "custom";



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

// horarios interface compatible con horarios de personal y sedes
export interface DaySchedule {
    dayOfWeek: Days;          // 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday'
    isActive: boolean;        // true = abierta, false = cerrada
    startTime: string;        // formato HH:mm (ej. "09:00")
    endTime: string;          // formato HH:mm (ej. "18:00")
    breakStartTime?: string;  // formato HH:mm (opcional si cierra a mediodía)
    breakEndTime?: string;    // formato HH:mm (opcional si cierra a mediodía)
}

// Usuario del sistema. No tiene tabla en la base de datos (ver pendientes de la documentación) se genera de data del staff...
export interface UserSystem {
    id: string;
    idOrganization: string; // Tenant al que pertenece el usuario
    idHeadquarters: string[];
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

// Personal (tabla staff). Un solo rol y un solo estatus a la vez
export interface Staff {
    id: string;
    idOrganization: string; // Tenant al que pertenece el personal
    idHeadquarters: string[];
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
    phone: string;
    emergencyContact?: string;
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
    schedules: DaySchedule[]; // Horarios de trabajo del colaborador por sede
    updatedAt: string;
    createdAt: string;
}

// heardquartes (sedes)
export type { Headquarters } from "./headquarters";


// Relación personal-sede (migrada directamente a Staff.idHeadquarter[])
export type StatusClient = "active" | "inactive" | "blocked";
export type PaymentStatusAppointment = "pending" | "paid" | "partial" | "refunded";

// Servicios (tabla services)
export interface Service {
    id: string;
    idOrganization: string;      // Tenant al que pertenece el servicio
    idHeadquarters: string[];    // Sedes donde se ofrece este servicio (sin tabla pivote)
    idStaff?: string[];          // Colaboradores habilitados para dar este servicio (opcional)
    name: string;
    description?: string;
    category?: string;           // Categoría para agrupar/filtrar (ej. "Ortodoncia", "Limpieza")
    price: number;
    discount_percent: number;    // 0 a 100 en porcentaje (0 = sin descuento)
    currency?: string;           // Moneda ISO (ej. "MXN", "USD")
    durationMinutes: number;
    image?: string;
    available: boolean;
    createdAt: string;
    updatedAt: string;
}

// Clientes / Pacientes (tabla clients)
export interface Client {
    id: string;
    idOrganization: string;      // Tenant al que pertenece el cliente (compartido entre sedes de la org)
    idHeadquarter?: string;      // Sede de registro o sede preferida del cliente
    name: string;
    lastName: string;
    userName?: string;           // Opcional (si el cliente tiene cuenta/portal)
    email?: string;
    phone: string;               // Clave para confirmaciones y recordatorios
    whatsapp?: string;
    birthDate?: string;          // YYYY-MM-DD (opcional)
    tags?: string[];             // Etiquetas rápidas (ej. "VIP", "Primera vez", "Alérgico")
    noShowCount?: number;        // Contador de inasistencias acumuladas
    lastVisitAt?: string;        // Fecha de última visita completada (ISO 8601, útil para el listado)
    notes?: string;              // Alergias, preferencias, observaciones
    image?: string;
    status: StatusClient;
    createdAt: string;
    updatedAt: string;
}

// Historial / Expediente de atención del cliente (tabla client_history — relación 1:N por idClient)
export interface ClientHistory {
    id: string;
    idOrganization: string;           // Tenant propietario
    idHeadquarter: string;            // FK -> Headquarters.id (sede donde ocurrió la atención)
    idClient: string;                 // FK -> Client.id (cliente al que pertenece el registro)
    idAppointment?: string;           // FK -> Appointments.id (opcional: si proviene de una cita agendada)
    idStaff: string;                  // FK -> Staff.id (colaborador que atendió / registró)
    idService?: string;               // FK -> Service.id (servicio realizado; opcional si es nota libre)
    title: string;                    // Resumen corto (ej. "Limpieza Dental Ultrasónica", "Seguimiento")
    description: string;              // Qué se hizo en la sesión / observaciones principales
    notes?: string;                   // Notas internas adicionales
    images?: string[];                // URLs de fotos de evidencia (antes/después, radiografías, resultados)
    nextVisitRecommendation?: string; // Recomendación para siguiente visita (ej. "Control en 6 meses")
    performedAt: string;              // Fecha/hora real de la atención (ISO 8601)
    createdAt: string;
    updatedAt: string;
}

// Ítem de servicio dentro de una cita (carrito interno con snapshot de precios y cantidad)
export interface AppointmentServiceItem {
    idService: string;           // FK -> Service.id
    name: string;                // Snapshot del nombre del servicio al momento de agendar
    quantity: number;            // Cantidad solicitada (ej. 1, 2, 3)
    durationMinutes: number;     // Snapshot de duración unitaria en minutos
    price: number;               // Snapshot del precio unitario base
    discount_percent: number;    // Snapshot del descuento unitario (0 a 100; 0 = sin descuento)
    finalPrice: number;          // Subtotal de la línea ya con descuento y cantidad
}

// Citas (tabla appointments)
export interface Appointments {
    id: string;
    idOrganization: string;          // Tenant al que pertenece la cita
    idHeadquarter: string;           // Sede donde se realiza la cita
    idClient: string;                // Cliente que agenda
    idStaff: string;                 // Colaborador que atiende la cita
    services: AppointmentServiceItem[]; // Servicios incluidos en la cita (1 o más, con cantidades)
    status: StatusAppointment;
    source?: AppointmentSource;      // Canal por el que se agendó la cita
    startAt: string;                 // ISO 8601 con timezone
    endAt?: string;                  // ISO 8601 con timezone (opcional si no se especifica hora de fin)
    durationMinutes: number;         // Duración total acumulada de todos los servicios
    price: number;                   // Subtotal base acumulado antes de descuentos
    discount_percent?: number;       // Descuento global opcional (0 a 100; 0 = sin descuento)
    finalPrice: number;              // Total final a cobrar ya con descuentos y cantidades
    currency?: string;               // Moneda ISO (ej. "MXN")
    paymentStatus?: PaymentStatusAppointment;
    reminderSent?: boolean;          // Indica si ya se envió recordatorio al cliente
    notes?: string;
    cancellationReason?: string;     // Motivo si status === "cancelled"
    createdAt: string;
    updatedAt: string;
}



// LOGIN - REGISTER
// authLoginData; esta interface se crea en zod viene del schema de signin...
// authRegisterData; esta interface se crea en zod viene del schema de signup...

// CALENDARIO DIAS DISPONIBLES
export interface BussinessHours { daysOfWeek: number[], startTime: string, endTime: string };

// FEEDBACK EN MODALES DE CITAS
export type Feedback = { variant: "success" | "error"; message: string } | null;