import Skeleton from "@/components/skeleton/Skeleton";

export const EditStaffSkeleton = () => {
  return (
    <div className="w-full space-y-6 pb-10 animate-pulse">
      {/* Header Info Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark">
        <div className="flex items-center gap-4">
          <Skeleton type="avatar" className="size-16 shrink-0" />
          <div className="space-y-2">
            <Skeleton type="text" className="h-5 w-48" />
            <Skeleton type="text" className="h-3.5 w-32" />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Skeleton type="text" className="h-9 w-36 rounded-xl" />
          <Skeleton type="text" className="h-10 w-28 rounded-xl" />
        </div>
      </div>

      {/* Grid de Secciones */}
      <div className="grid grid-cols-1 xl:grid-cols-2 xxl:grid-cols-3 gap-6">
        {/* Card 1: Información Personal */}
        <div className="p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray/10 dark:border-gray/20">
            <Skeleton type="text" className="h-5 w-44" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Skeleton type="text" className="h-3.5 w-20" />
              <Skeleton type="text" className="h-11 w-full rounded-lg" />
            </div>
            <div className="space-y-1.5">
              <Skeleton type="text" className="h-3.5 w-20" />
              <Skeleton type="text" className="h-11 w-full rounded-lg" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Skeleton type="text" className="h-3.5 w-28" />
            <Skeleton type="text" className="h-11 w-full rounded-lg" />
          </div>
          <div className="space-y-1.5">
            <Skeleton type="text" className="h-3.5 w-24" />
            <Skeleton type="text" className="h-11 w-full rounded-lg" />
          </div>
        </div>

        {/* Card 2: Datos de Contacto */}
        <div className="p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray/10 dark:border-gray/20">
            <Skeleton type="text" className="h-5 w-40" />
          </div>
          <div className="space-y-1.5">
            <Skeleton type="text" className="h-3.5 w-32" />
            <Skeleton type="text" className="h-11 w-full rounded-lg" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Skeleton type="text" className="h-3.5 w-20" />
              <Skeleton type="text" className="h-11 w-full rounded-lg" />
            </div>
            <div className="space-y-1.5">
              <Skeleton type="text" className="h-3.5 w-36" />
              <Skeleton type="text" className="h-11 w-full rounded-lg" />
            </div>
          </div>
        </div>

        {/* Card 3: Residencia */}
        <div className="p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray/10 dark:border-gray/20">
            <Skeleton type="text" className="h-5 w-32" />
          </div>
          <div className="space-y-1.5">
            <Skeleton type="text" className="h-3.5 w-28" />
            <Skeleton type="text" className="h-11 w-full rounded-lg" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Skeleton type="text" className="h-3.5 w-20" />
              <Skeleton type="text" className="h-11 w-full rounded-lg" />
            </div>
            <div className="space-y-1.5">
              <Skeleton type="text" className="h-3.5 w-20" />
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

        {/* Card 4: Información dentro de la Sede */}
        <div className="p-5 sm:p-6 rounded-2xl system-generic-border system-bg-theme-light-dark space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray/10 dark:border-gray/20">
            <Skeleton type="text" className="h-5 w-48" />
          </div>
          <div className="space-y-1.5">
            <Skeleton type="text" className="h-3.5 w-32" />
            <Skeleton type="text" className="h-11 w-full rounded-lg" />
          </div>
          <div className="space-y-1.5">
            <Skeleton type="text" className="h-3.5 w-28" />
            <Skeleton type="text" className="h-11 w-full rounded-lg" />
          </div>
          <div className="space-y-1.5">
            <Skeleton type="text" className="h-3.5 w-36" />
            <Skeleton type="text" className="h-11 w-full rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditStaffSkeleton;
