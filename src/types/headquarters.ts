import { STATUS_HEADQUARTER } from "@/utils/constants";
import type { DaySchedule } from "./systemTypes";

export type StatusHeadquarter = (typeof STATUS_HEADQUARTER)[number];

// headquarters.ts
export interface Headquarters {
    id: string;
    idOrganization: string; // ID de la organización / tenant propietario de la sede
    organization?: string; //Nombre de la organización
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
    schedules: DaySchedule[]; // Horarios de operación de la sede
    createdAt: string;
    updatedAt: string;
}
