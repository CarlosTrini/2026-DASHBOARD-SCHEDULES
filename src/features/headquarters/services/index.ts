
import type { Headquarters } from "@/types/headquarters";

// FAKE DATA
import { mockDelay, mockHeadquarters } from "@/utils/fakeData";

export const HeadquartersActionService = {

    getAllHqByIdOrg: async (idOrg: string): Promise<Headquarters[]> => {

        try {
            await mockDelay();

            if (!idOrg) throw new Error('El id de la organización es necesario');

            const hqsFounded = mockHeadquarters.filter(hq => hq.idOrganization == idOrg);

            if (!hqsFounded) throw new Error('No se encontro la sede con el id proporcionado')

            return hqsFounded;

        } catch (error) {
            console.error('getHqByIdOrg', error)
            throw error;
        }
    },

    getHqsById: async (idHq: string): Promise<Headquarters> => {
        try {

            await mockDelay();

            if (!idHq) {
                throw new Error('El id de la sede es necesario')
            }

            const sedeFounded = mockHeadquarters.find(hq => idHq == hq.id);

            if (!sedeFounded) throw new Error('No se encontro la sede con el id proporcionado')

            return sedeFounded;

        } catch (error) {
            console.error('getHqsById', error);
            throw error;
        }
    }
}