import LayoutDashboard from "@/layout/LayoutMainDashboard";
import Metrics from "./components/Metrics";
import SchedulesTable from "./components/SchedulesTable";

const SchedulesView = () => {
    return (
        <LayoutDashboard
            pageTitle="Administración de citas"
            headerPage={<Metrics />}
        >
            <SchedulesTable />
        </LayoutDashboard>
    );
};

export default SchedulesView;
