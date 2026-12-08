import Skeleton from "../skeleton/Skeleton"

const LoaderTablesOne = ({ qty = 5 }: { qty?: number }) => {
    return (
        <>
            <Skeleton type="container" className="w-40 h-10 mx-auto flex items-center justify-center p-1 mb-2">
                <Skeleton type="text" className="w-30 h-5" />
            </Skeleton>
            <Skeleton type="container" className="w-full p-4 space-y-4">
                <Skeleton type="text" className="h-10 w-full rounded-xl" />
                {[...Array(qty)].map((_, i) => (
                    <div
                        key={`clients-table-loader-skeleton-${i}`}
                        className="flex items-center justify-between gap-4 py-3 border-b border-gray/10 dark:border-gray/20 last:border-0"
                    >
                        <div className="flex items-center gap-3">
                            <Skeleton type="text" className="size-11 rounded-full shrink-0" />
                            <div className="space-y-1.5">
                                <Skeleton type="text" className="h-3.5 w-36" />
                                <Skeleton type="text" className="h-2.5 w-24" />
                            </div>
                        </div>
                        <Skeleton type="text" className="h-4 w-32 hidden md:block" />
                        <Skeleton type="text" className="h-6 w-20 rounded-full" />
                        <Skeleton type="text" className="h-8 w-20 rounded-lg" />
                    </div>
                ))}
            </Skeleton>
        </>
    )
}

export default LoaderTablesOne