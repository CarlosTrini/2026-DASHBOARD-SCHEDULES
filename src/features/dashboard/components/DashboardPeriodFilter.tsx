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
import { CalendarRange } from "lucide-react";
import type { DateRangeFilter } from "../services";
import DatePicker from "@/components/form/picker/date-picker";

export type DashboardPeriodPreset = "today" | "week" | "month" | "year" | "custom";

export const PERIOD_OPTIONS: Array<{ value: DashboardPeriodPreset; label: string }> = [
    { value: "today", label: "Hoy" },
    { value: "week", label: "Semana actual" },
    { value: "month", label: "Mes actual" },
    { value: "year", label: "Año actual" },
    { value: "custom", label: "Rango personalizado" },
];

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

const DashboardPeriodFilter = ({
    preset,
    range,
    onPresetChange,
    onRangeChange,
}: Props) => {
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

    return (
        <div className="rounded-2xl border system-generic-border-shadow system-bg-theme-light-dark px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-gray-dark dark:text-light-accent">
                <CalendarRange className="size-4 text-brand dark:text-brand-light shrink-0" />
                <span>Periodo de análisis:</span>
                <span className="font-normal system-text-theme-muted">
                    {startLabel === endLabel ? startLabel : `${startLabel} → ${endLabel}`}
                </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
                <select
                    value={preset}
                    onChange={(e) =>
                        handleSelectPreset(e.target.value as DashboardPeriodPreset)
                    }
                    aria-label="Seleccionar periodo de análisis"
                    className="h-8 px-3 text-xs rounded-lg border border-gray-light dark:border-gray-dark bg-light dark:bg-gray-dark text-gray-dark dark:text-light-accent focus:outline-none focus:border-brand cursor-pointer"
                >
                    {PERIOD_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {opt.label}
                        </option>
                    ))}
                </select>

                {preset === "custom" && (
                    <div className="w-56">
                        <DatePicker
                            id="dashboard-range-picker"
                            mode="range"
                            size="sm"
                            placeholder="Elige 1 día o rango..."
                            defaultDate={[startLabel, endLabel]}
                            onChange={handleFlatpickrChange}
                        />
                    </div>
                )}
            </div>
        </div>
    );
};

export default DashboardPeriodFilter;
