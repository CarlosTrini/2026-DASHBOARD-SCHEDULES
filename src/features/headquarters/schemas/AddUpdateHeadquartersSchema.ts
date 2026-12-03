import { z } from "zod";
import { STATUS_HEADQUARTER } from "@/utils/constants";
import { buildStaffSchedule } from "@/utils/schedulesBuilder";
import { getTimezonesCatalog } from "@/utils/systemCatalogs";

// SUB SCHEMA PARA HORARIOS
export const HeadquartersDayScheduleSchema = z.object({
    dayOfWeek: z.enum([
        "monday",
        "tuesday",
        "wednesday",
        "thursday",
        "friday",
        "saturday",
        "sunday"
    ]),
    isActive: z.boolean(),
    startTime: z.string(), // ej. "09:00"
    endTime: z.string(),   // ej. "18:00"
    breakStartTime: z.string().optional(),
    breakEndTime: z.string().optional(),
});

export const AddUpdateHeadquartersSchema = z.object({
    id: z.string().optional(),
    idOrganization: z.string().min(1, "El id de la organización es requerido"),
    organization: z.string().optional(),
    name: z.string().min(1, "El nombre de la sede es requerido"),
    slug: z.string().optional(),
    isMain: z.boolean().optional(),
    timezone: z.string().min(1, "La zona horaria es requerida"),
    street: z.string().min(1, "La calle es requerida"),
    number: z.string().min(1, "El número es requerido"),
    city: z.string().min(1, "La ciudad es requerida"),
    state: z.string().min(1, "El estado es requerido"),
    zipCode: z.string().min(1, "El código postal es requerido"),
    country: z.string().min(1, "El país es requerido"),
    email: z.email("Ingresa un correo válido").min(1, "El correo es requerido"),
    phone: z.string().min(10, "El teléfono debe tener al menos 10 dígitos"),
    whatsapp: z.string().optional(),
    image: z.string().optional(),
    status: z.enum(STATUS_HEADQUARTER, { message: "El estatus es requerido" }),
    schedules: z.array(HeadquartersDayScheduleSchema),
    createdAt: z.string().optional(),
    updatedAt: z.string().optional(),
});

export type AddUpdateHeadquartersData = z.infer<typeof AddUpdateHeadquartersSchema>;

export const AddUpdateHeadquartersDefault: AddUpdateHeadquartersData = {
    id: '',
    idOrganization: '', // ID de la organización / tenant propietario de la sede
    organization: '',   // Nombre de la organización
    name: '',
    slug: '',           // Identificador amigable para URLs públicas de reserva
    isMain: false,      // Indica si es la sede matriz / principal
    timezone: getTimezonesCatalog()[0].value,       // Zona horaria IANA (ej. "America/Mexico_City")
    street: '',
    number: '',
    city: '',
    state: '',
    zipCode: '',
    country: '',
    email: '',
    phone: '',
    whatsapp: '',
    image: '',
    status: 'active',
    schedules: buildStaffSchedule(["saturday", "sunday"], "09:00", "18:00", "14:00", "15:00"),
    createdAt: '',
    updatedAt: '',
};
