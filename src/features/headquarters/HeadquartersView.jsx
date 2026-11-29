import PageBreadcrumb from "@/components/common/PageBreadCrumb";

const HeadquartersView = () => {
    return (
        <>
            <div className="max-h-[calc(100dvh-8rem)] flex flex-col min-h-0  overflow-hidden">
                <div className="shrink-0">
                    <PageBreadcrumb pageTitle="Administración de Sedes" />
                </div>
                {/* <div className="shrink-0">
                    <Metrics />
                </div>
                <div className="flex-1 min-h-0 flex flex-col overflow-hidden mt-3 sm:mt-8">
                    <StaffTable />
                </div> */}
            </div>
        </>
    );
};

export default HeadquartersView;