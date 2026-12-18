import { z } from "zod";
import {
    PAYMENT_STATUS_APPOINTMENT,
    APPOINTMENT_SOURCE,
    STATUS_APPOINTMENT,
} from "@/utils/constants";

export const AppointmentServiceItemSchema = z.object({
    idService: z.string().min(1),
    name: z.string().min(1),
    quantity: z.number().int().min(1, "La cantidad mínima es 1"),
    durationMinutes: z.number().min(1),
    price: z.number().min(0),
    discount_percent: z.number().min(0).max(100),
    finalPrice: z.number().min(0),
});

export const AddUpdateAppointmentSchema = z
    .object({
        id: z.string().optional(),
        idClient: z.string().min(1, "Selecciona un cliente"),
        services: z
            .array(AppointmentServiceItemSchema)
            .min(1, "Agrega al menos un servicio a la cita"),
        idStaff: z.string().min(1, "Selecciona un colaborador"),
        date: z.string().min(1, "Selecciona la fecha"),
        startTime: z.string().min(1, "Selecciona la hora de inicio"),
        endTime: z.string().optional(),
        status: z.enum(STATUS_APPOINTMENT),
        source: z.enum(APPOINTMENT_SOURCE),
        paymentStatus: z.enum(PAYMENT_STATUS_APPOINTMENT),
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

export type AddUpdateAppointmentData = z.infer<typeof AddUpdateAppointmentSchema>;

export const AddUpdateAppointmentDefault: AddUpdateAppointmentData = {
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
