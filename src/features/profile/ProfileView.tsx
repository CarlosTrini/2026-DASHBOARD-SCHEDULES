'use client';

import LayoutMainDashboard from "@/layout/LayoutMainDashboard";
import ProfileContent from "./components/ProfileContent";

const ProfileView = () => {
    return (
        <LayoutMainDashboard pageTitle="Mi perfil">
            <ProfileContent />
        </LayoutMainDashboard>
    );
};

export default ProfileView;
