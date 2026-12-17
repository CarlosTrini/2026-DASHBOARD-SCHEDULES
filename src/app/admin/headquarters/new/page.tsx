// para Udate
import { EditHeadquartersView } from "@/features/headquarters";

export const metadata = {
    title: "Nueva sede",
    description: "Registro de nueva sede",
};

export default async function NewHeadquartersPage() {
    return <EditHeadquartersView idHeadquarter={undefined} isNewHeadquarter={true} />
}