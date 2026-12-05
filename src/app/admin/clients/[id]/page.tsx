import { ClientDetailView } from "@/features/clients";

export const metadata = {
    title: "Clientes - Perfil y expediente",
    description: "Detalle del cliente y línea de tiempo de su historial de atención",
};

export default async function ClientDetailPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;

    return <ClientDetailView idClient={id} />;
}
