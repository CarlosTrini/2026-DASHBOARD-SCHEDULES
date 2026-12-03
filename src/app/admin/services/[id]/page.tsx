// para edición
import { EditServicesView } from "@/features/services";

export const metadata = {
    title: "Servicios - Página de edición de servicios",
    description: "Página para editar la información de los servicios"
};

export default async function EditServicesPage({ params }: { params: Promise<{ id: string }> }) {

    const { id } = await params;

    return <EditServicesView idServices={id} />
}