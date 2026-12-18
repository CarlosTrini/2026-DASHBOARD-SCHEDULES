'use client';

import Link from "next/link";
import { format, parseISO } from "date-fns";
import { Calendar, Clock, ArrowRight, User } from "lucide-react";
import type { AppointmentEnriched } from "@/features/appointments/services";
import type { StatusAppointment } from "@/types/systemTypes";
import { ROUTES_LINKS } from "@/utils/constants";
import { translateStatusAppointment } from "@/utils/systemCatalogs";
import Badge from "@/components/ui/badge/Badge";

interface Props {
    appointments: AppointmentEnriched[];
    onSelectAppointment: (appointment: AppointmentEnriched) => void;
}

const STATUS_BADGE_COLOR: Record<
    StatusAppointment,
    "warning" | "info" | "primary" | "success" | "error" | "light"
> = {
    pending: "warning",
    confirmed: "info",
    in_progress: "primary",
    completed: "success",
    cancelled: "error",
    no_show: "error",
    rescheduled: "light",
};

const TodayAgendaCard = ({ appointments, onSelectAppointment }: Props) => {
    return (
        <article className="xl:col-span-3 rounded-2xl border system-generic-border-shadow system-bg-theme-light-dark p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-gray/15 dark:border-white/10">
                <div className="flex items-center gap-2">
                    <Calendar className="size-4 text-brand dark:text-brand-light" />
                    <h3 className="text-sm font-bold text-gray-dark dark:text-light-accent">
                        Agenda de hoy ({appointments.length})
                    </h3>
                </div>

                <Link
                    href={ROUTES_LINKS.appointments_route}
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline dark:text-brand-light"
                >
                    Ver todo
                    <ArrowRight className="size-3.5" />
                </Link>
            </div>

            {appointments.length === 0 ? (
                <div className="py-10 text-center space-y-1.5">
                    <Calendar className="size-7 text-gray/40 mx-auto" />
                    <p className="text-sm font-medium text-gray-dark dark:text-light-accent">
                        No hay citas programadas para hoy
                    </p>
                    <p className="text-xs system-text-theme-muted">
                        Puedes agendar una nueva cita desde el botón superior.
                    </p>
                </div>
            ) : (
                <div className="divide-y divide-gray/10 dark:divide-white/10">
                    {appointments.map((appointment) => {
                        const start = format(parseISO(appointment.startAt), "HH:mm");
                        const end = appointment.endAt
                            ? format(parseISO(appointment.endAt), "HH:mm")
                            : "xx:xx";

                        return (
                            <button
                                key={appointment.id}
                                type="button"
                                onClick={() => onSelectAppointment(appointment)}
                                className="w-full text-left py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-brand/5 dark:hover:bg-brand/10 px-2 -mx-2 rounded-xl transition cursor-pointer"
                            >
                                <div className="flex items-start gap-3 min-w-0">
                                    <div className="px-2.5 py-1.5 rounded-lg bg-brand/10 dark:bg-brand-dark/30 text-brand dark:text-brand-light text-xs font-bold shrink-0 text-center min-w-16">
                                        {start}
                                        <span className="block text-[10px] font-normal system-text-theme-muted">
                                            {end}
                                        </span>
                                    </div>

                                    <div className="min-w-0 space-y-0.5">
                                        <p className="text-sm font-semibold text-gray-dark dark:text-light-accent truncate">
                                            {appointment.clientName}
                                        </p>
                                        <p className="text-xs system-text-theme-light-gray truncate">
                                            {appointment.serviceName}
                                        </p>
                                        <span className="inline-flex items-center gap-1 text-[11px] system-text-theme-muted">
                                            <User className="size-3 text-brand" />
                                            {appointment.staffName}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                                    <span className="inline-flex items-center gap-1 text-[11px] system-text-theme-muted">
                                        <Clock className="size-3" />
                                        {appointment.endAt ? `${appointment.durationMinutes} min` : "Abierta"}
                                    </span>
                                    <Badge
                                        color={STATUS_BADGE_COLOR[appointment.status]}
                                        variant="light"
                                        size="xs"
                                    >
                                        {translateStatusAppointment[appointment.status]}
                                    </Badge>
                                </div>
                            </button>
                        );
                    })}
                </div>
            )}
        </article>
    );
};

export default TodayAgendaCard;
