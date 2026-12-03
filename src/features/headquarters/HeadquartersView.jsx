import HeadquartersCards from "./components/HeadquartersCards";
import LayoutMainDashboard from "../../components/shared/layout/LayoutMainDashboard";

const HeadquartersView = () => {
    return (
        <>
            <LayoutMainDashboard
                pageTitle="Administra tus sedes"
            >
                <HeadquartersCards />
            </LayoutMainDashboard>
        </>
    );
};

export default HeadquartersView;