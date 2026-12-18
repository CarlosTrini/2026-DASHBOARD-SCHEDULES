'use client';

import { TrendingUp } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { DashboardActionService } from "../services";
import { useHeadquarterStore } from "@/store/useHeadquarterStore";
import { useUserStore } from "@/store/useUserStore";
import { formatCurrency } from "@/utils/utils";
import Fallback from "@/components/fallbackQuery/Fallback";
import Skeleton from "@/components/skeleton/Skeleton";
import {
    Table,
    TableBody,
    TableCell,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

const IncomeSummaryTable = () => {
    const { currentHeadquarter } = useHeadquarterStore();
    const { userInfo } = useUserStore();

    const {
        data: rows = [],
        isLoading,
        isError,
        refetch,
    } = useQuery({
        queryKey: [
            "dashboard-income-summary",
            currentHeadquarter?.id,
            userInfo?.idOrganization,
        ],
        queryFn: () =>
            DashboardActionService.getIncomeSummary(
                currentHeadquarter?.id,
                userInfo?.idOrganization
            ),
        placeholderData: (previousData) => previousData,
    });

    const LoaderTable = () => (
        <Skeleton type="container" className="p-5 space-y-3" aria-hidden={true}>
            <Skeleton type="text" className="w-1/3 h-5" />
            {[1, 2, 3, 4].map((i) => (
                <Skeleton
                    key={`income-summary-skel-${i}`}
                    type="text"
                    className="h-9 w-full rounded-lg"
                />
            ))}
        </Skeleton>
    );

    return (
        <Fallback
            id="dashboard-income-summary-fallback"
            data={rows}
            isLoading={isLoading}
            isError={isError}
            customLoader={<LoaderTable />}
            onRetry={() => refetch()}
        >
            <section className="rounded-2xl border system-generic-border-shadow system-bg-theme-light-dark p-5 space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray/15 dark:border-white/10">
                    <div className="flex items-center gap-2">
                        <TrendingUp className="size-4 text-success" />
                        <h3 className="text-sm font-bold text-gray-dark dark:text-light-accent">
                            Resumen de ingresos (Hoy / Semana / Mes / Año)
                        </h3>
                    </div>
                    <span className="text-[11px] system-text-theme-muted">
                        {currentHeadquarter?.name || "Sede actual"}
                    </span>
                </div>

                <div className="overflow-x-auto custom-scrollbar">
                    <Table className="w-full border-collapse">
                        <TableHeader className="border-b border-gray/15 dark:border-white/10">
                            <TableRow>
                                <TableCell
                                    isHeader
                                    className="py-2.5 px-3 text-left text-[11px] font-semibold uppercase tracking-wider system-text-theme-muted"
                                >
                                    Periodo
                                </TableCell>
                                <TableCell
                                    isHeader
                                    className="py-2.5 px-3 text-center text-[11px] font-semibold uppercase tracking-wider system-text-theme-muted"
                                >
                                    Citas
                                </TableCell>
                                <TableCell
                                    isHeader
                                    className="py-2.5 px-3 text-right text-[11px] font-semibold uppercase tracking-wider system-text-theme-muted"
                                >
                                    Cobrado
                                </TableCell>
                                <TableCell
                                    isHeader
                                    className="py-2.5 px-3 text-right text-[11px] font-semibold uppercase tracking-wider system-text-theme-muted"
                                >
                                    Por cobrar
                                </TableCell>
                            </TableRow>
                        </TableHeader>

                        <TableBody className="divide-y divide-gray/10 dark:divide-white/10 text-xs">
                            {rows.map((row) => (
                                <TableRow
                                    key={row.key}
                                    className="hover:bg-brand/5 dark:hover:bg-brand/10 transition-colors"
                                >
                                    <TableCell className="py-2.5 px-3 font-semibold text-gray-dark dark:text-light-accent">
                                        {row.label}
                                    </TableCell>
                                    <TableCell className="py-2.5 px-3 text-center system-text-theme-light-gray">
                                        {row.appointmentsCount}
                                    </TableCell>
                                    <TableCell className="py-2.5 px-3 text-right font-bold text-success">
                                        {formatCurrency(row.paidRevenue)}
                                    </TableCell>
                                    <TableCell className="py-2.5 px-3 text-right font-semibold text-warning">
                                        {formatCurrency(row.pendingRevenue)}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </section>
        </Fallback>
    );
};

export default IncomeSummaryTable;
