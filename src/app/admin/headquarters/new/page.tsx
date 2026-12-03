// para Udate
import { EditHeadquartersView } from "@/features/headquarters";

export const metadata = {
    title: "Sedes - Nueva sede",
    description: "Página para agregar una nueva sede"
};

export default async function NewHeadquartersPage() {
    return <EditHeadquartersView idHeadquarter={undefined} isNewHeadquarter={true} />
}