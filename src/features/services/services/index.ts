// import { apiClient } from "@/lib/axios";
import type { Service, ServiceCategory } from "@/types/systemTypes";
import { mockDelay, mockOrganizations, mockServiceCategories, mockServices } from "@/utils/fakeData";
import { makePagination } from "@/lib/api/paginationApi";
import type { ResponseDataPaginated } from "@/types/apiTypes";
import { getDateInfo } from "@/utils/dates";

export interface ServiceMetrics {
    total: number;
    available: number;
    unavailable: number;
    withDiscount: number;
    averagePrice: number;
    availablePercentage: number;
}

export type ServicePayload = Omit<Service, "id" | "idOrganization" | "createdAt" | "updatedAt"> & {
    id?: string;
    idOrganization?: string;
    createdAt?: string;
    updatedAt?: string;
};

export const ServicesActionService = {
    getAllServices: async function (
        page: number = 1,
        limit: number = 10,
        idHq: string,
        idOrg?: string
    ): Promise<ResponseDataPaginated<Service>> {
        await mockDelay();
        try {
            // 1. Filtrar por sede (y organización si se proporciona)
            const servicesFiltered = mockServices.filter((service) => {
                const matchesHq = idHq ? service.idHeadquarters.includes(idHq) : true;
                const matchesOrg = idOrg ? service.idOrganization === idOrg : true;
                return matchesHq && matchesOrg;
            });

            // 2. Paginar
            return makePagination<Service>({
                items: servicesFiltered,
                page,
                limit,
            });
        } catch (error) {
            console.error("getAllServices =>", error);
            throw error;
        }
    },

    getServiceById: async function (id: string): Promise<Service> {
        try {
            await mockDelay();

            if (!id) throw new Error("El id del servicio es necesario");

            const serviceFound = mockServices.find((s) => s.id === id);

            if (!serviceFound) throw new Error("No se ha encontrado este servicio");

            return serviceFound;
        } catch (error) {
            console.error("getServiceById =>", error);
            throw error;
        }
    },

    getServiceCategories: async function (idOrg?: string): Promise<ServiceCategory[]> {
        await mockDelay(200);
        return mockServiceCategories
            .filter((c) => (idOrg ? c.idOrganization === idOrg : true))
            .sort((a, b) => a.sortOrder - b.sortOrder);
    },

    getServiceMetrics: async function (idHq: string): Promise<ServiceMetrics> {
        try {
            await mockDelay();

            const servicesFiltered = idHq
                ? mockServices.filter((s) => s.idHeadquarters.includes(idHq))
                : mockServices;

            const total = servicesFiltered.length;
            const available = servicesFiltered.filter((s) => s.available).length;
            const unavailable = total - available;
            const withDiscount = servicesFiltered.filter(
                (s) => s.discountPercent > 0
            ).length;
            const averagePrice =
                total > 0
                    ? Math.round(
                        servicesFiltered.reduce((acc, s) => acc + s.price, 0) / total
                    )
                    : 0;

            return {
                total,
                available,
                unavailable,
                withDiscount,
                averagePrice,
                availablePercentage: total > 0 ? Math.round((available / total) * 100) : 0,
            };
        } catch (error) {
            console.error("getServiceMetrics =>", error);
            throw error;
        }
    },

    createService: async function (serviceData: ServicePayload): Promise<Service> {
        try {
            await mockDelay();


            if (!serviceData) throw new Error("No se recibió la información del servicio");

            const now = getDateInfo().iso;
            const idOrg = serviceData.idOrganization || "";
            const org = mockOrganizations.find((o) => o.id === idOrg);
            const matchedCat = serviceData.categoryId
                ? mockServiceCategories.find((c) => c.id === serviceData.categoryId)
                : undefined;
            const newService: Service = {
                ...serviceData,
                id: crypto.randomUUID(),
                idOrganization: idOrg,
                categoryId: matchedCat?.id ?? serviceData.categoryId ?? null,
                category: matchedCat?.name || serviceData.category,
                currency: org?.defaultCurrency || serviceData.currency || "MXN",
                createdAt: now,
                updatedAt: now,
            };

            mockServices.unshift(newService);
            return newService;
        } catch (error) {
            console.error("createService =>", error);
            throw error;
        }
    },

    updateService: async function (serviceUpdated: ServicePayload): Promise<Service[]> {
        try {
            await mockDelay();

            if (!serviceUpdated || !serviceUpdated.id) {
                throw new Error("No se recibió el id o los datos del servicio");
            }

            const now = getDateInfo().iso;
            const updatedMockServices = mockServices.map((s) => {
                if (s.id === serviceUpdated.id) {
                    return {
                        ...s,
                        ...serviceUpdated,
                        id: s.id,
                        createdAt: s.createdAt,
                        updatedAt: now,
                    };
                }
                return s;
            });

            return updatedMockServices;
        } catch (error) {
            console.error("updateService =>", error);
            throw error;
        }
    },

    deleteService: async function (
        idService: string = "",
        idHq: string = ""
    ): Promise<Service[]> {
        try {
            await mockDelay();

            if (!idService || !idHq) {
                throw new Error("No se recibió el id del servicio o de la sede");
            }

            return mockServices.filter((s) => s.id !== idService);
        } catch (error) {
            console.error("deleteService =>", error);
            throw error;
        }
    },
};
