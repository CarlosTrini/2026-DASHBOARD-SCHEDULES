'use client';

import Link from "next/link";
import { Building2, CalendarDays, CalendarPlus, UserPlus } from "lucide-react";
import { useUserStore } from "@/store/useUserStore";
import { useHeadquarterStore } from "@/store/useHeadquarterStore";
import { ROUTES_LINKS } from "@/utils/constants";
import { getDateInfo } from "@/utils/dates";
import Button from "@/components/ui/button/Button";
import { useState } from "react";
import type { AppointmentEnriched } from "@/features/appointments/services";
import AddOrEditAppointmentsModal from "@/features/appointments/components/AddOrEditAppointmentsModal";
import AddOrEditClientModal from "@/features/clients/components/AddOrEditClientModal";
import type { Feedback } from "@/types/systemTypes";

interface Props {
    // onNewSchedule: () => void;
    // onNewClient: () => void;
    refreshDashboardQueries: () => void;
    setFeedback: (v: Feedback) => void;

}

const DashboardHeader = ({ refreshDashboardQueries, setFeedback }: Props) => {//({ onNewSchedule, onNewClient }: Props) => {
    const { userInfo } = useUserStore();
    const { currentHeadquarter } = useHeadquarterStore();
    const todayFormatted = getDateInfo().dateLong;

    // STATES
    const [isClientModalOpen, setIsClientModalOpen] = useState(false);
    const [isAppointmentModalOpen, setIsAppointmentModalOpen] = useState(false);
    const [appointmentToEdit, setAppointmentToEdit] = useState<AppointmentEnriched | null>(null);

    const handleOpenNewAppointment = () => {
        setAppointmentToEdit(null);
        setIsAppointmentModalOpen(true);
    };

    return (
        <>
            <section className="rounded-2xl border system-generic-border-shadow system-bg-theme-light-dark p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                    <h2 className="text-lg sm:text-xl font-bold text-gray-dark dark:text-light-accent truncate">
                        Hola, {userInfo?.name || "Bienvenido"}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs system-text-theme-light-gray">
                        <span className="inline-flex items-center gap-1.5 font-medium text-brand dark:text-brand-light">
                            <Building2 className="size-3.5 shrink-0" />
                            {currentHeadquarter?.name || "Sin sede seleccionada"}
                        </span>
                        <span className="system-text-theme-muted">•</span>
                        <span className="capitalize">{todayFormatted}</span>
                    </div>
                </div>

                {/* Accesos rápidos */}
                <div className="flex flex-wrap justify-around sm:justify-end items-center gap-2 shrink-0">
                    <Button type="button" size="sm" onClick={handleOpenNewAppointment}>
                        <CalendarPlus className="size-4" />
                        Nueva cita
                    </Button>

                    <Button type="button" variant="outline" size="sm" onClick={() => setIsClientModalOpen(true)}>
                        <UserPlus className="size-4" />
                        Nuevo cliente
                    </Button>

                    <Link
                        href={ROUTES_LINKS.appointments_route}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-gray/20 dark:border-white/15 text-gray-dark dark:text-light-accent hover:border-brand hover:text-brand dark:hover:text-brand-light transition"
                    >
                        <CalendarDays className="size-4" />
                        Ver agenda
                    </Link>
                </div>
            </section>

            {/* MODAL NUEVA / EDITAR CITA */}
            <AddOrEditAppointmentsModal
                isOpen={isAppointmentModalOpen}
                onClose={() => setIsAppointmentModalOpen(false)}
                appointmentToEdit={appointmentToEdit}
                onSuccessFeedback={(message) => {
                    refreshDashboardQueries();
                    setFeedback({ variant: "success", message });
                }}
                onErrorFeedback={(message) => setFeedback({ variant: "error", message })}
            />

            {/* MODAL NUEVO CLIENTE */}
            <AddOrEditClientModal
                isOpen={isClientModalOpen}
                onClose={() => setIsClientModalOpen(false)}
                onSuccessFeedback={(message) => {
                    refreshDashboardQueries();
                    setFeedback({ variant: "success", message });
                }}
                onErrorFeedback={(message) => setFeedback({ variant: "error", message })}
            />

        </>
    );
};

export default DashboardHeader;
