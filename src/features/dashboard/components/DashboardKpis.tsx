'use client';

import {
    CalendarCheck2,
    CheckCircle2,
    DollarSign,
    Users,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { DashboardActionService } from "../services";
import type { DateRangeFilter } from "@/types/apiTypes";
import { useHeadquarterStore } from "@/store/useHeadquarterStore";
import { useUserStore } from "@/store/useUserStore";
import { formatCurrency } from "@/utils/utils";
import Fallback from "@/components/fallbackQuery/Fallback";
import Skeleton from "@/components/skeleton/Skeleton";
import Badge from "@/components/ui/badge/Badge";

interface Props {
    range: DateRangeFilter;
    periodLabel: string;
}

const DashboardKpis = ({ range, periodLabel }: Props) => {
    const { currentHeadquarter } = useHeadquarterStore();
    const { userInfo } = useUserStore();

    const {
        data: kpis,
        isLoading,
        isError,
        refetch,
    } = useQuery({
        queryKey: [
            "dashboard-kpis",
            currentHeadquarter?.id,
            userInfo?.idOrganization,
            range.startDate,
            range.endDate,
        ],
        queryFn: () =>
            DashboardActionService.getDashboardKpis(
                currentHeadquarter?.id,
                userInfo?.idOrganization,
                range
            ),
        placeholderData: (previousData) => previousData,
    });

    const LoaderKpis = () => (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" aria-hidden={true}>
            {[1, 2, 3, 4].map((item) => (
                <Skeleton
                    key={`dashboard-kpi-skeleton-${item}`}
                    type="container"
                    className="p-5 flex flex-col gap-3"
                >
                    <Skeleton type="text" className="w-1/2 h-4" />
                    <Skeleton type="text" className="w-1/3 h-7" />
                    <Skeleton type="text" className="w-3/4 h-3" />
                </Skeleton>
            ))}
        </div>
    );

    return (
        <Fallback
            id="dashboard-kpis-fallback"
            data={kpis}
            isLoading={isLoading}
            isError={isError}
            customLoader={<LoaderKpis />}
            onRetry={() => refetch()}
            errorPlaceholder={
                <div className="flex justify-center">
                    <Badge variant="light" color="error">
                        No se pudieron cargar los indicadores
                    </Badge>
                </div>
            }
        >
            {kpis && (
                <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    {/* KPI 1: CITAS DEL PERIODO */}
                    <article className="p-5 rounded-xl border system-generic-border-shadow system-bg-theme-light-dark flex flex-col justify-between gap-3 transition-all hover:shadow-theme-md">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold uppercase tracking-wider text-brand dark:text-brand-light truncate">
                                Citas ({periodLabel})
                            </span>
                            <div className="flex size-9 items-center justify-center rounded-xl bg-brand/10 dark:bg-brand-dark/30 text-brand dark:text-brand-light border border-brand/20">
                                <CalendarCheck2 className="size-4" />
                            </div>
                        </div>
                        <div className="text-2xl font-bold text-gray-dark dark:text-light-accent">
                            {kpis.periodTotal}
                        </div>
                        <div className="flex flex-wrap gap-1.5 text-[11px] system-text-theme-muted">
                            <span>{kpis.periodConfirmed} conf.</span>
                            <span>•</span>
                            <span>{kpis.periodInProgress} en curso</span>
                            <span>•</span>
                            <span>{kpis.periodPending} pend.</span>
                        </div>
                    </article>

                    {/* KPI 2: INGRESOS */}
                    <article className="p-5 rounded-xl border system-generic-border-shadow system-bg-theme-light-dark flex flex-col justify-between gap-3 transition-all hover:shadow-theme-md">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold uppercase tracking-wider text-success dark:text-success">
                                Ingresos cobrados
                            </span>
                            <div className="flex size-9 items-center justify-center rounded-xl bg-success/10 dark:bg-success-dark/30 text-success border border-success/20">
                                <DollarSign className="size-4" />
                            </div>
                        </div>
                        <div className="text-2xl font-bold text-gray-dark dark:text-light-accent">
                            {formatCurrency(kpis.paidRevenue)}
                        </div>
                        <p className="text-[11px] system-text-theme-muted">
                            Por cobrar: <span className="font-semibold text-warning">{formatCurrency(kpis.pendingRevenue)}</span>
                        </p>
                    </article>

                    {/* KPI 3: ASISTENCIA */}
                    <article className="p-5 rounded-xl border system-generic-border-shadow system-bg-theme-light-dark flex flex-col justify-between gap-3 transition-all hover:shadow-theme-md">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold uppercase tracking-wider text-blue-light">
                                Asistencia efectiva
                            </span>
                            <div className="flex size-9 items-center justify-center rounded-xl bg-blue-light/10 dark:bg-blue-light-dark/30 text-blue-light border border-blue-light/20">
                                <CheckCircle2 className="size-4" />
                            </div>
                        </div>
                        <div className="text-2xl font-bold text-gray-dark dark:text-light-accent">
                            {kpis.attendanceRate}%
                        </div>
                        <p className="text-[11px] system-text-theme-muted">
                            Canceladas / No-show: <span className="font-semibold text-error">{kpis.noShowAndCancelled}</span>
                        </p>
                    </article>

                    {/* KPI 4: EQUIPO DISPONIBLE HOY */}
                    <article className="p-5 rounded-xl border system-generic-border-shadow system-bg-theme-light-dark flex flex-col justify-between gap-3 transition-all hover:shadow-theme-md">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold uppercase tracking-wider text-warning dark:text-warning">
                                Equipo activo hoy
                            </span>
                            <div className="flex size-9 items-center justify-center rounded-xl bg-warning/10 dark:bg-warning-dark/30 text-warning border border-warning/20">
                                <Users className="size-4" />
                            </div>
                        </div>
                        <div className="text-2xl font-bold text-gray-dark dark:text-light-accent">
                            {kpis.staffWorkingToday}{" "}
                            <span className="text-sm font-medium system-text-theme-muted">
                                / {kpis.totalBranchStaff}
                            </span>
                        </div>
                        <p className="text-[11px] system-text-theme-muted">
                            Laborando hoy en la sede actual
                        </p>
                    </article>
                </section>
            )}
        </Fallback>
    );
};

export default DashboardKpis;
