// para Udate
import { EditStaffView } from "@/features/staff";

export const metadata = {
    title: "Nuevo colaborador",
    description: "Registro de nuevo colaborador",
};

export default async function NewStaffPage() {
    return <EditStaffView idStaff={undefined} isNewStaff={true} />
}