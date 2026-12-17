import { DashboardView } from "@/features/dashboard";

export const metadata = {
    title: "Dashboard",
    description: "Resumen operativo y métricas de la sede",
};

export default function DashboardPage() {
    return <DashboardView />;
}
