'use client';

import Link from "next/link";
import { ArrowRight, Building2, Calendar, DollarSign, Users } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { DashboardActionService } from "../services";
import type { StatusHeadquarter } from "@/types/headquarters";
import { useUserStore } from "@/store/useUserStore";
import { useHeadquarterStore } from "@/store/useHeadquarterStore";
import { ROUTES_LINKS } from "@/utils/constants";
import { translageStatusHeadquarters } from "@/utils/systemCatalogs";
import { formatCurrency } from "@/utils/utils";
import Fallback from "@/components/fallbackQuery/Fallback";
import Skeleton from "@/components/skeleton/Skeleton";
import Badge from "@/components/ui/badge/Badge";

const HQ_STATUS_COLOR: Record<StatusHeadquarter, "success" | "error" | "warning"> = {
    active: "success",
    inactive: "error",
    maintenance: "warning",
};

const MultiHeadquartersSummary = () => {
    const { userInfo } = useUserStore();
    const { currentHeadquarter } = useHeadquarterStore();

    const {
        data: summary = [],
        isLoading,
        isError,
        refetch,
    } = useQuery({
        queryKey: ["dashboard-headquarters-summary", userInfo?.idOrganization],
        queryFn: () =>
            DashboardActionService.getHeadquartersSummary(userInfo?.idOrganization),
        placeholderData: (previousData) => previousData,
    });

    // Solo mostramos la comparativa multi-sede cuando la organización cuenta con más de 1 sede
    if (!isLoading && !isError && summary.length <= 1) {
        return null;
    }

    const LoaderSummary = () => (
        <Skeleton type="container" className="p-5 space-y-3" aria-hidden={true}>
            <Skeleton type="text" className="w-1/4 h-5" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[1, 2, 3].map((i) => (
                    <Skeleton
                        key={`dashboard-hq-skel-${i}`}
                        type="text"
                        className="h-24 w-full rounded-xl"
                    />
                ))}
            </div>
        </Skeleton>
    );

    return (
        <Fallback
            id="dashboard-headquarters-fallback"
            data={summary}
            isLoading={isLoading}
            isError={isError}
            customLoader={<LoaderSummary />}
            onRetry={() => refetch()}
        >
            <section className="rounded-2xl border system-generic-border-shadow system-bg-theme-light-dark p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-gray/15 dark:border-white/10">
                    <div className="flex items-center gap-2">
                        <Building2 className="size-4 text-brand dark:text-brand-light" />
                        <h3 className="text-sm font-bold text-gray-dark dark:text-light-accent">
                            Resumen multi-sede ({summary.length} sedes)
                        </h3>
                    </div>

                    <Link
                        href={ROUTES_LINKS.headquarters_route}
                        className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline dark:text-brand-light"
                    >
                        Administrar sedes
                        <ArrowRight className="size-3.5" />
                    </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                    {summary.map((hq) => {
                        const isCurrent = hq.id === currentHeadquarter?.id;

                        return (
                            <article
                                key={hq.id}
                                className={`p-4 rounded-xl border transition space-y-3 ${
                                    isCurrent
                                        ? "border-brand/50 bg-brand/5 dark:bg-brand/10"
                                        : "border-gray/15 dark:border-white/10 bg-light/50 dark:bg-black-light/40"
                                }`}
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <p className="text-xs font-bold text-gray-dark dark:text-light-accent truncate">
                                            {hq.name}
                                        </p>
                                        <p className="text-[11px] system-text-theme-muted truncate">
                                            {hq.city} {isCurrent ? "• Sede actual" : ""}
                                        </p>
                                    </div>

                                    <Badge
                                        color={HQ_STATUS_COLOR[hq.status]}
                                        variant="light"
                                        size="xs"
                                    >
                                        {translageStatusHeadquarters[hq.status]}
                                    </Badge>
                                </div>

                                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-gray/10 dark:border-white/10 text-[11px]">
                                    <div>
                                        <span className="system-text-theme-muted block">Citas</span>
                                        <span className="font-bold text-gray-dark dark:text-light-accent inline-flex items-center gap-1">
                                            <Calendar className="size-3 text-brand" />
                                            {hq.totalAppointments} ({hq.todayAppointments} hoy)
                                        </span>
                                    </div>

                                    <div>
                                        <span className="system-text-theme-muted block">Staff</span>
                                        <span className="font-bold text-gray-dark dark:text-light-accent inline-flex items-center gap-1">
                                            <Users className="size-3 text-blue-light" />
                                            {hq.activeStaff}
                                        </span>
                                    </div>

                                    <div>
                                        <span className="system-text-theme-muted block">Cobrado</span>
                                        <span className="font-bold text-success inline-flex items-center gap-0.5">
                                            <DollarSign className="size-3" />
                                            {formatCurrency(hq.paidRevenue).replace("$", "")}
                                        </span>
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            </section>
        </Fallback>
    );
};

export default MultiHeadquartersSummary;
