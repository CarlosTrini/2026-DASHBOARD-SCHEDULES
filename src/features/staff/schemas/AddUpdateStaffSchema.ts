import { z } from "zod";
import { ROLE_SYSTEM, STATUS_STAFF, SYSTEM_PERMISSIONS } from "@/utils/constants";
import { DEFAULT_STAFF_PERMISSIONS } from "@/types/systemTypes";

//SUB SCHEMA PARA HORARIOS
export const StaffDayScheduleSchema = z.object({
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

export const AddUpdateStaffSchema = z.object({
    id: z.string().min(1, "El id del personal es requerido"),
    idOrganization: z.string().min(1, "El id de la organización es requerido"),
    idHeadquarter: z.array(z.string()).min(1, "El id de la sede es requerido"),
    name: z.string().min(1, "El nombre es requerido"),
    lastName: z.string().min(1, "Apellidos requeridos"),
    email: z.email('Ingresa un correo válido'),
    emailVerified: z.boolean(),
    password: z.string().min(8, 'La contraseña debe tener mínimo 8 carácteres'),
    jobPosition: z.string().min(1, 'El puesto de trabajo es requerido'),
    image: z.string().optional(),
    phone: z.string().optional(),
    emergencyContact: z.string().optional(),
    state: z.string().optional(),
    zipCode: z.string().optional(),
    country: z.string().optional(),
    street: z.string().min(1, "La calle es requirida"),
    city: z.string().min(1, "La ciudad es requirida"),
    updatedAt: z.string().min(1, "la fecha de actualización es requirido"),
    createdAt: z.string().min(1, "La fecha de creación es requerida es requirido"),
    // ...
    status: z.enum(STATUS_STAFF),
    role: z.enum(ROLE_SYSTEM),
    permissions: z.array(z.enum(SYSTEM_PERMISSIONS)),
    schedules: z.array(StaffDayScheduleSchema).optional() //horario de trabajo del personal
});

export type AddUpdateStaffData = z.infer<typeof AddUpdateStaffSchema>;

export const AddUpdateStaffDefault: AddUpdateStaffData = {
    id: '',
    idOrganization: '',
    idHeadquarter: [],
    name: '',
    lastName: '',
    email: '',
    emailVerified: false,
    password: '',
    jobPosition: '',
    image: '',
    phone: '',
    emergencyContact: '',
    state: '',
    zipCode: '',
    country: '',
    street: '',
    city: '',
    updatedAt: '',
    createdAt: '',
    status: 'inactive',
    role: 'employee',
    permissions: DEFAULT_STAFF_PERMISSIONS,
    schedules: [],

}