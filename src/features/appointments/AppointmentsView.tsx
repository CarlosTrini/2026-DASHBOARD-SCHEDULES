import LayoutDashboard from "@/layout/LayoutMainDashboard";
import Metrics from "./components/Metrics";
import AppointmentsTable from "./components/AppointmentsTable";

const AppointmentsView = () => {
    return (
        <LayoutDashboard
            pageTitle="Administración de citas"
            headerPage={<Metrics />}
        >
            <AppointmentsTable />
        </LayoutDashboard>
    );
};

export default AppointmentsView;
