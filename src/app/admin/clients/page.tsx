import { ClientsView } from "@/features/clients";

export const metadata = {
    title: "Clientes - Panel de clientes",
    description: "Página para administrar los clientes y pacientes de la organización",
};

export default function ClientsPage() {
    return <ClientsView />;
}
