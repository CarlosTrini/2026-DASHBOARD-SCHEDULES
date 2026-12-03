import { z } from "zod";

export const AddUpdateServicesSchema = z.object({
    id: z.string().optional(),
    idOrganization: z.string().min(1, "El id de la organización es requerido"),
    idHeadquarters: z.array(z.string()).min(1, "Asignar mínimo una sede"),
    idStaff: z.array(z.string()).optional(),
    name: z.string().min(1, "El nombre del servicio es requerido"),
    description: z.string().optional(),
    category: z.string().optional(),
    price: z
        .number({ message: "Ingresa un precio válido" })
        .min(0, "El precio no puede ser negativo"),
    discount: z
        .number({ message: "Ingresa un porcentaje válido" })
        .min(0, "El descuento mínimo es 0%")
        .max(100, "El descuento máximo es 100%")
        .nullable(),
    currency: z.string().optional(),
    durationMinutes: z
        .number({ message: "La duración es requerida" })
        .min(30, "La duración mínima es de 5 minutos"),
    image: z.string().optional(),
    available: z.boolean(),
    createdAt: z.string().optional(),
    updatedAt: z.string().optional(),
});

export type AddUpdateServicesData = z.infer<typeof AddUpdateServicesSchema>;

export const AddUpdateServicesDefault: AddUpdateServicesData = {
    id: '',
    idOrganization: '',
    idHeadquarters: [],
    idStaff: [],
    name: '',
    description: '',
    category: '',
    price: 0,
    discount: null,
    currency: 'MXN',
    durationMinutes: 30,
    image: '',
    available: true,
    createdAt: '',
    updatedAt: '',
};
