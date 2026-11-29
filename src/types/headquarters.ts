// headquarters.ts
export interface Headquarters {
    id: string;
    idOrganization: string; // ID de la organización / tenant propietario de la sede
    name: string;
    cp?: string;
    street?: string;
    number?: string;
    city?: string;
    state?: string;
    email?: string;
    phone?: string;
    whatsapp?: string;
    status?: "active" | "inactive";
    createdAt: string;
    image?: string;
}