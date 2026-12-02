// para edición
import { EditStaffView } from "@/features/staff";

export const metadata = {
    title: "Personal - Página de edición del personal",
    description: "Página para editar la información del personal"
};

export default async function EditStaffPage({ params }: { params: Promise<{ id: string }> }) {

    const { id } = await params;

    return <EditStaffView idStaff={id} />
}