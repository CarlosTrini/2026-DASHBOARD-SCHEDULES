import PageBreadcrumb from "@/components/common/PageBreadCrumb";

interface Props {
    pageTitle?: string;
    children: React.ReactNode;
    headerPage?: React.ReactNode;
}

const LayoutMainDashboard = ({ pageTitle = '', children, headerPage }: Props) => {
    return (
        <div className="max-h-[calc(100dvh-8rem)] flex flex-col min-h-0  overflow-hidden">
            {/* Breadcrumb */}
            <div className="shrink-0">
                <PageBreadcrumb pageTitle={pageTitle} />
            </div>
            {
                headerPage && (
                    <div className="shrink-0">
                        {headerPage}
                    </div>

                )
            }

            {/* Área con scroll */}
            <div className="flex-1 min-h-0 flex flex-col overflow-y-auto custom-scrollbar mt-3 sm:mt-8 pr-1">
                {children}
            </div>
        </div>
    )
};

export default LayoutMainDashboard;