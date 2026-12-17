import { ClientDetailView } from "@/features/clients";

export const metadata = {
    title: "Perfil de cliente",
    description: "Detalle y línea de tiempo del cliente",
};

export default async function ClientDetailPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;

    return <ClientDetailView idClient={id} />;
}
