import Tooltip from "@/components/ui/tooltip/Tooltip";
import { Days, StaffDaySchedule } from "@/types/systemTypes";
import { TRANSLATE_DAYS } from "@/utils/constants";
import { getDateInfo } from "@/utils/dates";
import { Clock, House } from "lucide-react";
import { useEffect, useState } from "react";

const SHORT_DAYS: Record<Days, string> = {
    monday: "L",
    tuesday: "M",
    wednesday: "X",
    thursday: "J",
    friday: "V",
    saturday: "S",
    sunday: "D",
};

// Resumen compacto de horario semanal + tooltip con el detalle completo
const StaffScheduleCell = ({ schedules = [] }: { schedules?: StaffDaySchedule[] }) => {
    const [resumeToday, setResumeToday] = useState({
        isDayOff: false,
        time: ""
    });

    const getResumeToday = () => {
        const dayOfWeek = getDateInfo().dayOfWeek;
        const schedule = schedules.find((s) => s.dayOfWeek === dayOfWeek);

        if (schedule) {
            setResumeToday({
                isDayOff: !schedule.isActive,
                time: schedule.isActive ? `${schedule.startTime} - ${schedule.endTime}` : "Descanso"
            });
        }
    };

    useEffect(() => {
        getResumeToday();
    }, []);


    if (!schedules.length) {
        return <span className="text-xs italic text-gray/60 dark:text-gray-light/50">Sin horario</span>;
    }

    const tooltipDetail = (
        <div className="space-y-1 min-w-44 py-0.5 text-left">
            {schedules.map((s) =>
            (
                <div key={s.dayOfWeek} className="flex items-center justify-between gap-3 text-[11px]">
                    <span className="font-medium system-text-theme-light">
                        {TRANSLATE_DAYS[s.dayOfWeek]}
                    </span>
                    <span className={s.isActive ? "text-gray dark:text-gray-light" : "text-error/80 italic"}>
                        {s.isActive ? `${s.startTime} - ${s.endTime}` : "Descanso"}
                    </span>
                </div>
            )
            )}
        </div>
    );

    return (
        <Tooltip content={tooltipDetail} position="top">
            <div className="inline-flex flex-col items-center gap-1 cursor-default">
                <div className="flex items-center gap-0.5">
                    {schedules.map((s) => (
                        <span
                            key={s.dayOfWeek}
                            className={`flex size-5 items-center justify-center rounded text-[10px] font-bold ${s.isActive
                                ? "bg-brand/15 text-brand dark:bg-brand/25 dark:text-brand-light"
                                : "bg-gray/10 text-gray/40 dark:bg-white/5 dark:text-gray-light/30 border border-warning/30"
                                }`}
                        >
                            {SHORT_DAYS[s.dayOfWeek]}
                        </span>
                    )
                    )}
                </div>

                <span className="inline-flex items-center gap-1 text-[11px] text-gray dark:text-gray-light/80">
                    {
                        resumeToday.isDayOff ? <House className="size-3 text-warning/60 shrink-0" /> : <Clock className="size-3 text-gray/60 shrink-0" />
                    }



                    <p>{resumeToday.time}</p>
                </span>

            </div>
        </Tooltip>
    );
};


export default StaffScheduleCell;