'use client';

import {
    endOfDay,
    endOfMonth,
    endOfWeek,
    endOfYear,
    format,
    parseISO,
    startOfDay,
    startOfMonth,
    startOfWeek,
    startOfYear,
} from "date-fns";
import { CalendarRange, SlidersHorizontal } from "lucide-react";
import type { DateRangeFilter } from "@/types/apiTypes";
import DatePicker from "@/components/form/picker/date-picker";
import type { DashboardPeriodPreset } from "@/types/systemTypes";
import { PERIOD_DASHBOARD_CATALOG } from "@/utils/systemCatalogs";
import { getDateInfo } from "@/utils/dates";
import { useIsMobile } from "@/hooks/useIsMobile";




// Convierte un preset rápido en un rango ISO [startDate, endDate]
export const resolvePresetRange = (
    preset: Exclude<DashboardPeriodPreset, "custom">
): DateRangeFilter => {
    const now = new Date();
    switch (preset) {
        case "today":
            return {
                startDate: startOfDay(now).toISOString(),
                endDate: endOfDay(now).toISOString(),
            };
        case "week":
            return {
                startDate: startOfWeek(now, { weekStartsOn: 1 }).toISOString(),
                endDate: endOfWeek(now, { weekStartsOn: 1 }).toISOString(),
            };
        case "year":
            return {
                startDate: startOfYear(now).toISOString(),
                endDate: endOfYear(now).toISOString(),
            };
        case "month":
        default:
            return {
                startDate: startOfMonth(now).toISOString(),
                endDate: endOfMonth(now).toISOString(),
            };
    }
};

interface Props {
    preset: DashboardPeriodPreset;
    range: DateRangeFilter;
    onPresetChange: (preset: DashboardPeriodPreset) => void;
    onRangeChange: (range: DateRangeFilter) => void;
}



// RENDERS 

const DashboardPeriodFilter = ({
    preset,
    range,
    onPresetChange,
    onRangeChange,
}: Props) => {

    // HOOKS
    const { isMobile } = useIsMobile();


    // FUNCTIONS
    const handleSelectPreset = (value: DashboardPeriodPreset) => {
        onPresetChange(value);
        if (value !== "custom") {
            onRangeChange(resolvePresetRange(value));
        }
    };

    // Flatpickr en mode="range" usa 2 clics (inicio y fin; 2 clics en el mismo día = 1 solo día)
    // Esperamos a tener ambas fechas (length === 2) para aplicar el filtro sin cerrar el calendario antes de tiempo
    const handleFlatpickrChange = (selectedDates: Date[]) => {
        if (selectedDates.length === 2) {
            onRangeChange({
                startDate: startOfDay(selectedDates[0]).toISOString(),
                endDate: endOfDay(selectedDates[1]).toISOString(),
            });
        }
    };

    const startLabel = format(parseISO(range.startDate), "yyyy-MM-dd");
    const endLabel = format(parseISO(range.endDate), "yyyy-MM-dd");
    // const startLabel = getDateInfo(range.startDate).dateShort;
    // const endLabel = getDateInfo(range.endDate).dateShort;



    return (
        <div className="space-y-2.5">
            {/* BLOQUE 1: INDICADOR DEL PERIODO ACTIVO */}
            <div
                role="region"
                aria-label="Periodo seleccionado del dashboard"
                className="flex flex-col sm:items-center justify-between gap-2 px-1 my-5"
            >
                <div className="flex items-center gap-2">
                    <span className="inline-flex items-center text-md md:text-xl  gap-1.5 font-semibold italic text-gray-dark dark:text-light-accent">
                        <CalendarRange className="size-4 text-brand dark:text-brand-light shrink-0" />
                        Información correspondiente al periodo:
                    </span>
                </div>

                <div className="mx-auto">

                    <span className="inline-flex w-fit items-center gap-1.5 px-3 py-1 rounded-full bg-brand/10 dark:bg-brand/20 border border-brand/25 text-[15px] font-semibold text-brand-dark dark:text-brand-light">
                        {startLabel === endLabel
                            ? startLabel
                            : <span><span>{startLabel}</span> <span className="text-light">al</span> <span>{endLabel}</span></span>}
                    </span>
                </div>
            </div>

            {/* BLOQUE 2: CONTROLES INTERACTIVOS DE FILTRO */}
            <div
                role="region"
                aria-label="Filtro de periodo del dashboard"
                className="rounded-xl border border-dashed border-brand/50 dark:border-brand/45 bg-brand/5 dark:bg-brand/15 px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
            >
                <div className="flex items-center text-lg gap-1.5  font-semibold italic text-brand dark:text-brand-light shrink-0">
                    <SlidersHorizontal className="size-5 shrink-0" />
                    <span>Filtrar métricas</span>
                </div>

                <div className="flex flex-col items-start sm:items-center gap-2.5">
                    <div
                        role="group"
                        aria-label="Seleccionar periodo de análisis"
                        className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-light-accent/90 dark:bg-black/50 border border-gray/15 dark:border-white/10 shadow-theme-xs"
                    >
                        {PERIOD_DASHBOARD_CATALOG.map((opt) => {
                            const isActive = preset === opt.value;
                            return (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() =>
                                        handleSelectPreset(opt.value as DashboardPeriodPreset)
                                    }
                                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${isActive
                                        ? "bg-brand text-light-accent shadow-xs"
                                        : "text-gray dark:text-gray-light hover:text-gray-dark dark:hover:text-light-accent hover:bg-brand/10"
                                        }`}
                                >
                                    {opt.label}
                                </button>
                            );
                        })}
                    </div>

                    {preset === "custom" && (
                        <div className="w-full sm:w-64 md:w-fit">
                            <DatePicker
                                id="dashboard-range-picker"
                                mode="range"
                                size="sm"
                                className="bg-light-accent! dark:bg-gray-dark!"
                                defaultDate={[startLabel, endLabel]}
                                onChange={handleFlatpickrChange}
                            />
                            <span className="block mt-1 text-[10px] text-center system-text-theme-muted">
                                1 clic inicio, 2do clic fin (2 veces = 1 día)
                            </span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default DashboardPeriodFilter;
