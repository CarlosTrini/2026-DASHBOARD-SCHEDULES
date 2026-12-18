// import { apiClient } from "@/lib/axios";
import type { Client, ClientHistory, Appointments } from "@/types/systemTypes";
import {
    mockClients,
    mockClientHistory,
    mockDelay,
    mockHeadquarters,
    mockAppointments,
    mockServices,
    mockStaff,
} from "@/utils/fakeData";
import { makePagination } from "@/lib/api/paginationApi";
import type { ResponseDataPaginated } from "@/types/apiTypes";
import { getDateInfo } from "@/utils/dates";

export interface ClientMetrics {
    total: number;
    active: number;
    inactive: number;
    blocked: number;
    withNoShows: number;
    activePercentage: number;
}

export type ClientPayload = Omit<
    Client,
    "id" | "idOrganization" | "noShowCount" | "lastVisitAt" | "completedCount" | "nextAppointmentAt" | "createdAt" | "updatedAt"
> & {
    id?: string;
    idOrganization?: string;
    createdAt?: string;
    updatedAt?: string;
};

// Deriva estadísticas de solo lectura desde mockAppointments (espejo de vista v_client_stats)
const enrichClientWithStats = (client: Client): Client => {
    const clientApts = mockAppointments.filter((a) => a.idClient === client.id);
    const completed = clientApts.filter((a) => a.status === "completed");
    const noShowCount = clientApts.filter((a) => a.status === "no_show").length;
    const lastVisitAt = completed
        .map((a) => a.startAt)
        .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0];
    const now = Date.now();
    const nextAppointmentAt = clientApts
        .filter(
            (a) =>
                (a.status === "pending" || a.status === "confirmed") &&
                new Date(a.startAt).getTime() > now
        )
        .map((a) => a.startAt)
        .sort((a, b) => new Date(a).getTime() - new Date(b).getTime())[0];

    return {
        ...client,
        noShowCount,
        completedCount: completed.length,
        lastVisitAt: lastVisitAt || client.lastVisitAt,
        nextAppointmentAt,
    };
};

export interface ClientHistoryEnriched extends ClientHistory {
    staffName: string;
    serviceName?: string;
    headquarterName: string;
}

export interface AppointmentDetailEnriched extends Appointments {
    staffName: string;
    serviceName: string;
    headquarterName: string;
}

export type ClientHistoryPayload = Omit<ClientHistory, "id" | "createdAt" | "updatedAt">;

const resolveStaffName = (idStaff: string) => {
    const staff = mockStaff.find((s) => s.id === idStaff);
    return staff ? `${staff.name} ${staff.lastName}` : "Especialista no asignado";
};

const resolveServiceName = (idService?: string) => {
    if (!idService) return undefined;
    return mockServices.find((s) => s.id === idService)?.name;
};

const resolveHeadquarterName = (idHeadquarter: string) => {
    return mockHeadquarters.find((h) => h.id === idHeadquarter)?.name || "Sede no especificada";
};

export const ClientsActionService = {
    getAllClients: async function (
        page: number = 1,
        limit: number = 10,
        idOrg?: string
    ): Promise<ResponseDataPaginated<Client>> {
        await mockDelay();
        try {
            // Los clientes pertenecen a la organización (compartidos entre sedes)
            const clientsFiltered = mockClients
                .filter((client) => {
                    const matchesOrg = idOrg ? client.idOrganization === idOrg : true;
                    return matchesOrg;
                })
                .map(enrichClientWithStats);

            return makePagination<Client>({
                items: clientsFiltered,
                page,
                limit,
            });
        } catch (error) {
            console.error("getAllClients =>", error);
            throw error;
        }
    },

    getClientById: async function (id: string): Promise<Client> {
        try {
            await mockDelay();

            if (!id) throw new Error("El id del cliente es necesario");

            const clientFound = mockClients.find((c) => c.id === id);

            if (!clientFound) throw new Error("No se ha encontrado este cliente");

            return enrichClientWithStats(clientFound);
        } catch (error) {
            console.error("getClientById =>", error);
            throw error;
        }
    },

    getClientMetrics: async function (idOrg?: string): Promise<ClientMetrics> {
        try {
            await mockDelay();

            const clientsFiltered = (idOrg
                ? mockClients.filter((c) => c.idOrganization === idOrg)
                : mockClients
            ).map(enrichClientWithStats);

            const total = clientsFiltered.length;
            const active = clientsFiltered.filter((c) => c.status === "active").length;
            const inactive = clientsFiltered.filter((c) => c.status === "inactive").length;
            const blocked = clientsFiltered.filter((c) => c.status === "blocked").length;
            const withNoShows = clientsFiltered.filter((c) => (c.noShowCount || 0) > 0).length;

            return {
                total,
                active,
                inactive,
                blocked,
                withNoShows,
                activePercentage: total > 0 ? Math.round((active / total) * 100) : 0,
            };
        } catch (error) {
            console.error("getClientMetrics =>", error);
            throw error;
        }
    },

    getClientHistory: async function (
        idClient: string,
        page: number = 1,
        limit: number = 5
    ): Promise<ResponseDataPaginated<ClientHistoryEnriched>> {
        try {
            await mockDelay(400);

            if (!idClient) throw new Error("El id del cliente es necesario");

            const historyFiltered = mockClientHistory
                .filter((item) => item.idClient === idClient)
                .sort(
                    (a, b) =>
                        new Date(b.performedAt).getTime() - new Date(a.performedAt).getTime()
                )
                .map<ClientHistoryEnriched>((item) => ({
                    ...item,
                    staffName: resolveStaffName(item.idStaff),
                    serviceName: resolveServiceName(item.idService),
                    headquarterName: resolveHeadquarterName(item.idHeadquarter),
                }));

            return makePagination<ClientHistoryEnriched>({
                items: historyFiltered,
                page,
                limit,
            });
        } catch (error) {
            console.error("getClientHistory =>", error);
            throw error;
        }
    },

    getAppointmentDetailById: async function (
        idAppointment: string
    ): Promise<AppointmentDetailEnriched> {
        try {
            await mockDelay(350);

            if (!idAppointment) throw new Error("El id de la cita es necesario");

            const appointmentFound = mockAppointments.find((a) => a.id === idAppointment);
            if (!appointmentFound) throw new Error("No se encontró la cita vinculada");

            const servicesSummary =
                appointmentFound.services
                    ?.map((s) => (s.quantity > 1 ? `${s.name} (x${s.quantity})` : s.name))
                    .join(" + ") || "Servicio";

            return {
                ...appointmentFound,
                staffName: resolveStaffName(appointmentFound.idStaff),
                serviceName: servicesSummary,
                headquarterName: resolveHeadquarterName(appointmentFound.idHeadquarter),
            };
        } catch (error) {
            console.error("getAppointmentDetailById =>", error);
            throw error;
        }
    },

    createClient: async function (clientData: ClientPayload): Promise<Client> {
        try {
            await mockDelay();

            if (!clientData) throw new Error("No se recibió la información del cliente");

            const now = getDateInfo().iso;
            const newClient: Client = {
                ...clientData,
                id: crypto.randomUUID(),
                idOrganization: clientData.idOrganization || "",
                createdAt: now,
                updatedAt: now,
            };

            mockClients.unshift(newClient);
            return enrichClientWithStats(newClient);
        } catch (error) {
            console.error("createClient =>", error);
            throw error;
        }
    },

    updateClient: async function (clientUpdated: ClientPayload): Promise<Client> {
        try {
            await mockDelay();

            if (!clientUpdated || !clientUpdated.id) {
                throw new Error("No se recibió el id o los datos del cliente");
            }

            const now = getDateInfo().iso;
            let result: Client | undefined;

            for (let i = 0; i < mockClients.length; i++) {
                if (mockClients[i].id === clientUpdated.id) {
                    mockClients[i] = {
                        ...mockClients[i],
                        ...clientUpdated,
                        id: mockClients[i].id,
                        createdAt: mockClients[i].createdAt,
                        updatedAt: now,
                    };
                    result = mockClients[i];
                    break;
                }
            }

            if (!result) throw new Error("No se encontró el cliente a actualizar");
            return enrichClientWithStats(result);
        } catch (error) {
            console.error("updateClient =>", error);
            throw error;
        }
    },

    deleteClient: async function (idClient: string = ""): Promise<Client[]> {
        try {
            await mockDelay();

            if (!idClient) {
                throw new Error("No se recibió el id del cliente");
            }

            const idx = mockClients.findIndex((c) => c.id === idClient);
            if (idx !== -1) {
                mockClients.splice(idx, 1);
            }

            return [...mockClients];
        } catch (error) {
            console.error("deleteClient =>", error);
            throw error;
        }
    },

    addClientHistory: async function (
        entry: ClientHistoryPayload
    ): Promise<ClientHistoryEnriched> {
        try {
            await mockDelay(400);

            if (!entry || !entry.idClient) {
                throw new Error("La información del expediente es requerida");
            }

            const now = getDateInfo().iso;
            const newEntry: ClientHistory = {
                ...entry,
                id: crypto.randomUUID(),
                createdAt: now,
                updatedAt: now,
            };

            mockClientHistory.unshift(newEntry);

            return {
                ...newEntry,
                staffName: resolveStaffName(newEntry.idStaff),
                serviceName: resolveServiceName(newEntry.idService),
                headquarterName: resolveHeadquarterName(newEntry.idHeadquarter),
            };
        } catch (error) {
            console.error("addClientHistory =>", error);
            throw error;
        }
    },
};
