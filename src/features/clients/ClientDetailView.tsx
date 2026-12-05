'use client';

import LayoutMainDashboard from "@/components/shared/layout/LayoutMainDashboard";
import ClientProfile from "./components/ClientProfile";

interface Props {
    idClient: string;
}

const ClientDetailView = ({ idClient }: Props) => {
    return (
        <LayoutMainDashboard pageTitle="Perfil y expediente del cliente">
            <ClientProfile idClient={idClient} />
        </LayoutMainDashboard>
    );
};

export default ClientDetailView;
