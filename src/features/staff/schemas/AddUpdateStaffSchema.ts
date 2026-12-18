import { z } from "zod";
import { ROLE_SYSTEM, STATUS_STAFF, SYSTEM_PERMISSIONS, PERMISSIONS_EMPLOYEE } from "@/utils/constants";
import { buildStaffSchedule } from "@/utils/schedulesBuilder";

// SUB SCHEMA PARA HORARIOS
export const StaffDayScheduleSchema = z.object({
    dayOfWeek: z.enum([
        "monday",
        "tuesday",
        "wednesday",
        "thursday",
        "friday",
        "saturday",
        "sunday",
    ]),
    isActive: z.boolean(),
    startTime: z.string(), // ej. "09:00"
    endTime: z.string(),   // ej. "18:00"
    breakStartTime: z.string().optional(),
    breakEndTime: z.string().optional(),
});

export const AddUpdateStaffSchema = z.object({
    id: z.string().optional(),
    // idOrganization viaja en el JWT en el backend real
    idOrganization: z.string().optional(),
    idHeadquarters: z.array(z.string()).min(1, "Asignar mínimo una sede"),
    name: z.string().min(1, "El nombre es requerido"),
    lastName: z.string().min(1, "Apellidos requeridos"),
    email: z.email("Ingresa un correo válido"),
    emailVerified: z.boolean(),
    // Contraseña opcional en edición (en alta genera staff.password_hash; en edición no se sobreescribe)
    password: z
        .union([
            z.literal(""),
            z.string().min(8, "La contraseña debe tener mínimo 8 caracteres"),
        ])
        .optional(),
    jobPosition: z.string().min(1, "El puesto de trabajo es requerido"),
    image: z.string().optional(),
    phone: z.string().min(10, "El teléfono es obligatorio"),
    emergencyContactName: z.string().optional(),
    emergencyContactPhone: z.string().optional(),
    state: z.string().min(1, "El estado es requerido"),
    zipCode: z.string().min(1, "El código postal es requerido"),
    countryCode: z.string().min(2, "El país es requerido").max(2),
    street: z.string().min(1, "La calle es requerida"),
    city: z.string().min(1, "La ciudad es requerida"),
    updatedAt: z.string().optional(),
    createdAt: z.string().optional(),
    status: z.enum(STATUS_STAFF),
    role: z.enum(ROLE_SYSTEM, { message: "El rol es requerido" }),
    permissions: z.array(z.enum(SYSTEM_PERMISSIONS)),
    schedules: z.array(StaffDayScheduleSchema),
});

export type AddUpdateStaffData = z.infer<typeof AddUpdateStaffSchema>;

export const AddUpdateStaffDefault: AddUpdateStaffData = {
    id: undefined,
    idOrganization: undefined,
    idHeadquarters: [],
    name: "",
    lastName: "",
    email: "",
    emailVerified: false,
    password: "",
    jobPosition: "",
    image: "",
    phone: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    state: "",
    zipCode: "",
    countryCode: "MX",
    street: "",
    city: "",
    updatedAt: undefined,
    createdAt: undefined,
    status: "active",
    role: "employee",
    permissions: PERMISSIONS_EMPLOYEE,
    schedules: buildStaffSchedule(["saturday", "sunday"], "09:00", "18:00", "14:00", "15:00"),
};
