'use client';

import { useQuery } from "@tanstack/react-query";
import { DashboardActionService } from "../services";
import type { ScheduleEnriched } from "@/features/schedules/services";
import { useHeadquarterStore } from "@/store/useHeadquarterStore";
import { useUserStore } from "@/store/useUserStore";
import Fallback from "@/components/fallbackQuery/Fallback";
import Skeleton from "@/components/skeleton/Skeleton";
import TodayAgendaCard from "./TodayAgendaCard";
import PendingFollowupsCard from "./PendingFollowupsCard";

interface Props {
    onSelectSchedule: (schedule: ScheduleEnriched) => void;
}

const DashboardOperations = ({ onSelectSchedule }: Props) => {
    const { currentHeadquarter } = useHeadquarterStore();
    const { userInfo } = useUserStore();

    const {
        data: operations,
        isLoading,
        isError,
        refetch,
    } = useQuery({
        queryKey: ["dashboard-operations", currentHeadquarter?.id, userInfo?.idOrganization],
        queryFn: () =>
            DashboardActionService.getDashboardOperations(
                currentHeadquarter?.id,
                userInfo?.idOrganization
            ),
        placeholderData: (previousData) => previousData,
    });

    const LoaderOperations = () => (
        <div className="grid grid-cols-1 xl:grid-cols-5 gap-4" aria-hidden={true}>
            <Skeleton type="container" className="xl:col-span-3 p-5 space-y-3">
                <Skeleton type="text" className="w-1/3 h-5" />
                <Skeleton type="text" className="w-full h-14 rounded-xl" />
                <Skeleton type="text" className="w-full h-14 rounded-xl" />
            </Skeleton>
            <Skeleton type="container" className="xl:col-span-2 p-5 space-y-3">
                <Skeleton type="text" className="w-1/2 h-5" />
                <Skeleton type="text" className="w-full h-14 rounded-xl" />
                <Skeleton type="text" className="w-full h-14 rounded-xl" />
            </Skeleton>
        </div>
    );

    return (
        <Fallback
            id="dashboard-operations-fallback"
            data={operations}
            isLoading={isLoading}
            isError={isError}
            customLoader={<LoaderOperations />}
            onRetry={() => refetch()}
        >
            {operations && (
                <section className="grid grid-cols-1 xl:grid-cols-5 gap-4">
                    <TodayAgendaCard
                        schedules={operations.todaySchedules}
                        onSelectSchedule={onSelectSchedule}
                    />
                    <PendingFollowupsCard
                        pendingToConfirm={operations.pendingToConfirm}
                        upcomingFollowups={operations.upcomingFollowups}
                        onSelectSchedule={onSelectSchedule}
                    />
                </section>
            )}
        </Fallback>
    );
};

export default DashboardOperations;
