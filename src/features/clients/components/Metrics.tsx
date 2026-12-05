'use client';

import { Activity, Users } from 'lucide-react';
import { memo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ClientsActionService } from '../services';
import Fallback from '@/components/fallbackQuery/Fallback';
import Skeleton from '@/components/skeleton/Skeleton';
import { useUserStore } from '@/store/useUserStore';
import Badge from '@/components/ui/badge/Badge';

function Metrics() {
    // STORE
    const { userInfo } = useUserStore();

    // QUERY
    const { data: clientsMetrics, isLoading, isError } = useQuery({
        queryKey: ['clients-metrics', userInfo?.idOrganization],
        queryFn: () => ClientsActionService.getClientMetrics(userInfo?.idOrganization),
        placeholderData: (previousData) => previousData,
    });

    // LOADER SKELETON
    const LoaderMetrics = () => (
        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4 mb-5" aria-hidden={true}>
            {[1, 2].map((s) => (
                <Skeleton key={`clients-metrics-loader-skeleton-${s}`} type="container" className="flex flex-col gap-2">
                    <Skeleton type="text" className="w-[25%] h-5" />
                    <Skeleton type="text" className="w-full h-5" />
                </Skeleton>
            ))}
        </div>
    );

    return (
        <Fallback
            id="clients-metrics-fallback"
            isLoading={isLoading}
            isError={isError}
            data={clientsMetrics}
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
                {/* CARD 1: TOTAL DE CLIENTES */}
                <article className="relative flex items-center justify-between gap-4 p-4 sm:p-5 rounded-xl border system-generic-border-shadow system-bg-theme-light-dark overflow-hidden transition-all hover:shadow-theme-md">
                    <div className="flex items-center gap-4 min-w-0">
                        <div className="relative flex size-13 shrink-0 items-center justify-center rounded-xl bg-brand/10 dark:bg-brand-dark/30 text-brand dark:text-light border border-brand/20">
                            <Users className="size-6 stroke-2" />
                            <span className="absolute -top-1 -right-1 size-3 rounded-full bg-brand border-2 border-light-accent dark:border-gray-dark" />
                        </div>

                        <div className="flex flex-col min-w-0">
                            <span className="text-theme-xs font-semibold uppercase tracking-wider text-brand dark:text-brand-light truncate">
                                Clientes registrados
                            </span>
                            <p className="text-theme-xs text-gray/60 dark:text-gray-light/50 truncate mt-0.5">
                                Cartera compartida de la organización
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col items-end shrink-0 pl-4 border-l border-gray/15 dark:border-gray/30">
                        <span className="text-title-sm font-bold text-gray-dark dark:text-light-accent">
                            {clientsMetrics?.total}
                        </span>
                        <span className="text-theme-xs font-medium text-gray/70 dark:text-gray-light/60">
                            Activos: {clientsMetrics?.active}
                        </span>
                    </div>
                </article>

                {/* CARD 2: ESTATUS DE CLIENTES */}
                <article className="flex flex-col justify-between gap-3 p-4 sm:p-5 rounded-xl system-generic-border-shadow system-bg-theme-light-dark transition-all hover:shadow-theme-md">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="relative flex size-8 shrink-0 items-center justify-center rounded-xl bg-brand/10 dark:bg-brand-dark/30 text-brand dark:text-light border border-brand/20">
                                <Activity className="size-5 stroke-2" />
                            </div>
                            <div className="min-w-0">
                                <h3 className="text-theme-sm font-semibold text-gray-dark dark:text-light-accent truncate">
                                    Estatus de cartera
                                </h3>
                            </div>
                        </div>
                    </div>

                    <div className="shrink-0">
                        <div className="flex flex-wrap gap-2 justify-evenly">
                            <Badge variant="light" color="success">
                                Activos: {clientsMetrics?.active} / {clientsMetrics?.total}
                            </Badge>
                            <Badge variant="light" color="warning">
                                Inactivos: {clientsMetrics?.inactive}
                            </Badge>
                            <Badge variant="light" color="error">
                                Bloqueados: {clientsMetrics?.blocked}
                            </Badge>
                        </div>
                    </div>

                    {/* Barra de progreso de clientes activos */}
                    <div className="w-full h-2.5 rounded-full bg-gray-light dark:bg-gray/60 overflow-hidden flex">
                        <div
                            style={{ width: `${clientsMetrics?.activePercentage || 0}%` }}
                            className="h-full bg-brand transition-all duration-500 rounded-full"
                        />
                    </div>
                </article>
            </section>
        </Fallback>
    );
}

export default memo(Metrics);
