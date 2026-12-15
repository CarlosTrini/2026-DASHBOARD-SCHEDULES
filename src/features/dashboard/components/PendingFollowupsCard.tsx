'use client';

import { useState } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { BellRing, CalendarClock, ExternalLink } from "lucide-react";
import type { ScheduleEnriched } from "@/features/schedules/services";
import type { UpcomingFollowup } from "../services";
import { ROUTES_LINKS } from "@/utils/constants";
import { getDateInfo } from "@/utils/dates";
import Badge from "@/components/ui/badge/Badge";

interface Props {
    pendingToConfirm: ScheduleEnriched[];
    upcomingFollowups: UpcomingFollowup[];
    onSelectSchedule: (schedule: ScheduleEnriched) => void;
}

const PendingFollowupsCard = ({
    pendingToConfirm,
    upcomingFollowups,
    onSelectSchedule,
}: Props) => {
    const [activeTab, setActiveTab] = useState<"pending" | "followups">("pending");

    return (
        <article className="xl:col-span-2 rounded-2xl border system-generic-border-shadow system-bg-theme-light-dark p-5 flex flex-col gap-4">
            {/* Header con tabs compactos */}
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-gray/15 dark:border-white/10">
                <div className="flex items-center gap-1 p-1 rounded-xl bg-gray/8 dark:bg-white/5">
                    <button
                        type="button"
                        onClick={() => setActiveTab("pending")}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                            activeTab === "pending"
                                ? "bg-brand text-light-accent shadow-xs"
                                : "system-text-theme-light-gray hover:text-gray-dark dark:hover:text-light-accent"
                        }`}
                    >
                        <BellRing className="size-3.5" />
                        Por confirmar ({pendingToConfirm.length})
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab("followups")}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                            activeTab === "followups"
                                ? "bg-brand text-light-accent shadow-xs"
                                : "system-text-theme-light-gray hover:text-gray-dark dark:hover:text-light-accent"
                        }`}
                    >
                        <CalendarClock className="size-3.5" />
                        Seguimientos ({upcomingFollowups.length})
                    </button>
                </div>
            </div>

            {/* TAB 1: CITAS PENDIENTES POR CONFIRMAR */}
            {activeTab === "pending" && (
                pendingToConfirm.length === 0 ? (
                    <div className="py-8 text-center text-xs system-text-theme-muted">
                        No tienes citas pendientes por confirmar.
                    </div>
                ) : (
                    <div className="space-y-2.5">
                        {pendingToConfirm.map((schedule) => (
                            <button
                                key={schedule.id}
                                type="button"
                                onClick={() => onSelectSchedule(schedule)}
                                className="w-full text-left p-3 rounded-xl border border-gray/15 dark:border-white/10 hover:border-warning transition flex items-start justify-between gap-2 cursor-pointer"
                            >
                                <div className="min-w-0 space-y-0.5">
                                    <p className="text-xs font-bold text-gray-dark dark:text-light-accent truncate">
                                        {schedule.clientName}
                                    </p>
                                    <p className="text-[11px] system-text-theme-light-gray truncate">
                                        {schedule.serviceName}
                                    </p>
                                    <p className="text-[11px] system-text-theme-muted">
                                        {getDateInfo(schedule.startAt).dateShort} •{" "}
                                        {format(parseISO(schedule.startAt), "HH:mm")}
                                    </p>
                                </div>
                                <Badge color="warning" variant="light" size="xs" dot={false}>
                                    Pendiente
                                </Badge>
                            </button>
                        ))}
                    </div>
                )
            )}

            {/* TAB 2: PRÓXIMOS SEGUIMIENTOS DEL EXPEDIENTE */}
            {activeTab === "followups" && (
                upcomingFollowups.length === 0 ? (
                    <div className="py-8 text-center text-xs system-text-theme-muted">
                        Sin fechas de seguimiento registradas en expedientes.
                    </div>
                ) : (
                    <div className="space-y-2.5">
                        {upcomingFollowups.map((item) => (
                            <Link
                                key={item.id}
                                href={ROUTES_LINKS.client_detail_route(item.idClient)}
                                className="block p-3 rounded-xl border border-gray/15 dark:border-white/10 hover:border-brand transition"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0 space-y-0.5">
                                        <p className="text-xs font-bold text-gray-dark dark:text-light-accent truncate">
                                            {item.clientName}
                                        </p>
                                        <p className="text-[11px] system-text-theme-light-gray truncate">
                                            {item.title}
                                        </p>
                                    </div>
                                    <ExternalLink className="size-3.5 text-brand shrink-0 mt-0.5" />
                                </div>
                                <p className="mt-1.5 text-[11px] font-medium text-brand dark:text-brand-light">
                                    Sugerido: {getDateInfo(item.recommendedDate).dateLong}
                                </p>
                            </Link>
                        ))}
                    </div>
                )
            )}
        </article>
    );
};

export default PendingFollowupsCard;
