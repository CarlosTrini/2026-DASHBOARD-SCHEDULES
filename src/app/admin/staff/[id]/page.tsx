// para edición
import { EditStaffView } from "@/features/staff";

export const metadata = {
    title: "Personal - Panel de edición del personal",
    description: "Página para editar la información del personal"
};

export default async function StaffPage({ params }: { params: Promise<{ id: string }> }) {

    const { id } = await params;

    return <EditStaffView idStaff={id} />
}