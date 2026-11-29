import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import HeadquartersCards from "./components/HeadquartersCards";

const HeadquartersView = () => {
    return (
        <>
            <div className="max-h-[calc(100dvh-8rem)] flex flex-col min-h-0  overflow-hidden">
                <div className="shrink-0">
                    <PageBreadcrumb pageTitle="Administración de Sedes" />
                </div>
                <div className="flex-1 min-h-0 flex flex-col overflow-hidden mt-2 sm:mt-3">
                    <HeadquartersCards />
                </div>
            </div>
        </>
    );
};

export default HeadquartersView;