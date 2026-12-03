'use client';

import AddOrEditServices from "./components/AddOrEditServices";
import LayoutMainDashboard from "@/components/shared/layout/LayoutMainDashboard";

interface Props {
    idServices: string | undefined; // id del personal... se manda desde app/admin/Services/[id]/page.tsx
    isNewServices?: boolean;
}


// COMPONENTE.................

const EditServicesView = ({ idServices, isNewServices = false }: Props) => {


    // RENDER PRINCIPAL
    return (
        <LayoutMainDashboard
            pageTitle={isNewServices ? 'Registro de nuevo servicio' : 'Edición de servicio'}
        >
            <AddOrEditServices idServices={idServices} isNewServices={isNewServices} />
        </LayoutMainDashboard>


    );
};

export default EditServicesView;