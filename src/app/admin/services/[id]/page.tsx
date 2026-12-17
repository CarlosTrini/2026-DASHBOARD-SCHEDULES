// para edición
import { EditServicesView } from "@/features/services";

export const metadata = {
    title: "Editar servicio",
    description: "Edición de datos del servicio",
};

export default async function EditServicesPage({ params }: { params: Promise<{ id: string }> }) {

    const { id } = await params;

    return <EditServicesView idServices={id} />
}