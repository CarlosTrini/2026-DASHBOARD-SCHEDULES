'use client'

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import AddOrEditHeadquarters from "./components/AddOrEditHeadquarters";

interface Props {
    idHeadquarter: string | undefined; //  id de la sede... se manda desde app/admin/headquarters/[id]/page.tsx
    isNewHeadquarter?: boolean;
}

const EditHeadquartersView = ({ idHeadquarter, isNewHeadquarter }: Props) => {
    return (
        <>
            <div className="max-h-[calc(100dvh-8rem)] flex flex-col min-h-0  overflow-hidden">
                {/* Breadcrumb */}
                <div className="shrink-0">
                    <PageBreadcrumb pageTitle={isNewHeadquarter ? 'Creación de nueva sede' : 'Edición de sede'} />
                </div>

                {/* Área con scroll */}
                <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar mt-3 sm:mt-6 pr-1">
                    <AddOrEditHeadquarters idHeadquarter={idHeadquarter} isNewHeadquarter={isNewHeadquarter} />
                </div>
            </div>
        </>
    );
};

export default EditHeadquartersView;