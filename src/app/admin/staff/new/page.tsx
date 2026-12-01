// para Udate
import { EditStaffView } from "@/features/staff";

export const metadata = {
    title: "Personal - Panel de edición del personal",
    description: "Página para editar la información del personal"
};

export default async function NewStaffPage() {
    return <EditStaffView idStaff={undefined} isNewStaff={true} />
}