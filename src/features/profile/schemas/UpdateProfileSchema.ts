import { z } from "zod";
import { ROLE_SYSTEM, STATUS_STAFF, SYSTEM_PERMISSIONS } from "@/utils/constants";
import { StaffDayScheduleSchema } from "@/features/staff/schemas/AddUpdateStaffSchema";

// Schema completo del perfil (el backend recibe el objeto completo de Staff en un solo submit;
// los campos no editables u ocultos se conservan intactos y la contraseña es opcional)
export const UpdateProfileSchema = z
    .object({
        id: z.string(),
        idOrganization: z.string(),
        idHeadquarters: z.array(z.string()),
        name: z.string().min(1, "El nombre es requerido"),
        lastName: z.string().min(1, "Los apellidos son requeridos"),
        email: z.email("Ingresa un correo válido"),
        emailVerified: z.boolean(),
        password: z
            .union([
                z.literal(""),
                z.string().min(8, "La contraseña debe tener mínimo 8 caracteres"),
            ])
            .optional(),
        confirmPassword: z.string().optional(),
        role: z.enum(ROLE_SYSTEM),
        permissions: z.array(z.enum(SYSTEM_PERMISSIONS)),
        jobPosition: z.string(),
        image: z.string().optional(),
        status: z.enum(STATUS_STAFF),
        phone: z.string().min(10, "El teléfono debe tener al menos 10 dígitos"),
        emergencyContactName: z.string().optional(),
        emergencyContactPhone: z.string().optional(),
        street: z.string().min(1, "La calle y número son requeridos"),
        city: z.string().min(1, "La ciudad es requerida"),
        state: z.string().min(1, "El estado es requerido"),
        zipCode: z.string().min(1, "El código postal es requerido"),
        countryCode: z.string().min(2, "El país es requerido").max(2),
        schedules: z.array(StaffDayScheduleSchema),
        createdAt: z.string(),
        updatedAt: z.string(),
    })
    .refine(
        (data) => !data.password || data.password === data.confirmPassword,
        {
            message: "Las contraseñas no coinciden",
            path: ["confirmPassword"],
        }
    );

export type UpdateProfileData = z.infer<typeof UpdateProfileSchema>;

export const UpdateProfileDefault: UpdateProfileData = {
    id: "",
    idOrganization: "",
    idHeadquarters: [],
    name: "",
    lastName: "",
    email: "",
    emailVerified: false,
    password: "",
    confirmPassword: "",
    role: "employee",
    permissions: [],
    jobPosition: "",
    image: "",
    status: "active",
    phone: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    street: "",
    city: "",
    state: "",
    zipCode: "",
    countryCode: "MX",
    schedules: [],
    createdAt: "",
    updatedAt: "",
};
