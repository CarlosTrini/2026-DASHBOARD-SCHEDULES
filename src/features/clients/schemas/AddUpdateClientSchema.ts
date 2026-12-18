import { z } from "zod";
import { STATUS_CLIENT } from "@/utils/constants";

const isValidPhone = z.string().refine(
    (val) => /^[0-9]+$/.test(val),
    { message: "El teléfono debe contener solo números" }
);

export const AddUpdateClientSchema = z.object({
    id: z.string().optional(),
    // idOrganization viaja por JWT en backend real
    idOrganization: z.string().optional(),
    preferredHeadquarterId: z.string().optional(),
    name: z.string().min(1, "El nombre es requerido"),
    lastName: z.string().min(1, "El apellido es requerido"),
    email: z.union([z.literal(""), z.email("Ingresa un correo válido")]).optional(),
    phone: isValidPhone.min(8, "El teléfono debe tener al menos 8 caracteres"),
    whatsapp: z.union([z.literal(""), isValidPhone]).optional(),
    birthDate: z
        .string()
        .refine(
            (val) => !val || val > "1900-01-01",
            { message: "La fecha de nacimiento debe ser posterior a 1900-01-01" }
        )
        .optional(),
    tags: z.array(z.string()).optional(),
    notes: z.string().optional(),
    status: z.enum(STATUS_CLIENT, {
        message: "Selecciona un estatus válido",
    }),
    createdAt: z.string().optional(),
    updatedAt: z.string().optional(),
});

export type AddUpdateClientData = z.infer<typeof AddUpdateClientSchema>;

export const AddUpdateClientDefault: AddUpdateClientData = {
    id: undefined,
    idOrganization: undefined,
    preferredHeadquarterId: "",
    name: "",
    lastName: "",
    email: "",
    phone: "",
    whatsapp: "",
    birthDate: "",
    tags: [],
    notes: "",
    status: "active",
    createdAt: undefined,
    updatedAt: undefined,
};

export const AddClientHistorySchema = z.object({
    title: z.string().min(2, "El título o resumen es requerido"),
    description: z.string().min(5, "Describe brevemente lo realizado"),
    notes: z.string().optional(),
    nextVisitRecommendation: z.string().optional(),
    idService: z.string().optional(),
});

export type AddClientHistoryData = z.infer<typeof AddClientHistorySchema>;

export const AddClientHistoryDefault: AddClientHistoryData = {
    title: "",
    description: "",
    notes: "",
    nextVisitRecommendation: "",
    idService: "",
};
