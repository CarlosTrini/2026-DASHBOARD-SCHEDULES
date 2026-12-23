'use client';

import { Activity, CalendarDays } from 'lucide-react';
import { memo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AppointmentsActionService } from '../services';
import Fallback from '@/components/fallbackQuery/Fallback';
import { useHeadquarterStore } from '@/store/useHeadquarterStore';
import { useUserStore } from '@/store/useUserStore';
import Badge from '@/components/ui/badge/Badge';
import LoaderMetrics from '@/components/shared/LoaderMetrics';

function Metrics() {
    const { currentHeadquarter } = useHeadquarterStore();
    const { userInfo } = useUserStore();

    const { data: appointmentMetrics, isLoading, isError } = useQuery({
        queryKey: ['appointments-metrics', currentHeadquarter?.id, userInfo?.idOrganization],
        queryFn: () =>
            AppointmentsActionService.getAppointmentMetrics(
                currentHeadquarter?.id,
                userInfo?.idOrganization
            ),
        placeholderData: (previousData) => previousData,
    });

    return (
        <Fallback
            id="appointments-metrics-fallback"
            isLoading={isLoading}
            isError={isError}
            data={appointmentMetrics}
            customLoader={<LoaderMetrics />}
            errorPlaceholder={
                <div className="flex justify-center">
                    <Badge variant="light" color="error">
                        <p className="text-center text-error italic font-light">
                            No se pudieron obtener las métricas
                        </p>
                    </Badge>
                </div>
            }
        >
            <section className="w-full grid grid-cols-1 sm:grid-cols-2 gap-4 mb-3 sm:mb-0">
                {/* CARD 1: TOTAL Y CITAS DE HOY */}
                <article className="relative flex items-center justify-between gap-4 p-4 sm:p-5 rounded-xl border system-generic-border-shadow system-bg-theme-light-dark overflow-hidden transition-all hover:shadow-theme-md">
                    <div className="flex items-center gap-4 min-w-0">
                        <div className="relative flex size-13 shrink-0 items-center justify-center rounded-xl bg-brand/10 dark:bg-brand-dark/30 text-brand dark:text-light border border-brand/20">
                            <CalendarDays className="size-6 stroke-2" />
                            <span className="absolute -top-1 -right-1 size-3 rounded-full bg-brand border-2 border-light-accent dark:border-gray-dark" />
                        </div>

                        <div className="flex flex-col min-w-0">
                            <span className="text-theme-xs font-semibold uppercase tracking-wider text-brand dark:text-brand-light truncate">
                                Agenda de citas
                            </span>
                            <p className="text-theme-xs system-text-theme-muted truncate mt-0.5">
                                {currentHeadquarter?.name || "Sede actual"}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col items-end shrink-0 pl-4 border-l border-gray/15 dark:border-gray/30">
                        <span className="text-title-sm font-bold text-gray-dark dark:text-light-accent">
                            {appointmentMetrics?.today}
                        </span>
                        <span className="text-theme-xs font-medium text-gray/70 dark:text-gray-light/60">
                            Hoy • Total: {appointmentMetrics?.total}
                        </span>
                    </div>
                </article>

                {/* CARD 2: ESTATUS DE CITAS */}
                <article className="flex flex-col justify-between gap-3 p-4 sm:p-5 rounded-xl system-generic-border-shadow system-bg-theme-light-dark transition-all hover:shadow-theme-md">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="relative flex size-8 shrink-0 items-center justify-center rounded-xl bg-brand/10 dark:bg-brand-dark/30 text-brand dark:text-light border border-brand/20">
                                <Activity className="size-5 stroke-2" />
                            </div>
                            <div className="min-w-0">
                                <h3 className="text-theme-sm font-semibold text-gray-dark dark:text-light-accent truncate">
                                    Estatus de agenda
                                </h3>
                            </div>
                        </div>
                    </div>

                    <div className="shrink-0">
                        <div className="flex flex-wrap gap-2 justify-evenly">
                            <Badge variant="light" color="info">
                                Confirmadas: {appointmentMetrics?.confirmed}
                            </Badge>
                            <Badge variant="light" color="warning">
                                Pendientes: {appointmentMetrics?.pending}
                            </Badge>
                            <Badge variant="light" color="success">
                                Completadas: {appointmentMetrics?.completed}
                            </Badge>
                        </div>
                    </div>

                    <div className="w-full h-2.5 rounded-full bg-gray-light dark:bg-gray/60 overflow-hidden flex">
                        <div
                            style={{ width: `${appointmentMetrics?.completionRate || 0}%` }}
                            className="h-full bg-blue-light transition-all duration-500 rounded-full"
                        />
                    </div>
                </article>
            </section>
        </Fallback>
    );
}

export default memo(Metrics);
