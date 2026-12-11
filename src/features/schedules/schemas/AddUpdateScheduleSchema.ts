import { z } from "zod";
import {
    PAYMENT_STATUS_SCHEDULE,
    SCHEDULE_SOURCE,
    STATUS_SCHEDULE,
} from "@/utils/constants";

export const ScheduleServiceItemSchema = z.object({
    idService: z.string().min(1),
    name: z.string().min(1),
    quantity: z.number().int().min(1, "La cantidad mínima es 1"),
    durationMinutes: z.number().min(1),
    price: z.number().min(0),
    discount: z.number().min(0).max(100).nullable().optional(),
    finalPrice: z.number().min(0),
});

export const AddUpdateScheduleSchema = z
    .object({
        id: z.string().optional(),
        idClient: z.string().min(1, "Selecciona un cliente"),
        services: z
            .array(ScheduleServiceItemSchema)
            .min(1, "Agrega al menos un servicio a la cita"),
        idStaff: z.string().min(1, "Selecciona un colaborador"),
        date: z.string().min(1, "Selecciona la fecha"),
        startTime: z.string().min(1, "Selecciona la hora de inicio"),
        endTime: z.string().optional(),
        status: z.enum(STATUS_SCHEDULE),
        source: z.enum(SCHEDULE_SOURCE),
        paymentStatus: z.enum(PAYMENT_STATUS_SCHEDULE),
        notes: z.string().optional(),
    })
    .refine(
        (data) => {
            if (!data.endTime || !data.startTime) return true;
            return data.endTime > data.startTime;
        },
        {
            message: "La hora de fin debe ser posterior a la hora de inicio",
            path: ["endTime"],
        }
    );

export type AddUpdateScheduleData = z.infer<typeof AddUpdateScheduleSchema>;

export const AddUpdateScheduleDefault: AddUpdateScheduleData = {
    id: "",
    idClient: "",
    services: [],
    idStaff: "",
    date: "",
    startTime: "10:00",
    endTime: "",
    status: "pending",
    source: "admin",
    paymentStatus: "pending",
    notes: "",
};
