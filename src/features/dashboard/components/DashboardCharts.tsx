'use client';

import dynamic from "next/dynamic";
import type { ApexOptions } from "apexcharts";
import { BarChart3, PieChart } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { DashboardActionService } from "../services";
import type { DateRangeFilter } from "@/types/apiTypes";
import type { StatusAppointment } from "@/types/systemTypes";
import { useHeadquarterStore } from "@/store/useHeadquarterStore";
import { useUserStore } from "@/store/useUserStore";
import { useTheme } from "@/context/ThemeContext";
import Fallback from "@/components/fallbackQuery/Fallback";
import Skeleton from "@/components/skeleton/Skeleton";

// Carga dinámica sin SSR porque ApexCharts requiere acceso a window/document
const ReactApexChart = dynamic(() => import("react-apexcharts"), {
    ssr: false,
});

// Paleta alineada con las variables de src/app/globals.css
const STATUS_CHART_COLOR: Record<StatusAppointment, string> = {
    confirmed: "#0284c7", // --color-blue-light
    completed: "#10b981", // --color-success
    in_progress: "#6366f1", // --color-brand
    pending: "#f59e0b", // --color-warning
    rescheduled: "#64748b", // --color-gray
    no_show: "#f97316", // --color-orange
    cancelled: "#ef4444", // --color-error
};

interface Props {
    range: DateRangeFilter;
}

const DashboardCharts = ({ range }: Props) => {
    const { currentHeadquarter } = useHeadquarterStore();
    const { userInfo } = useUserStore();
    const { theme } = useTheme();
    const isDark = theme === "dark";

    const {
        data: charts,
        isLoading,
        isError,
        refetch,
    } = useQuery({
        queryKey: [
            "dashboard-charts",
            currentHeadquarter?.id,
            userInfo?.idOrganization,
            range.startDate,
            range.endDate,
        ],
        queryFn: () =>
            DashboardActionService.getDashboardCharts(
                currentHeadquarter?.id,
                userInfo?.idOrganization,
                range
            ),
        placeholderData: (previousData) => previousData,
    });

    const textColor = isDark ? "#e2e8f0" : "#0f172a";
    const mutedColor = isDark ? "#94a3b8" : "#64748b";
    const gridBorderColor = isDark ? "rgba(255,255,255,0.08)" : "rgba(100,116,139,0.16)";

    const donutOptions: ApexOptions = {
        chart: {
            type: "donut",
            background: "transparent",
            fontFamily: "Outfit, sans-serif",
            toolbar: { show: false },
        },
        labels: charts?.statusDistribution.labels || [],
        colors: (charts?.statusDistribution.statuses || []).map(
            (st) => STATUS_CHART_COLOR[st]
        ),
        legend: {
            position: "bottom",
            labels: { colors: textColor },
            fontSize: "12px",
        },
        stroke: { show: false },
        dataLabels: { enabled: false },
        tooltip: { theme: isDark ? "dark" : "light" },
        plotOptions: {
            pie: {
                donut: {
                    size: "68%",
                    labels: {
                        show: true,
                        total: {
                            show: true,
                            label: "Citas",
                            color: mutedColor,
                            fontSize: "12px",
                        },
                        value: {
                            color: textColor,
                            fontSize: "20px",
                            fontWeight: 700,
                        },
                    },
                },
            },
        },
    };

    const barOptions: ApexOptions = {
        chart: {
            type: "bar",
            background: "transparent",
            fontFamily: "Outfit, sans-serif",
            toolbar: { show: false },
        },
        colors: ["#6366f1"], // --color-brand
        plotOptions: {
            bar: {
                horizontal: true,
                borderRadius: 6,
                barHeight: "55%",
            },
        },
        dataLabels: { enabled: false },
        grid: {
            borderColor: gridBorderColor,
            strokeDashArray: 4,
        },
        xaxis: {
            categories: charts?.topServices.labels || [],
            labels: {
                style: { colors: mutedColor, fontSize: "11px" },
            },
            axisBorder: { show: false },
            axisTicks: { show: false },
        },
        yaxis: {
            labels: {
                style: { colors: textColor, fontSize: "11px" },
                maxWidth: 160,
            },
        },
        tooltip: { theme: isDark ? "dark" : "light" },
    };

    const LoaderCharts = () => (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" aria-hidden={true}>
            {[1, 2].map((item) => (
                <Skeleton
                    key={`dashboard-chart-skeleton-${item}`}
                    type="container"
                    className="p-5 space-y-4"
                >
                    <Skeleton type="text" className="w-1/3 h-5" />
                    <Skeleton type="text" className="w-full h-56 rounded-xl" />
                </Skeleton>
            ))}
        </div>
    );

    return (
        <Fallback
            id="dashboard-charts-fallback"
            data={charts}
            isLoading={isLoading}
            isError={isError}
            customLoader={<LoaderCharts />}
            onRetry={() => refetch()}
        >
            {charts && (
                <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* GRÁFICA 1: ESTATUS DE CITAS */}
                    <article className="rounded-2xl border system-generic-border-shadow system-bg-theme-light-dark p-5 flex flex-col gap-3">
                        <div className="flex items-center gap-2 pb-2 border-b border-gray/15 dark:border-white/10">
                            <PieChart className="size-4 text-brand dark:text-brand-light" />
                            <h3 className="text-sm font-bold text-gray-dark dark:text-light-accent">
                                Distribución de citas por estatus
                            </h3>
                        </div>

                        {charts.statusDistribution.series.length === 0 ? (
                            <p className="py-16 text-center text-xs system-text-theme-muted">
                                Sin datos suficientes para graficar en esta sede.
                            </p>
                        ) : (
                            <ReactApexChart
                                options={donutOptions}
                                series={charts.statusDistribution.series}
                                type="donut"
                                height={260}
                            />
                        )}
                    </article>

                    {/* GRÁFICA 2: TOP SERVICIOS MÁS SOLICITADOS */}
                    <article className="rounded-2xl border system-generic-border-shadow system-bg-theme-light-dark p-5 flex flex-col gap-3">
                        <div className="flex items-center gap-2 pb-2 border-b border-gray/15 dark:border-white/10">
                            <BarChart3 className="size-4 text-brand dark:text-brand-light" />
                            <h3 className="text-sm font-bold text-gray-dark dark:text-light-accent">
                                Top servicios más solicitados
                            </h3>
                        </div>

                        {charts.topServices.quantities.length === 0 ? (
                            <p className="py-16 text-center text-xs system-text-theme-muted">
                                Sin servicios agendados en esta sede.
                            </p>
                        ) : (
                            <ReactApexChart
                                options={barOptions}
                                series={[
                                    {
                                        name: "Solicitudes",
                                        data: charts.topServices.quantities,
                                    },
                                ]}
                                type="bar"
                                height={260}
                            />
                        )}
                    </article>
                </section>
            )}
        </Fallback>
    );
};

export default DashboardCharts;
