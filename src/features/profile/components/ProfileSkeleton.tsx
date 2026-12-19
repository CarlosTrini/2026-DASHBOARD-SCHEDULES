const ProfileSkeleton = () => {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pb-12 animate-pulse">
            {/* Main skeleton */}
            <div className="lg:col-span-8 space-y-6">
                {/* Header centrado */}
                <div className="p-6 rounded-2xl system-generic-border system-bg-theme-light-dark flex flex-col items-center gap-3">
                    <div className="size-24 rounded-full bg-gray/20 dark:bg-gray/30" />
                    <div className="h-5 w-44 rounded-lg bg-gray/20 dark:bg-gray/30" />
                    <div className="h-3.5 w-32 rounded-lg bg-gray/15 dark:bg-gray/25" />
                    <div className="flex items-center gap-2 mt-1">
                        <div className="h-6 w-20 rounded-full bg-gray/15 dark:bg-gray/25" />
                        <div className="h-6 w-28 rounded-full bg-gray/15 dark:bg-gray/25" />
                    </div>
                </div>

                {/* Sección Datos Personales */}
                <div className="p-6 rounded-2xl system-generic-border system-bg-theme-light-dark space-y-5">
                    <div className="flex items-center gap-3 pb-3 border-b border-gray/10 dark:border-gray/20">
                        <div className="size-9 rounded-xl bg-gray/20 dark:bg-gray/30" />
                        <div className="space-y-1.5">
                            <div className="h-4 w-40 rounded bg-gray/20 dark:bg-gray/30" />
                            <div className="h-3 w-56 rounded bg-gray/15 dark:bg-gray/25" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {Array.from({ length: 6 }).map((_, idx) => (
                            <div key={idx} className="space-y-2">
                                <div className="h-3.5 w-24 rounded bg-gray/15 dark:bg-gray/25" />
                                <div className="h-11 w-full rounded-lg bg-gray/15 dark:bg-gray/25" />
                            </div>
                        ))}
                    </div>
                </div>

                {/* Sección Residencia */}
                <div className="p-6 rounded-2xl system-generic-border system-bg-theme-light-dark space-y-5">
                    <div className="flex items-center gap-3 pb-3 border-b border-gray/10 dark:border-gray/20">
                        <div className="size-9 rounded-xl bg-gray/20 dark:bg-gray/30" />
                        <div className="space-y-1.5">
                            <div className="h-4 w-32 rounded bg-gray/20 dark:bg-gray/30" />
                            <div className="h-3 w-48 rounded bg-gray/15 dark:bg-gray/25" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {Array.from({ length: 4 }).map((_, idx) => (
                            <div key={idx} className="space-y-2">
                                <div className="h-3.5 w-24 rounded bg-gray/15 dark:bg-gray/25" />
                                <div className="h-11 w-full rounded-lg bg-gray/15 dark:bg-gray/25" />
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Sidebar derecho skeleton */}
            <div className="lg:col-span-4">
                <div className="p-6 rounded-2xl system-generic-border system-bg-theme-light-dark space-y-5">
                    <div className="flex items-center gap-3 pb-3 border-b border-gray/10 dark:border-gray/20">
                        <div className="size-9 rounded-xl bg-gray/20 dark:bg-gray/30" />
                        <div className="space-y-1.5">
                            <div className="h-4 w-36 rounded bg-gray/20 dark:bg-gray/30" />
                            <div className="h-3 w-44 rounded bg-gray/15 dark:bg-gray/25" />
                        </div>
                    </div>
                    {Array.from({ length: 5 }).map((_, idx) => (
                        <div key={idx} className="space-y-2">
                            <div className="h-3.5 w-28 rounded bg-gray/15 dark:bg-gray/25" />
                            <div className="h-11 w-full rounded-lg bg-gray/15 dark:bg-gray/25" />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default ProfileSkeleton;
