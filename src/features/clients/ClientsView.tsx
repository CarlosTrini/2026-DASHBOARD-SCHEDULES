import LayoutDashboard from "@/components/shared/layout/LayoutMainDashboard";
import Metrics from "./components/Metrics";
import ClientsTable from "./components/ClientsTable";

const ClientsView = () => {
    return (
        <LayoutDashboard
            pageTitle="Administración de clientes"
            headerPage={<Metrics />}
        >
            <ClientsTable />
        </LayoutDashboard>
    );
};

export default ClientsView;
