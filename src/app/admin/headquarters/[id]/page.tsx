// para edición
import { EditHeadquartersView } from "@/features/headquarters";

export const metadata = {
    title: "Editar sede",
    description: "Edición de datos de la sede",
};

// VISTA PARA EDICIÓN
export default async function EditHeadquartersPage({ params }: { params: Promise<{ id: string }> }) {

    const { id } = await params;

    return <EditHeadquartersView idHeadquarter={id} />
}