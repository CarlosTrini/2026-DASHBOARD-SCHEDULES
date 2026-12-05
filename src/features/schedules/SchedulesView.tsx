import LayoutDashboard from "@/components/shared/layout/LayoutMainDashboard";
import Metrics from "./components/Metrics";
import SchedulesBoard from "./components/SchedulesBoard";

const SchedulesView = () => {
    return (
        <LayoutDashboard
            pageTitle="Administración de citas"
            headerPage={<Metrics />}
        >
            <SchedulesBoard />
        </LayoutDashboard>
    );
};

export default SchedulesView;
