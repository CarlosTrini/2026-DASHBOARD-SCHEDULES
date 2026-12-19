'use client';

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import LayoutMainDashboard from "@/layout/LayoutMainDashboard";
import Alert from "@/components/ui/alert/Alert";
import DashboardHeader from "./components/DashboardHeader";
import DashboardPeriodFilter, { resolvePresetRange } from "./components/DashboardPeriodFilter";
import DashboardKpis from "./components/DashboardKpis";
import IncomeSummaryTable from "./components/IncomeSummaryTable";
import DashboardOperations from "./components/DashboardOperations";
import DashboardCharts from "./components/DashboardCharts";
import MultiHeadquartersSummary from "./components/MultiHeadquartersSummary";
import type { DateRangeFilter } from "@/types/apiTypes";
import type { DashboardPeriodPreset, Feedback } from "@/types/systemTypes";
import { PERIOD_DASHBOARD_CATALOG } from "@/utils/systemCatalogs";

const DashboardView = () => {
    const queryClient = useQueryClient();

    // STATES DE PERIODO, MODALES Y FEEDBACK
    const [periodPreset, setPeriodPreset] = useState<DashboardPeriodPreset>("month");
    const [dateRange, setDateRange] = useState<DateRangeFilter>(() =>
        resolvePresetRange("month")
    );

    const [feedback, setFeedback] = useState<Feedback>(null);

    // Invalida las queries del dashboard cuando se crea, edita o actualiza una cita/cliente
    const refreshDashboardQueries = () => {
        queryClient.invalidateQueries({ queryKey: ["dashboard-kpis"] });
        queryClient.invalidateQueries({ queryKey: ["dashboard-income-summary"] });
        queryClient.invalidateQueries({ queryKey: ["dashboard-operations"] });
        queryClient.invalidateQueries({ queryKey: ["dashboard-charts"] });
        queryClient.invalidateQueries({ queryKey: ["dashboard-headquarters-summary"] });
    };

    const currentPeriodLabel =
        PERIOD_DASHBOARD_CATALOG.find((opt) => opt.value === periodPreset)?.label || "Periodo";

    return (
        <>
            <LayoutMainDashboard pageTitle="Dashboard">
                <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-1 space-y-5 pb-6">
                    <DashboardHeader
                        refreshDashboardQueries={refreshDashboardQueries}
                        setFeedback={setFeedback}
                    />

                    <DashboardPeriodFilter
                        preset={periodPreset}
                        range={dateRange}
                        onPresetChange={setPeriodPreset}
                        onRangeChange={setDateRange}
                    />

                    <DashboardKpis range={dateRange} periodLabel={currentPeriodLabel} />

                    <IncomeSummaryTable />

                    <DashboardOperations
                        refreshDashboardQueries={refreshDashboardQueries}
                        setFeedback={setFeedback}
                    />

                    <DashboardCharts range={dateRange} />

                    <MultiHeadquartersSummary />
                </div>
            </LayoutMainDashboard>





            {/* ALERTA DE FEEDBACK ÚNICA PARA TODO EL DASHBOARD */}
            {feedback && (
                <Alert
                    title={feedback.variant === "success" ? "¡Listo!" : "¡Ups!"}
                    message={feedback.message}
                    variant={feedback.variant}
                    timer={2500}
                    position="bottom-right"
                    onClose={() => setFeedback(null)}
                />
            )}
        </>
    );
};

export default DashboardView;
