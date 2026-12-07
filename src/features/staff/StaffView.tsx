'use client';
import Metrics from "./components/Metrics";
import StaffTable from "./components/StaffTable";
import LayoutMainDashboard from "@/layout/LayoutMainDashboard";

const StaffView = () => {
    return (
        <LayoutMainDashboard
            pageTitle="Adminstración del personal"
            headerPage={<Metrics />}
        >
            <StaffTable />
        </LayoutMainDashboard>
    );
};

export default StaffView;
