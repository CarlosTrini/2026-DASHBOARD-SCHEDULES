'use client'

import AddOrEditHeadquarters from "./components/AddOrEditHeadquarters";
import LayoutMainDashboard from "@/components/shared/layout/LayoutMainDashboard";

interface Props {
    idHeadquarter: string | undefined; //  id de la sede... se manda desde app/admin/headquarters/[id]/page.tsx
    isNewHeadquarter?: boolean;
}

const EditHeadquartersView = ({ idHeadquarter, isNewHeadquarter }: Props) => {
    return (
        <>
            <LayoutMainDashboard
                pageTitle={isNewHeadquarter ? 'Registra una nueva sede' : 'Edición de sede'}
            >
                <AddOrEditHeadquarters idHeadquarter={idHeadquarter} isNewHeadquarter={isNewHeadquarter} />
            </LayoutMainDashboard>
        </>
    );
};

export default EditHeadquartersView;