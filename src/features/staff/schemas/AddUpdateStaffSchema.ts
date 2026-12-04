import { z } from "zod";
import { ROLE_SYSTEM, STATUS_STAFF, SYSTEM_PERMISSIONS, PERMISSIONS_EMPLOYEE } from "@/utils/constants";
import { buildStaffSchedule } from "@/utils/schedulesBuilder";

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
    id: z.string().optional(),
    idOrganization: z.string().min(1, "El id de la organización es requerido"),
    idHeadquarters: z.array(z.string()).min(1, "Asignar mínimo una sede"),
    name: z.string().min(1, "El nombre es requerido"),
    lastName: z.string().min(1, "Apellidos requeridos"),
    email: z.email('Ingresa un correo válido'),
    emailVerified: z.boolean(),
    password: z.string().min(8, 'La contraseña debe tener mínimo 8 carácteres'),
    jobPosition: z.string().min(1, 'El puesto de trabajo es requerido'),
    image: z.string().optional(),
    phone: z.string().min(10, 'El télofono es obligatorio'),
    emergencyContact: z.string().optional(),
    state: z.string().min(1, 'El estado es requirido'),
    zipCode: z.string().min(1, 'El código postal es requirido'),
    country: z.string().min(1, 'El país es requirido'),
    street: z.string().min(1, "La calle es requirida"),
    city: z.string().min(1, "La ciudad es requirida"),
    updatedAt: z.string().optional(),
    createdAt: z.string().optional(),
    // ...
    status: z.enum(STATUS_STAFF),
    role: z.enum(ROLE_SYSTEM, { message: "El rol es requerido" }),
    permissions: z.array(z.enum(SYSTEM_PERMISSIONS)),
    schedules: z.array(StaffDayScheduleSchema) //horario de trabajo del personal
});

export type AddUpdateStaffData = z.infer<typeof AddUpdateStaffSchema>;

export const AddUpdateStaffDefault: AddUpdateStaffData = {
    id: '',
    idOrganization: '',
    idHeadquarters: [],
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
    permissions: PERMISSIONS_EMPLOYEE,
    schedules: buildStaffSchedule(["saturday", "sunday"], "09:00", "18:00", "14:00", "15:00"),
}