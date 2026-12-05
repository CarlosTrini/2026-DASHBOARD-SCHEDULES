import { z } from "zod";
import {
    PAYMENT_STATUS_SCHEDULE,
    SCHEDULE_SOURCE,
    STATUS_SCHEDULE,
} from "@/utils/constants";

export const AddUpdateScheduleSchema = z.object({
    id: z.string().optional(),
    idClient: z.string().min(1, "Selecciona un cliente"),
    idService: z.string().min(1, "Selecciona un servicio"),
    idStaff: z.string().min(1, "Selecciona un colaborador"),
    date: z.string().min(1, "Selecciona la fecha"),
    startTime: z.string().min(1, "Selecciona la hora de inicio"),
    status: z.enum(STATUS_SCHEDULE),
    source: z.enum(SCHEDULE_SOURCE),
    paymentStatus: z.enum(PAYMENT_STATUS_SCHEDULE),
    notes: z.string().optional(),
});

export type AddUpdateScheduleData = z.infer<typeof AddUpdateScheduleSchema>;

export const AddUpdateScheduleDefault: AddUpdateScheduleData = {
    id: "",
    idClient: "",
    idService: "",
    idStaff: "",
    date: "",
    startTime: "10:00",
    status: "pending",
    source: "admin",
    paymentStatus: "pending",
    notes: "",
};
