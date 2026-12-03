import LayoutDashboard from "@/components/shared/layout/LayoutMainDashboard";
import Metrics from "./components/Metrics";
import ServicesTable from "./components/ServicesTable";

const ServicesView = () => {
    return (
        <>
            <LayoutDashboard
                pageTitle="Adminstración de servicios"
                headerPage={<Metrics />}
            >
                <ServicesTable />
            </LayoutDashboard>
        </>
    );
}

export default ServicesView;