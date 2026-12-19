'use client'

import type { EventClickInfo, EventDropInfo, DateClickInfo } from "@fullcalendar/react";

import FullCalendar from "@fullcalendar/react";
import monarchTheme from "@fullcalendar/react/themes/monarch";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import interactionPlugin from "@fullcalendar/react/interaction";
import listPlugin from "@fullcalendar/react/list";
import esLocale from "@fullcalendar/react/locales/es";
import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/monarch/theme.css";
import "@fullcalendar/react/themes/monarch/palettes/blue.css";

import { addMinutes, format, parseISO } from "date-fns";
import EmptyDataFilters from "@/components/common/EmptyDataFilters";
import type { BussinessHours, StatusAppointment } from "@/types/systemTypes";
import { useMemo } from "react";
import Fallback from "@/components/fallbackQuery/Fallback";
import Skeleton from "@/components/skeleton/Skeleton";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AppointmentsActionService } from "../services";
import type { AppointmentEnriched } from "@/types/apiTypes";
import { useHeadquarterStore } from "@/store/useHeadquarterStore";
import { useUserStore } from "@/store/useUserStore";

const STATUS_EVENT_COLORS: Record<
    StatusAppointment,
    { bg: string; border: string; text: string }
> = {
    pending: { bg: "#fef3c7", border: "#f59e0b", text: "#92400e" },
    confirmed: { bg: "#e0f2fe", border: "#0284c7", text: "#075985" },
    in_progress: { bg: "#e0e7ff", border: "#6366f1", text: "#3730a3" },
    completed: { bg: "#d1fae5", border: "#10b981", text: "#065f46" },
    cancelled: { bg: "#fee2e2", border: "#ef4444", text: "#991b1b" },
    no_show: { bg: "#ffedd5", border: "#f97316", text: "#9a3412" },
    rescheduled: { bg: "#e2e8f0", border: "#64748b", text: "#334155" },
};

interface Props {
    applyFilters: (items: AppointmentEnriched[]) => AppointmentEnriched[];
    staffFilter: string;
    setFeedback: (feedback: { variant: "success" | "error"; message: string } | null) => void;
    handleOpenCreate: (date?: string, startTime?: string) => void;
    setSelectedAppointment: (appointment: AppointmentEnriched | null) => void;
}


const CalendarView = ({
    applyFilters,
    staffFilter,
    setFeedback,
    setSelectedAppointment,
    handleOpenCreate,
}: Props) => {

    // STATES

    // STORE
    const { currentHeadquarter } = useHeadquarterStore();
    const { userInfo } = useUserStore();




    // QUERY
    const queryClient = useQueryClient();


    // QUERY 2: CITAS PARA CALENDARIO
    const {
        data: calendarAppointments = [],
        isLoading: isLoadingCalendar,
        isError: isErrorCalendar,
        error: errorCalendar,
        refetch: refetchCalendar,
    } = useQuery<AppointmentEnriched[]>({
        queryKey: [
            "appointments-calendar",
            currentHeadquarter?.id,
            userInfo?.idOrganization,
            staffFilter,
        ],
        queryFn: () =>
            AppointmentsActionService.getAppointmentsCalendar(
                currentHeadquarter?.id,
                userInfo?.idOrganization,
                staffFilter || undefined
            ),
        placeholderData: (prev) => prev,
    });


    const filteredCalendar = useMemo(
        () => applyFilters(calendarAppointments),
        [calendarAppointments, applyFilters]
    );

    const bussinesHours = useMemo(() => {
        const numbersDays = {
            "sunday": 0,
            "monday": 1,
            "tuesday": 2,
            "wednesday": 3,
            "thursday": 4,
            "friday": 5,
            "saturday": 6,
        }
        const days: BussinessHours[] = [];
        currentHeadquarter?.schedules.forEach((item, idx) => item.isActive && days.push({
            daysOfWeek: [numbersDays[item.dayOfWeek]],
            startTime: item.startTime,
            endTime: item.endTime
        }));

        return days;

    }, [currentHeadquarter]);


    // EVENTOS PARA FULLCALENDAR
    const calendarEvents = useMemo(
        () =>
            filteredCalendar.map((a) => {
                const palette = STATUS_EVENT_COLORS[a.status];
                return {
                    id: a.id,
                    title: `${a.clientName} — ${a.serviceName}`,
                    start: a.startAt,
                    end: a.endAt || addMinutes(parseISO(a.startAt), a.durationMinutes || 30).toISOString(),
                    backgroundColor: palette.bg,
                    borderColor: palette.border,
                    textColor: palette.text,
                    extendedProps: { appointment: a },
                };
            }),
        [filteredCalendar]
    );

    // MUTATION DRAG & DROP REAGENDAR
    const { mutate: rescheduleOnDrop } = useMutation({
        mutationKey: ["update-appointment"],
        mutationFn: async ({
            appointment,
            newStart,
            newEnd,
        }: {
            appointment: AppointmentEnriched;
            newStart: string;
            newEnd?: string;
            revert: () => void;
        }) => {
            return AppointmentsActionService.updateAppointment({
                ...appointment,
                startAt: newStart,
                endAt: newEnd,
                status: appointment.status === "pending" ? "rescheduled" : appointment.status,
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["appointments-calendar"] });
            queryClient.invalidateQueries({ queryKey: ["appointments-table"] });
            queryClient.invalidateQueries({ queryKey: ["appointments-metrics"] });
            setFeedback({ variant: "success", message: "Cita reagendada correctamente" });
        },
        onError: (err: Error, vars) => {
            vars.revert();
            setFeedback({
                variant: "error",
                message: err.message || "No se pudo reagendar la cita",
            });
        },
    });

    const isWithinBussinessHours = (date: Date, isAllDay: boolean) => {
        const dayIndex = date.getDay();
        const clickedTime = format(date, "HH:mm");

        return bussinesHours.some((bh) => {
            const isValidDay = bh.daysOfWeek.includes(dayIndex);
            if (!isValidDay) return false;
            if (isAllDay) return true; // En vista Mes solo valida que el día esté abierto

            // Comparación directa en formato 24h "HH:mm" (respeta horas y minutos)
            return clickedTime >= bh.startTime && clickedTime < bh.endTime;
        });
    };

    const handleDateClick = (info: DateClickInfo) => {
        if (!isWithinBussinessHours(info.date, info.allDay)) return;
        const clickedDate = format(info.date, "yyyy-MM-dd");
        const clickedTime = info.allDay ? "10:00" : format(info.date, "HH:mm");
        handleOpenCreate(clickedDate, clickedTime);
    };

    const handleEventClick = (info: EventClickInfo) => {
        const found = info.event.extendedProps?.appointment as AppointmentEnriched | undefined;
        if (found) {
            setSelectedAppointment(found);
        }
    };

    const handleEventDrop = (info: EventDropInfo) => {
        const found = info.event.extendedProps?.appointment as AppointmentEnriched | undefined;
        if (!found || !info.event.start) {
            info.revert();
            return;
        }
        const newStart = info.event.start;
        const newEnd = found.endAt
            ? (info.event.end || addMinutes(newStart, found.durationMinutes)).toISOString()
            : undefined;
        rescheduleOnDrop({
            appointment: found,
            newStart: newStart.toISOString(),
            newEnd,
            revert: info.revert,
        });
    };



    // RENDERS

    const CalendarSkeleton = () => (
        <Skeleton type="container" className="w-full p-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
                <Skeleton type="text" className="h-8 w-40 rounded-lg" />
                <Skeleton type="text" className="h-8 w-56 rounded-lg" />
            </div>
            <Skeleton type="text" className="h-96 w-full rounded-xl" />
        </Skeleton>
    );

    return (
        <>
            <Fallback
                id="appointments-calendar-fallback"
                data={calendarAppointments}
                isLoading={isLoadingCalendar}
                isError={isErrorCalendar}
                errorMsg={errorCalendar?.message}
                customLoader={<CalendarSkeleton />}
                className="flex-1 min-h-0 flex flex-col"
                onRetry={() => refetchCalendar()}
                noDataPlaceholder={
                    <EmptyDataFilters
                        description="Sin citas agendadas"
                        onReset={() => { refetchCalendar() }}
                        resetText="Actualizar"
                    />
                }
            >
                <section className="schedules-calendar-wrapper flex-1 min-h-0 overflow-auto custom-scrollbar rounded-2xl border border-gray/15 dark:border-gray/25 bg-light-accent dark:bg-black-light p-3 sm:p-4 shadow-theme-xs">
                    <FullCalendar
                        plugins={[
                            monarchTheme,
                            dayGridPlugin,
                            timeGridPlugin,
                            interactionPlugin,
                            listPlugin,
                        ]}
                        locale={esLocale}
                        initialView="timeGridWeek"
                        headerToolbar={{
                            left: "prev,next today",
                            center: "title",
                            right: "dayGridMonth,timeGridWeek,timeGridDay,listWeek",
                        }}
                        businessHours={bussinesHours}
                        selectConstraint={'businessHours'} // bloquea seleccionar fuera de horario
                        eventConstraint={'businessHours'} // bloquea drag&drop fuera del horario

                        slotMinTime="07:00:00"
                        slotMaxTime="21:00:00"
                        multiMonthMaxColumns={2}

                        allDaySlot={false}
                        nowIndicator={true}
                        editable={true}
                        selectable={true}
                        height="auto"
                        events={calendarEvents}
                        dateClick={handleDateClick}
                        eventClick={handleEventClick}
                        eventDrop={handleEventDrop}
                    />
                </section>
            </Fallback>
        </>
    );
}
export default CalendarView;