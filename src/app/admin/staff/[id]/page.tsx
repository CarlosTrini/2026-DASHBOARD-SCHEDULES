// para edición
import { EditStaffView } from "@/features/staff";

export const metadata = {
    title: "Editar colaborador",
    description: "Edición de datos del colaborador",
};

export default async function EditStaffPage({ params }: { params: Promise<{ id: string }> }) {

    const { id } = await params;

    return <EditStaffView idStaff={id} />
}