import Skeleton from "@/components/skeleton/Skeleton";

const EditHeadquartersSkeleton = () => {
    return (
        <div className="w-full space-y-6 pb-10 animate-pulse">
            {/* Hero Banner Skeleton */}
            <div className="relative h-44 sm:h-52 w-full rounded-2xl system-generic-border system-bg-theme-light-dark p-5 sm:p-6 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <Skeleton type="text" className="h-6 w-20 rounded-full" />
                        <Skeleton type="text" className="h-6 w-24 rounded-full" />
                    </div>
                    <Skeleton type="text" className="h-9 w-28 rounded-xl" />
                </div>
                <div className="space-y-2">
                    <Skeleton type="text" className="h-6 w-64" />
                    <Skeleton type="text" className="h-3.5 w-44" />
                </div>
            </div>

            {/* Grid 2x2 de Secciones */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                {/* 1. Organización */}
                <div className="p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-gray/10 dark:border-gray/20">
                        <Skeleton type="text" className="size-9 rounded-xl shrink-0" />
                        <div className="space-y-1.5">
                            <Skeleton type="text" className="h-4 w-36" />
                            <Skeleton type="text" className="h-3 w-48" />
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <Skeleton type="text" className="h-3.5 w-40" />
                        <Skeleton type="text" className="h-11 w-full rounded-lg" />
                    </div>
                    <Skeleton type="text" className="h-14 w-full rounded-xl" />
                </div>

                {/* 2. Sede */}
                <div className="p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-gray/10 dark:border-gray/20">
                        <Skeleton type="text" className="size-9 rounded-xl shrink-0" />
                        <div className="space-y-1.5">
                            <Skeleton type="text" className="h-4 w-36" />
                            <Skeleton type="text" className="h-3 w-48" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Skeleton type="text" className="h-3.5 w-28" />
                            <Skeleton type="text" className="h-11 w-full rounded-lg" />
                        </div>
                        <div className="space-y-1.5">
                            <Skeleton type="text" className="h-3.5 w-24" />
                            <Skeleton type="text" className="h-11 w-full rounded-lg" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Skeleton type="text" className="h-3.5 w-20" />
                            <Skeleton type="text" className="h-11 w-full rounded-lg" />
                        </div>
                        <div className="space-y-1.5">
                            <Skeleton type="text" className="h-3.5 w-28" />
                            <Skeleton type="text" className="h-11 w-full rounded-lg" />
                        </div>
                    </div>
                </div>

                {/* 3. Ubicación */}
                <div className="p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-gray/10 dark:border-gray/20">
                        <Skeleton type="text" className="size-9 rounded-xl shrink-0" />
                        <div className="space-y-1.5">
                            <Skeleton type="text" className="h-4 w-28" />
                            <Skeleton type="text" className="h-3 w-48" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="sm:col-span-2 space-y-1.5">
                            <Skeleton type="text" className="h-3.5 w-20" />
                            <Skeleton type="text" className="h-11 w-full rounded-lg" />
                        </div>
                        <div className="space-y-1.5">
                            <Skeleton type="text" className="h-3.5 w-16" />
                            <Skeleton type="text" className="h-11 w-full rounded-lg" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Skeleton type="text" className="h-3.5 w-20" />
                            <Skeleton type="text" className="h-11 w-full rounded-lg" />
                        </div>
                        <div className="space-y-1.5">
                            <Skeleton type="text" className="h-3.5 w-24" />
                            <Skeleton type="text" className="h-11 w-full rounded-lg" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Skeleton type="text" className="h-3.5 w-24" />
                            <Skeleton type="text" className="h-11 w-full rounded-lg" />
                        </div>
                        <div className="space-y-1.5">
                            <Skeleton type="text" className="h-3.5 w-16" />
                            <Skeleton type="text" className="h-11 w-full rounded-lg" />
                        </div>
                    </div>
                </div>

                {/* 4. Contacto */}
                <div className="p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark space-y-4">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-gray/10 dark:border-gray/20">
                        <Skeleton type="text" className="size-9 rounded-xl shrink-0" />
                        <div className="space-y-1.5">
                            <Skeleton type="text" className="h-4 w-28" />
                            <Skeleton type="text" className="h-3 w-48" />
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <Skeleton type="text" className="h-3.5 w-32" />
                        <Skeleton type="text" className="h-11 w-full rounded-lg" />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Skeleton type="text" className="h-3.5 w-24" />
                            <Skeleton type="text" className="h-11 w-full rounded-lg" />
                        </div>
                        <div className="space-y-1.5">
                            <Skeleton type="text" className="h-3.5 w-24" />
                            <Skeleton type="text" className="h-11 w-full rounded-lg" />
                        </div>
                    </div>
                </div>

                {/* 5. Imagen / DropZone Skeleton */}
                <div className="xl:col-span-2 p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark space-y-4">
                    <Skeleton type="text" className="h-5 w-40" />
                    <Skeleton type="text" className="h-40 w-full rounded-xl" />
                </div>

                {/* 6. Horarios Skeleton */}
                <div className="xl:col-span-2 p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-gray/10 dark:border-gray/20">
                        <Skeleton type="text" className="h-5 w-48" />
                        <div className="flex gap-2">
                            <Skeleton type="text" className="h-6 w-20 rounded-full" />
                            <Skeleton type="text" className="h-6 w-20 rounded-full" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-3">
                        {[...Array(6)].map((_, i) => (
                            <Skeleton key={`hq-schedule-skel-${i}`} type="text" className="h-28 w-full rounded-xl" />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EditHeadquartersSkeleton;
