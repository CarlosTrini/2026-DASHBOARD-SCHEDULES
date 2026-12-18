import {
    ORGANIZATION_STATUS,
    PAYMENT_KIND,
    PAYMENT_METHOD,
    ROLE_SYSTEM,
    STATUS_STAFF,
    SYSTEM_PERMISSIONS,
    TIME_OFF_TYPE,
} from "@/utils/constants";

// ============================================== TIPOS BASE Y ENUMS
export type Days = "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";
export type OrganizationStatus = (typeof ORGANIZATION_STATUS)[number];
export type StatusAppointment = "pending" | "confirmed" | "in_progress" | "completed" | "cancelled" | "no_show" | "rescheduled";
export type AppointmentSource = "admin" | "web" | "whatsapp" | "phone" | "walk_in";
export type RoleSystem = (typeof ROLE_SYSTEM)[number];
export type StatusStaff = (typeof STATUS_STAFF)[number];
export type TimeOffType = (typeof TIME_OFF_TYPE)[number];
export type EffectiveStaffStatus = StatusStaff | TimeOffType;
export type StatusClient = "active" | "inactive" | "blocked";
export type PaymentStatusAppointment = "pending" | "paid" | "partial" | "refunded";
export type PaymentKind = (typeof PAYMENT_KIND)[number];
export type PaymentMethod = (typeof PAYMENT_METHOD)[number];

// Catálogo de permisos básicos del sistema (módulo:acción)
export type SystemPermission = (typeof SYSTEM_PERMISSIONS)[number];

// Presets de filtro de fechas en Dashboard
export type DashboardPeriodPreset = "today" | "week" | "month" | "year" | "custom";

// ============================================== ORGANIZACIÓN (TENANT RAÍZ)
// Tabla: organizations (vive en useOrganizationStore, desacoplada de usuario y sede)
export interface Organization {
    id: string;
    name: string;
    slug: string;
    legalName?: string;
    taxId?: string;
    email?: string;
    phone?: string;
    logoUrl?: string;
    defaultCurrency: string;   // Moneda ISO-4217 (ej. "MXN", "USD")
    defaultTimezone: string;   // Zona horaria IANA (ej. "America/Mexico_City")
    countryCode: string;       // País ISO-3166-1 alpha-2 (ej. "MX")
    status: OrganizationStatus;
    createdAt: string;
    updatedAt: string;
}

// ============================================== HORARIOS (COMPATIBLE CON SEDES Y PERSONAL)
// Representación UI de headquarter_business_hours / staff_working_hours
export interface DaySchedule {
    dayOfWeek: Days;          // 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday'
    isActive: boolean;        // true = abierta / labora, false = cerrada / descanso
    startTime: string;        // formato HH:mm (ej. "09:00")
    endTime: string;          // formato HH:mm (ej. "18:00")
    breakStartTime?: string;  // formato HH:mm (opcional si cierra a mediodía -> 2 bloques en BD)
    breakEndTime?: string;    // formato HH:mm (opcional si cierra a mediodía -> 2 bloques en BD)
}

// ============================================== SESIÓN DE USUARIO (JWT + staff)
// Proyección del colaborador autenticado (se guarda en useUserStore; organizationId viaja en el JWT)
export interface UserSystem {
    id: string;                 // Staff.id (fuente única de identidad y perfil)
    idOrganization: string;     // Tenant en el JWT (aislamiento multi-tenant)
    idHeadquarters: string[];   // Sedes asignadas (tabla staff_headquarters)
    name: string;
    lastName?: string;
    email: string;
    emailVerified: boolean;     // Derivado de staff.email_verified_at !== null
    role: RoleSystem;
    permissions: SystemPermission[]; // Permisos efectivos (v_staff_effective_permissions)
    image?: string;
    status: StatusStaff;
    token: string;
}

// ============================================== AUSENCIAS DE PERSONAL (tabla staff_time_off)
export interface StaffTimeOff {
    id: string;
    idOrganization: string;
    idStaff: string;
    type: TimeOffType;
    startsAt: string;           // ISO 8601 (UTC)
    endsAt: string;             // ISO 8601 (UTC)
    reason?: string;
    approvedByStaffId?: string | null;
    createdAt: string;
    updatedAt: string;
}

// ============================================== PERSONAL (tabla staff + vista v_staff_current_status)
export interface Staff {
    id: string;
    idOrganization: string;         // Tenant (viaja por JWT en backend)
    idHeadquarters: string[];       // Relación N:M -> staff_headquarters
    name: string;
    lastName: string;
    email: string;
    emailVerified: boolean;         // Derivado de staff.email_verified_at
    password?: string;              // Solo se envía en alta/invitación; nunca se retorna en GET
    role: RoleSystem;
    permissions: SystemPermission[]; // Permisos efectivos (v_staff_effective_permissions)
    jobPosition: string;
    image?: string;
    status: StatusStaff;            // Estado contractual (pending, active, inactive, suspended, terminated)
    effectiveStatus?: EffectiveStaffStatus; // Derivado (v_staff_current_status: status o ausencia vigente)
    currentTimeOff?: StaffTimeOff | null;   // Ausencia activa hoy, si aplica
    phone: string;
    emergencyContactName?: string;  // 1FN: nombre contacto de emergencia
    emergencyContactPhone?: string; // 1FN: teléfono contacto de emergencia
    street: string;
    city: string;
    state: string;
    zipCode: string;
    countryCode: string;            // ISO-2 (ej. "MX", "CO", "US")
    schedules: DaySchedule[];       // Horarios de trabajo (staff_working_hours)
    updatedAt: string;
    createdAt: string;
}

// Re-export de Sedes
export type { Headquarters } from "./headquarters";

// ============================================== CATEGORÍAS Y SERVICIOS (service_categories + services)
export interface ServiceCategory {
    id: string;
    idOrganization: string;
    name: string;
    sortOrder: number;
}

export interface Service {
    id: string;
    idOrganization: string;         // Tenant (viaja por JWT en backend)
    idHeadquarters: string[];       // Relación N:M -> service_headquarters
    idStaff?: string[];             // Relación N:M -> service_staff
    categoryId?: string | null;     // FK -> service_categories.id
    category?: string;              // Nombre legible resuelto de service_categories
    name: string;
    description?: string;
    price: number;
    discountPercent: number;        // 0 a 100 en porcentaje (0 = sin descuento)
    currency?: string;              // Heredada de Organization.defaultCurrency (solo lectura)
    durationMinutes: number;
    image?: string;
    available: boolean;
    createdAt: string;
    updatedAt: string;
}

// ============================================== CLIENTES / PACIENTES (tabla clients + vista v_client_stats)
export interface Client {
    id: string;
    idOrganization: string;             // Tenant (compartido entre sedes de la org)
    preferredHeadquarterId?: string;    // FK -> headquarters.id (sede preferida o de registro)
    name: string;
    lastName: string;
    email?: string;
    phone: string;                      // Clave para confirmaciones y recordatorios
    whatsapp?: string;
    birthDate?: string;                 // YYYY-MM-DD (opcional)
    tags?: string[];                    // Etiquetas resueltas de client_tags + tags
    // Campos derivados de solo lectura (vista v_client_stats; no enviar en POST/PUT)
    noShowCount?: number;
    lastVisitAt?: string;
    completedCount?: number;
    nextAppointmentAt?: string;
    notes?: string;                     // Preferencias u observaciones generales
    status: StatusClient;
    createdAt: string;
    updatedAt: string;
}

// ============================================== EXPEDIENTE / HISTORIAL (client_history + client_history_attachments)
export interface ClientHistoryAttachment {
    id: string;
    fileUrl: string;                    // URL en storage (S3 / R2 / Cloudinary)
    mimeType?: string;
    caption?: string;
    sortOrder: number;
}

export interface ClientHistory {
    id: string;
    idOrganization: string;
    idHeadquarter: string;              // FK -> headquarters.id
    idClient: string;                   // FK -> clients.id
    idAppointment?: string;             // FK -> appointments.id (opcional)
    idStaff: string;                    // FK -> staff.id
    idService?: string;                 // FK -> services.id (opcional si es nota libre)
    title: string;
    description: string;
    notes?: string;
    images?: string[];                  // URLs de evidencia (derivadas de client_history_attachments)
    attachments?: ClientHistoryAttachment[];
    nextVisitRecommendation?: string;   // Fecha YYYY-MM-DD (DATE en MySQL)
    performedAt: string;                // ISO 8601 (UTC)
    createdAt: string;
    updatedAt: string;
}

// ============================================== CITAS Y PAGOS (appointments + appointment_services + payments)
export interface AppointmentServiceItem {
    idService: string;                  // FK -> services.id
    name: string;                       // Snapshot histórico del nombre del servicio
    quantity: number;                   // Cantidad solicitada (1..100)
    durationMinutes: number;            // Snapshot histórico de duración unitaria
    price: number;                      // Snapshot histórico de precio unitario
    discountPercent: number;            // Snapshot histórico del descuento unitario (0..100)
    finalPrice: number;                 // Subtotal calculado (line_total en MySQL)
}

export interface Payment {
    id: string;
    idOrganization: string;
    idAppointment: string;
    kind: PaymentKind;                  // "payment" | "refund"
    method: PaymentMethod;              // "cash" | "card" | "transfer" | "other"
    amount: number;                     // Siempre > 0; kind define el signo contable
    currency: string;
    reference?: string;                 // Folio de terminal bancaria / transferencia
    notes?: string;
    paidAt: string;                     // ISO 8601 (UTC)
    receivedByStaffId?: string | null;
    createdAt: string;
}

export interface Appointments {
    id: string;
    idOrganization: string;
    idHeadquarter: string;
    idClient: string;
    idStaff: string;
    services: AppointmentServiceItem[]; // Carrito multi-servicio (appointment_services)
    status: StatusAppointment;
    source?: AppointmentSource;
    startAt: string;                    // ISO 8601 (UTC)
    endAt?: string;                     // ISO 8601 (UTC) — opcional (NULL = hora abierta)
    // Campos derivados desde v_appointment_summaries (calculados en backend)
    durationMinutes: number;
    price: number;                      // Subtotal base
    discountPercent?: number;           // Descuento global (0..100)
    finalPrice: number;                 // Total final a cobrar
    amountPaid?: number;                // Neto pagado (pagos - reembolsos)
    currency?: string;                  // Snapshot ISO-4217
    paymentStatus?: PaymentStatusAppointment; // Derivado desde payments
    reminderSentAt?: string | null;     // Fecha/hora del último recordatorio enviado
    notes?: string;
    cancellationReason?: string;
    cancelledAt?: string | null;
    rescheduledFromId?: string | null;
    createdByStaffId?: string | null;
    createdAt: string;
    updatedAt: string;
}

// ============================================== AUXILIARES UI
export interface BussinessHours {
    daysOfWeek: number[];
    startTime: string;
    endTime: string;
}

export type Feedback = { variant: "success" | "error"; message: string } | null;
