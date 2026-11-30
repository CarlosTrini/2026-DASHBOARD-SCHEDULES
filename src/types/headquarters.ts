import type { Days } from "./systemTypes";

// Horario de la sede
export interface headquarterDaySchedule {
    dayOfWeek: Days;          // 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday'
    isActive: boolean;        // true = labora, false = día de descanso
    startTime: string;        // formato HH:mm (ej. "09:00")
    endTime: string;          // formato HH:mm (ej. "18:00")
}


// headquarters.ts
export interface Headquarters {
    id: string;
    idOrganization: string; // ID de la organización / tenant propietario de la sede
    name: string;
    cp?: string;
    street?: string;
    number?: string;
    city?: string;
    state?: string;
    email?: string;
    phone?: string;
    whatsapp?: string;
    status?: "active" | "inactive";
    createdAt: string;
    schedules: headquarterDaySchedule[]; // Horarios de trabajo
    image?: string;
}