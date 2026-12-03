'use client';

import AddOrEditStaff from "./components/AddOrEditStaff";
import LayoutMainDashboard from "@/components/shared/layout/LayoutMainDashboard";

interface Props {
    idStaff: string | undefined; // id del personal... se manda desde app/admin/staff/[id]/page.tsx
    isNewStaff?: boolean;
}


// COMPONENTE.................

const EditStaffView = ({ idStaff, isNewStaff = false }: Props) => {


    // RENDER PRINCIPAL
    return (
        <LayoutMainDashboard
            pageTitle={isNewStaff ? 'Registro de nuevo personal' : 'Edición de personal'}
        >
            <AddOrEditStaff idStaff={idStaff} isNewStaff={isNewStaff} />
        </LayoutMainDashboard>


    );
};

export default EditStaffView;