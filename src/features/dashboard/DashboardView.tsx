'use client';

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { ScheduleEnriched } from "@/features/schedules/services";
import LayoutMainDashboard from "@/layout/LayoutMainDashboard";
import Alert from "@/components/ui/alert/Alert";
import AddOrEditScheduleModal from "@/features/schedules/components/AddOrEditScheduleModal";
import ScheduleDetailModal from "@/features/schedules/components/ScheduleDetailModal";
import AddOrEditClientModal from "@/features/clients/components/AddOrEditClientModal";
import DashboardHeader from "./components/DashboardHeader";
import DashboardPeriodFilter, {
    PERIOD_OPTIONS,
    resolvePresetRange,
    type DashboardPeriodPreset,
} from "./components/DashboardPeriodFilter";
import DashboardKpis from "./components/DashboardKpis";
import IncomeSummaryTable from "./components/IncomeSummaryTable";
import DashboardOperations from "./components/DashboardOperations";
import DashboardCharts from "./components/DashboardCharts";
import MultiHeadquartersSummary from "./components/MultiHeadquartersSummary";
import type { DateRangeFilter } from "./services";

const DashboardView = () => {
    const queryClient = useQueryClient();

    // STATES DE PERIODO, MODALES Y FEEDBACK
    const [periodPreset, setPeriodPreset] = useState<DashboardPeriodPreset>("month");
    const [dateRange, setDateRange] = useState<DateRangeFilter>(() =>
        resolvePresetRange("month")
    );
    const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
    const [scheduleToEdit, setScheduleToEdit] = useState<ScheduleEnriched | null>(null);
    const [selectedSchedule, setSelectedSchedule] = useState<ScheduleEnriched | null>(null);
    const [isClientModalOpen, setIsClientModalOpen] = useState(false);
    const [feedback, setFeedback] = useState<{
        variant: "success" | "error";
        message: string;
    } | null>(null);

    // Invalida las queries del dashboard cuando se crea, edita o actualiza una cita/cliente
    const refreshDashboardQueries = () => {
        queryClient.invalidateQueries({ queryKey: ["dashboard-kpis"] });
        queryClient.invalidateQueries({ queryKey: ["dashboard-income-summary"] });
        queryClient.invalidateQueries({ queryKey: ["dashboard-operations"] });
        queryClient.invalidateQueries({ queryKey: ["dashboard-charts"] });
        queryClient.invalidateQueries({ queryKey: ["dashboard-headquarters-summary"] });
    };

    const currentPeriodLabel =
        PERIOD_OPTIONS.find((opt) => opt.value === periodPreset)?.label || "Periodo";

    const handleOpenNewSchedule = () => {
        setScheduleToEdit(null);
        setIsScheduleModalOpen(true);
    };

    const handleOpenEditSchedule = (schedule: ScheduleEnriched) => {
        setScheduleToEdit(schedule);
        setIsScheduleModalOpen(true);
    };

    return (
        <>
            <LayoutMainDashboard pageTitle="Dashboard">
                <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-1 space-y-5 pb-6">
                    <DashboardHeader
                        onNewSchedule={handleOpenNewSchedule}
                        onNewClient={() => setIsClientModalOpen(true)}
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
                        onSelectSchedule={(schedule) => setSelectedSchedule(schedule)}
                    />

                    <DashboardCharts range={dateRange} />

                    <MultiHeadquartersSummary />
                </div>
            </LayoutMainDashboard>

            {/* MODAL NUEVA / EDITAR CITA */}
            <AddOrEditScheduleModal
                isOpen={isScheduleModalOpen}
                onClose={() => setIsScheduleModalOpen(false)}
                scheduleToEdit={scheduleToEdit}
                onSuccessFeedback={(message) => {
                    refreshDashboardQueries();
                    setFeedback({ variant: "success", message });
                }}
                onErrorFeedback={(message) => setFeedback({ variant: "error", message })}
            />

            {/* MODAL DETALLE DE CITA */}
            <ScheduleDetailModal
                schedule={selectedSchedule}
                onClose={() => setSelectedSchedule(null)}
                onEdit={handleOpenEditSchedule}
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

            {/* ALERTA DE FEEDBACK */}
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
