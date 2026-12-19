import type {
    Appointments,
    Client,
    ClientHistory,
    Organization,
    Payment,
    PaymentKind,
    PaymentMethod,
    PaymentStatusAppointment,
    Service,
    Staff,
    StatusAppointment,
    TimeOffType,
    UserSystem,
} from "./systemTypes";
import type { StatusHeadquarter } from "./headquarters";

// Respuesta estandar de paginacion para consultas a la base de datos
export interface ResponseDataPaginated<T> {
    allDocs?: T[]; // todos los items si son necesarios
    docs: T[]; // los referentes a la paginación
    totalDocs: number;
    totalPages: number;
    page: number;
    limit: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
    prevPage: number | null;
    nextPage: number | null;
}

// ============================================== AUTH
export interface AuthLoginResponse {
    user: UserSystem;
    organization: Organization | null;
}

// ============================================== SERVICES
export interface ServiceMetrics {
    total: number;
    available: number;
    unavailable: number;
    withDiscount: number;
    averagePrice: number;
    availablePercentage: number;
}

export type ServicePayload = Omit<Service, "id" | "idOrganization" | "createdAt" | "updatedAt"> & {
    id?: string;
    idOrganization?: string;
    createdAt?: string;
    updatedAt?: string;
};

// ============================================== APPOINTMENTS
export interface AppointmentEnriched extends Appointments {
    clientName: string;
    clientPhone: string;
    staffName: string;
    serviceName: string;
    headquarterName: string;
    payments: Payment[];
    amountPaid: number;
    paymentStatus: PaymentStatusAppointment;
}

export interface AppointmentMetrics {
    total: number;
    today: number;
    confirmed: number;
    pending: number;
    completed: number;
    cancelled: number;
    estimatedRevenue: number;
    completionRate: number;
}

export type AppointmentPayload = Omit<
    Appointments,
    "id" | "durationMinutes" | "price" | "finalPrice" | "amountPaid" | "paymentStatus" | "createdAt" | "updatedAt"
> & {
    id?: string;
    durationMinutes?: number;
    price?: number;
    finalPrice?: number;
    initialPaymentAmount?: number;
    initialPaymentMethod?: PaymentMethod;
    createdAt?: string;
    updatedAt?: string;
};

export interface AddPaymentPayload {
    idAppointment: string;
    idOrganization: string;
    kind: PaymentKind;
    method: PaymentMethod;
    amount: number;
    currency?: string;
    reference?: string;
    notes?: string;
    receivedByStaffId?: string | null;
}

// ============================================== CLIENTS
export interface ClientMetrics {
    total: number;
    active: number;
    inactive: number;
    blocked: number;
    withNoShows: number;
    activePercentage: number;
}

export type ClientPayload = Omit<
    Client,
    "id" | "idOrganization" | "noShowCount" | "lastVisitAt" | "completedCount" | "nextAppointmentAt" | "createdAt" | "updatedAt"
> & {
    id?: string;
    idOrganization?: string;
    createdAt?: string;
    updatedAt?: string;
};

export interface ClientHistoryEnriched extends ClientHistory {
    staffName: string;
    serviceName?: string;
    headquarterName: string;
}

export interface AppointmentDetailEnriched extends Appointments {
    staffName: string;
    serviceName: string;
    headquarterName: string;
}

export type ClientHistoryPayload = Omit<ClientHistory, "id" | "createdAt" | "updatedAt">;

// ============================================== STAFF
export interface CreateStaffTimeOffPayload {
    idOrganization: string;
    idStaff: string;
    type: TimeOffType;
    startsAt: string;
    endsAt: string;
    reason?: string;
}

// ============================================== DASHBOARD
export interface DateRangeFilter {
    startDate: string; // ISO 8601 inicio del rango
    endDate: string;   // ISO 8601 fin del rango
}

export interface IncomeSummaryRow {
    key: "today" | "week" | "month" | "year";
    label: string;
    paidRevenue: number;
    pendingRevenue: number;
    appointmentsCount: number;
}

export interface DashboardKpisData {
    periodTotal: number;
    periodConfirmed: number;
    periodInProgress: number;
    periodPending: number;
    paidRevenue: number;
    pendingRevenue: number;
    attendanceRate: number;
    noShowAndCancelled: number;
    staffWorkingToday: number;
    totalBranchStaff: number;
}

export interface UpcomingFollowup {
    id: string;
    idClient: string;
    clientName: string;
    clientPhone: string;
    title: string;
    recommendedDate: string;
}

export interface DashboardOperationsData {
    todayAppointments: AppointmentEnriched[];
    pendingToConfirm: AppointmentEnriched[];
    upcomingFollowups: UpcomingFollowup[];
}

export interface DashboardChartsData {
    statusDistribution: {
        labels: string[];
        series: number[];
        statuses: StatusAppointment[];
    };
    topServices: {
        labels: string[];
        quantities: number[];
    };
    sourceDistribution: {
        labels: string[];
        series: number[];
    };
}

export interface HeadquarterSummaryItem {
    id: string;
    name: string;
    city: string;
    status: StatusHeadquarter;
    isMain?: boolean;
    totalAppointments: number;
    todayAppointments: number;
    paidRevenue: number;
    activeStaff: number;
}

// ============================================== HEADQUARTERS

// ============================================== PROFILE
// Datos completos del colaborador + nombres legibles de organización y sedes (para UI solo lectura)
export interface ProfileResponse extends Staff {
    organizationName: string;
    headquartersNames: string[];
}

// Payload completo del colaborador enviado al backend al actualizar perfil (incluye password opcional)
export type UpdateProfilePayload = Omit<
    Staff,
    "effectiveStatus" | "currentTimeOff"
>;
