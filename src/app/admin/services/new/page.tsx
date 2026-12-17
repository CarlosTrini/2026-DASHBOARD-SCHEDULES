// para Udate
import { EditServicesView } from "@/features/services";

export const metadata = {
    title: "Nuevo servicio",
    description: "Registro de nuevo servicio",
};

export default async function NewServicePage() {
    return <EditServicesView idServices={undefined} isNewServices={true} />
}