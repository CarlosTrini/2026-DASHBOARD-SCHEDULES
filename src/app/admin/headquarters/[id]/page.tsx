// para edición
import { EditHeadquartersView } from "@/features/headquarters";

export const metadata = {
    title: "Sedes - Página de edición de las sedes",
    description: "Página para editar la información la sede seleccionada"
};

// VISTA PARA EDICIÓN
export default async function EditHeadquartersPage({ params }: { params: Promise<{ id: string }> }) {

    const { id } = await params;

    return <EditHeadquartersView idHeadquarter={id} />
}