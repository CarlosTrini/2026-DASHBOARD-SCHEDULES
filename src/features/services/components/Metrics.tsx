'use client';
import { Activity, ListCheck } from 'lucide-react';
import { memo } from "react";
import { useQuery } from '@tanstack/react-query';
import { ServicesActionService } from '../services';
import Fallback from '@/components/fallbackQuery/Fallback';
import Skeleton from '@/components/skeleton/Skeleton';
import { useHeadquarterStore } from '@/store/useHeadquarterStore';
import Badge from '@/components/ui/badge/Badge';

function Metrics() {

    // STORE
    const { currentHeadquarter } = useHeadquarterStore();

    // QUERY
    const { data: servicesMetrics, isLoading, isError } = useQuery({
        queryKey: ['services-metrics', currentHeadquarter?.id!],
        queryFn: () => ServicesActionService.getServiceMetrics(currentHeadquarter?.id!),
        placeholderData: (previousData) => previousData, // ✅ ESTA LÍNEA ELIMINA EL FLASHAZO
    });


    // RENDERS

    // LOADER SKELETON
    const LoaderMetrics = () => (
        <div className='w-full grid grid-cols-1 md:grid-cols-2 gap-4 mb-5' aria-hidden={true}>
            {
                [1, 2].map((s) =>
                    <Skeleton key={`metrics-loader-skeleton-${s}`} type='container' className=" flex flex-col gap-2">
                        <Skeleton type='text' className='w-[25%] h-5' />
                        <Skeleton type='text' className='w-full h-5' />
                    </Skeleton>
                )
            }
        </div>
    );

    return (

        <Fallback
            id='services-metrics-fallback'
            isLoading={isLoading}
            isError={isError}
            data={servicesMetrics}
            customLoader={<LoaderMetrics />}
            errorPlaceholder={<div className='flex justify-center'><Badge variant='light' color='error'> <p className='text-center text-error italic font-light'>No se pudieron obtener las métricas</p></Badge></div>}
        >

            <section className="w-full grid grid-cols-1 sm:grid-cols-2 gap-4 mb-3 sm:mb-0">
                {/* CARD 1: TOTAL DE PERSONAL */}
                <article className="relative flex items-center justify-between gap-4 p-4 sm:p-5 rounded-xl border system-generic-border-shadow system-bg-theme-light-dark overflow-hidden transition-all hover:shadow-theme-md">
                    <div className="flex items-center gap-4 min-w-0">
                        <div className="relative flex size-13 shrink-0 items-center justify-center rounded-xl bg-warning/10 dark:bg-warning-dark/30 text-warning dark:text-light border border-warning/20">
                            <ListCheck className="size-6 stroke-2" />
                            <span className="absolute -top-1 -right-1 size-3 rounded-full bg-warning border-2 border-light-accent dark:border-gray-dark" />
                        </div>

                        <div className="flex flex-col min-w-0">
                            <span className="text-theme-xs font-semibold uppercase tracking-wider text-brand dark:text-brand-light truncate">
                                Servicios registrado
                            </span>

                            <p className="text-theme-xs text-gray/60 dark:text-gray-light/50 truncate mt-0.5">
                                {currentHeadquarter?.name || "Sede actual"}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col items-end shrink-0 pl-4 border-l border-gray/15 dark:border-gray/30">
                        <span className="text-title-sm font-bold text-gray-dark dark:text-light-accent">
                            {servicesMetrics?.total}
                        </span>
                        <span className="text-theme-xs font-medium text-gray/70 dark:text-gray-light/60">
                            Disponibles: {servicesMetrics?.available}
                        </span>
                    </div>
                </article>

                {/* CARD 2: SERVICIOS */}
                <article className="flex flex-col justify-between gap-3 p-4 sm:p-5 rounded-xl system-generic-border-shadow system-bg-theme-light-dark transition-all hover:shadow-theme-md">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="relative flex size-8 shrink-0 items-center justify-center rounded-xl bg-warning/10 dark:bg-warning-dark/30 text-warning dark:text-light border border-warning/20">
                                <Activity className="size-5 stroke-2" />
                            </div>
                            <div className="min-w-0">
                                <h3 className="text-theme-sm font-semibold text-gray-dark dark:text-light-accent truncate">
                                    Estatus de servicios
                                </h3>
                            </div>
                        </div>

                    </div>
                    <div className="shrink-0">
                        <div className="flex gap-2 justify-evenly">
                            <Badge variant='light' color='success' >Disponibles: {servicesMetrics?.available} / {servicesMetrics?.total}</Badge>
                            <Badge variant='light' color='error' >No disponibles: {servicesMetrics?.unavailable} / {servicesMetrics?.total}</Badge>
                            <Badge variant='light' color='warning' >Con descuento: {servicesMetrics?.withDiscount} / {servicesMetrics?.total}</Badge>
                        </div>
                    </div>
                    {/* Barra de progreso de operatividad */}
                    <div className="w-full h-2.5 rounded-full bg-gray-light dark:bg-gray/60 overflow-hidden flex">
                        <div
                            style={{ width: `${servicesMetrics?.availablePercentage}%` }}
                            className="h-full bg-blue-light transition-all duration-500 rounded-full"
                        />
                    </div>
                </article>
            </section>
        </Fallback>
    );
} export default memo(Metrics);