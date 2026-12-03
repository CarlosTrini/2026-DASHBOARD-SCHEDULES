// para Udate
import { EditServicesView } from "@/features/services";

export const metadata = {
    title: "Servicios - Página de creación de nuevo servicio",
    description: "Página para agregar a los registros un nuevo servicio"
};

export default async function NewServicePage() {
    return <EditServicesView idServices={undefined} isNewServices={true} />
}