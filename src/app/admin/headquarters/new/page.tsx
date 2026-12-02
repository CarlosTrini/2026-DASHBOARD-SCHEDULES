// para Udate
import { EditHeadquartersView } from "@/features/headquarters";

export const metadata = {
    title: "Personal - Panel de edición del personal",
    description: "Página para agregar un nueva sede "
};

export default async function NewHeadquartersPage() {
    return <EditHeadquartersView idHeadquarter={undefined} isNewHeadquarter={true} />
}