import Skeleton from "../skeleton/Skeleton";

// LOADER SKELETON
const LoaderMetrics = ({ qty = 2 }: { qty?: number }) => (
    <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4 mb-5" aria-hidden={true}>
        {[...Array(qty)].map((s) => (
            <Skeleton key={`clients-metrics-loader-skeleton-${crypto.randomUUID()}`} type="container" className="flex flex-col gap-2">
                <Skeleton type="text" className="w-[25%] h-5" />
                <Skeleton type="text" className="w-full h-5" />
            </Skeleton>
        ))}
    </div>
);

export default LoaderMetrics;