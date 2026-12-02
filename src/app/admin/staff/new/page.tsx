// para Udate
import { EditStaffView } from "@/features/staff";

export const metadata = {
    title: "Personal - Página de creación de nuevo personal",
    description: "Página para agregar a los registros a un nuevo personal"
};

export default async function NewStaffPage() {
    return <EditStaffView idStaff={undefined} isNewStaff={true} />
}