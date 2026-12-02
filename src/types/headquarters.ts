import { STATUS_HEADQUARTER } from "@/utils/constants";
import type { Days } from "./systemTypes";

export type StatusHeadquarter = (typeof STATUS_HEADQUARTER)[number];

// Horario de la sede (compatible con StaffDaySchedule / StaffScheduleEditor)
export interface HeadquarterDaySchedule {
    dayOfWeek: Days;          // 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday'
    isActive: boolean;        // true = abierta, false = cerrada
    startTime: string;        // formato HH:mm (ej. "09:00")
    endTime: string;          // formato HH:mm (ej. "18:00")
    breakStartTime?: string;  // formato HH:mm (opcional si cierra a mediodía)
    breakEndTime?: string;    // formato HH:mm (opcional si cierra a mediodía)
}

// headquarters.ts
export interface Headquarters {
    id: string;
    idOrganization: string; // ID de la organización / tenant propietario de la sede
    name: string;
    slug?: string;          // identificador amigable para URLs públicas de reserva
    isMain?: boolean;       // indica si es la sede matriz / principal
    timezone: string;       // zona horaria IANA (ej. "America/Mexico_City")
    street?: string;
    number?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    country?: string;
    email?: string;
    phone?: string;
    whatsapp?: string;
    image?: string;
    status: StatusHeadquarter;
    schedules: HeadquarterDaySchedule[]; // Horarios de operación de la sede
    createdAt: string;
    updatedAt: string;
}
