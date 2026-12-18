import { z } from "zod";

export const AddUpdateServicesSchema = z.object({
    id: z.string().optional(),
    // idOrganization viaja por JWT en backend real
    idOrganization: z.string().optional(),
    idHeadquarters: z.array(z.string()).min(1, "Asignar mínimo una sede"),
    idStaff: z.array(z.string()).optional(),
    categoryId: z.string().nullable().optional(),
    name: z.string().min(1, "El nombre del servicio es requerido"),
    description: z.string().optional(),
    category: z.string().optional(),
    price: z
        .number({ message: "Ingresa un precio válido" })
        .min(0, "El precio no puede ser negativo"),
    discountPercent: z
        .number({ message: "Ingresa un porcentaje válido" })
        .min(0, "El descuento mínimo es 0%")
        .max(100, "El descuento máximo es 100%"),
    currency: z.string().optional(),
    durationMinutes: z
        .number({ message: "La duración es requerida" })
        .min(5, "La duración mínima es de 5 minutos")
        .max(1440, "La duración máxima es de 1440 minutos"),
    image: z.string().optional(),
    available: z.boolean(),
    createdAt: z.string().optional(),
    updatedAt: z.string().optional(),
});

export type AddUpdateServicesData = z.infer<typeof AddUpdateServicesSchema>;

export const AddUpdateServicesDefault: AddUpdateServicesData = {
    id: undefined,
    idOrganization: undefined,
    idHeadquarters: [],
    idStaff: [],
    categoryId: null,
    name: "",
    description: "",
    category: "",
    price: 0,
    discountPercent: 0,
    currency: "MXN",
    durationMinutes: 30,
    image: "",
    available: true,
    createdAt: undefined,
    updatedAt: undefined,
};
