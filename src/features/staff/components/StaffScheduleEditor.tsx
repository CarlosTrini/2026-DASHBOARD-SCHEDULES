'use client';

import React from "react";
import { Clock, Coffee, Copy, Plus, ReplaceIcon, X } from "lucide-react";
import type { StaffDaySchedule } from "@/types/systemTypes";
import { TRANSLATE_DAYS } from "@/utils/constants";
import Switch from "@/components/form/switch/Switch";
import Input from "@/components/form/input/InputField";
import Tooltip from "@/components/ui/tooltip/Tooltip";
import Badge from "@/components/ui/badge/Badge";

interface Props {
    schedules: StaffDaySchedule[];
    onChange: (updatedSchedules: StaffDaySchedule[]) => void;
    error?: string;
}

const StaffScheduleEditor: React.FC<Props> = ({ schedules = [], onChange, error }) => {
    const activeDaysCount = schedules.filter((s) => s.isActive).length;
    const offDaysCount = schedules.length - activeDaysCount;

    const updateDay = (index: number, patch: Partial<StaffDaySchedule>) => {
        const next = schedules.map((item, i) =>
            i === index ? { ...item, ...patch } : item
        );
        onChange(next);
    };

    const handleToggleDay = (index: number) => {
        const current = schedules[index];
        if (!current) return;
        updateDay(index, { isActive: !current.isActive });
    };

    const handleAddBreak = (index: number) => {
        updateDay(index, {
            breakStartTime: "14:00",
            breakEndTime: "15:00",
        });
    };

    const handleRemoveBreak = (index: number) => {
        const next = schedules.map((item, i) => {
            if (i !== index) return item;
            const { breakStartTime, breakEndTime, ...rest } = item;
            return rest;
        });
        onChange(next);
    };

    const handleCopyToActiveDays = (sourceIndex: number) => {
        const source = schedules[sourceIndex];
        if (!source) return;

        const next = schedules.map((item, i) => {
            if (i === sourceIndex || !item.isActive) return item;
            const updated: StaffDaySchedule = {
                dayOfWeek: item.dayOfWeek,
                isActive: item.isActive,
                startTime: source.startTime,
                endTime: source.endTime,
            };
            if (source.breakStartTime && source.breakEndTime) {
                updated.breakStartTime = source.breakStartTime;
                updated.breakEndTime = source.breakEndTime;
            }
            return updated;
        });

        onChange(next);
    };

    return (
        <section className="xl:col-span-2 p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark shadow-theme-xs space-y-5">
            {/* Header de la sección */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray/10 dark:border-gray/20">
                <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-brand/80 text-light shrink-0">
                        <Clock className="size-5" />
                    </div>
                    <div>
                        <h3 className="text-base font-semibold text-gray-dark dark:text-light-accent">
                            Horario Laboral Semanal
                        </h3>
                        <p className="text-xs system-text-theme-light-gray">
                            Activa los días laborales, define la jornada y opcionalmente agrega hora de comida
                        </p>
                    </div>
                </div>

                <div className="flex sm:flex-col md:flex-row items-center gap-2 self-start sm:self-center">
                    <Badge size="sm" color="primary" dot={false}>
                        {activeDaysCount} laborales
                    </Badge>
                    <Badge size="sm" color="light" dot={false}>
                        {offDaysCount} descansos
                    </Badge>
                </div>
            </div>

            {/* Grid responsive de días */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3 mx-auto">
                {schedules.map((day, index) => {
                    const hasBreak = Boolean(day.breakStartTime && day.breakEndTime);

                    return (
                        <div
                            key={day.dayOfWeek}
                            className={`flex flex-col justify-between gap-3 p-3.5 rounded-xl border transition-colors ${day.isActive
                                ? "border-gray/15 dark:border-brand/60 bg-transparent hover:border-brand/35"
                                : "border-gray/10 dark:border-gray/15 bg-gray/5 dark:bg-white/3"
                                }`}
                        >
                            {/* 1. Header de la tarjeta del día: Switch + Acción rápida / Descanso */}
                            <div className="flex items-center justify-between  gap-2 ">
                                <Switch
                                    id={`schedule-day-${day.dayOfWeek}`}
                                    size="sm"
                                    defaultChecked={day.isActive}
                                    onChange={() => handleToggleDay(index)}
                                    label={TRANSLATE_DAYS[day.dayOfWeek]}
                                />

                                {day.isActive ? (
                                    <Tooltip content="Aplicar este horario a todos los días laborales">
                                        <button
                                            type="button"
                                            onClick={() => handleCopyToActiveDays(index)}
                                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-brand hover:bg-brand/10 dark:text-brand-light dark:hover:bg-brand/20 transition-colors cursor-pointer shrink-0"
                                            aria-label={`Aplicar horario de ${TRANSLATE_DAYS[day.dayOfWeek]} a todos los días laborales`}
                                        >
                                            <ReplaceIcon className="size-3.5" />
                                            <span>Replicar</span>
                                        </button>
                                    </Tooltip>
                                ) : (
                                    <span className="text-xs italic system-text-theme-light-gray">
                                        Día de descanso
                                    </span>
                                )}
                            </div>

                            {/* 2. Selectores de horario (solo si labora) */}
                            {day.isActive && (
                                <div className="space-y-2.5 pt-2.5 border-t border-gray/10 dark:border-gray/20 ">
                                    {/* Jornada laboral */}
                                    <div className="space-y-1">
                                        <span className="block text-xs font-medium system-text-theme-light-gray">
                                            Jornada
                                        </span>
                                        <div className="flex  items-center gap-2">
                                            <div className="flex-1 min-w-0">
                                                <Input
                                                    type="time"
                                                    size="sm"
                                                    value={day.startTime}
                                                    onChange={(e) => updateDay(index, { startTime: e.target.value })}
                                                    aria-label={`Hora inicio ${TRANSLATE_DAYS[day.dayOfWeek]}`}
                                                />
                                            </div>
                                            <span className="text-xs system-text-theme-light-gray shrink-0">a</span>
                                            <div className="flex-1 min-w-0">
                                                <Input
                                                    type="time"
                                                    size="sm"
                                                    value={day.endTime}
                                                    onChange={(e) => updateDay(index, { endTime: e.target.value })}
                                                    aria-label={`Hora fin ${TRANSLATE_DAYS[day.dayOfWeek]}`}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Receso / Comida */}
                                    {hasBreak ? (
                                        <div className="space-y-1">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="flex items-center gap-1 text-xs font-medium system-text-theme-light-gray">
                                                    <Coffee className="size-3.5 text-orange" />
                                                    Comida
                                                </span>
                                                <Tooltip content="Quitar horario de comida">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveBreak(index)}
                                                        className="p-1 rounded-lg text-gray hover:text-error hover:bg-error/10 transition-colors cursor-pointer"
                                                        aria-label="Quitar comida"
                                                    >
                                                        <X className="size-3.5" />
                                                    </button>
                                                </Tooltip>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <div className="flex-1 min-w-0">
                                                    <Input
                                                        type="time"
                                                        size="sm"
                                                        value={day.breakStartTime || ""}
                                                        onChange={(e) =>
                                                            updateDay(index, { breakStartTime: e.target.value })
                                                        }
                                                        aria-label={`Inicio comida ${TRANSLATE_DAYS[day.dayOfWeek]}`}
                                                    />
                                                </div>
                                                <span className="text-xs system-text-theme-light-gray shrink-0">a</span>
                                                <div className="flex-1 min-w-0">
                                                    <Input
                                                        type="time"
                                                        size="sm"
                                                        value={day.breakEndTime || ""}
                                                        onChange={(e) =>
                                                            updateDay(index, { breakEndTime: e.target.value })
                                                        }
                                                        aria-label={`Fin comida ${TRANSLATE_DAYS[day.dayOfWeek]}`}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => handleAddBreak(index)}
                                            className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg border border-dashed border-gray/25 dark:border-gray/30 text-xs font-medium text-gray hover:text-brand hover:border-brand/40 hover:bg-brand/5 dark:text-gray-light dark:hover:text-brand-light transition-colors cursor-pointer"
                                        >
                                            <Plus className="size-3.5" />
                                            <Coffee className="size-3.5" />
                                            <span>Agregar comida</span>
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {error && <p className="text-xs text-error dark:text-error mt-1">{error}</p>}
        </section>
    );
};

export default StaffScheduleEditor;
