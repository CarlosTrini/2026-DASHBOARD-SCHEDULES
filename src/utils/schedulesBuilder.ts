import type { Days, StaffDaySchedule } from "@/types/systemTypes";
import { ALL_WEEK_DAYS } from "./constants";

// Helper para construir horarios semanales del personal (alternando descansos o turnos de 4h tipo becario)
export const buildStaffSchedule = (
    daysOff: Days[],
    startTime: string = "09:00",
    endTime: string = "18:00",
    breakStartTime?: string,
    breakEndTime?: string
): StaffDaySchedule[] =>
    ALL_WEEK_DAYS.map((dayOfWeek) => {
        const isActive = !daysOff.includes(dayOfWeek);
        return {
            dayOfWeek,
            isActive,
            startTime,
            endTime,
            ...(isActive && breakStartTime && breakEndTime
                ? { breakStartTime, breakEndTime }
                : {}),
        };
    });