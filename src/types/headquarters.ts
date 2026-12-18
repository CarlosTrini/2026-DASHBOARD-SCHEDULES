import { STATUS_HEADQUARTER } from "@/utils/constants";
import type { DaySchedule } from "./systemTypes";

export type StatusHeadquarter = (typeof STATUS_HEADQUARTER)[number];

// Sedes / Sucursales (tabla headquarters + headquarter_business_hours)
export interface Headquarters {
    id: string;
    idOrganization: string;     // FK -> organizations.id (viaja por JWT en backend)
    name: string;
    slug?: string;              // Identificador amigable para URLs públicas de reserva
    isMain?: boolean;           // Indica si es la sede matriz / principal
    timezone: string;           // Zona horaria IANA (ej. "America/Mexico_City")
    street: string;
    extNumber: string;          // Número exterior
    intNumber?: string;         // Número interior / piso / local (opcional)
    neighborhood?: string;      // Colonia / Barrio (opcional)
    city: string;
    state: string;
    zipCode: string;
    countryCode: string;        // País ISO-3166-1 alpha-2 (ej. "MX", "CO", "US")
    email: string;
    phone: string;
    whatsapp?: string;
    image?: string;
    status: StatusHeadquarter;
    schedules: DaySchedule[];   // Horarios de operación de la sede
    createdAt: string;
    updatedAt: string;
}
