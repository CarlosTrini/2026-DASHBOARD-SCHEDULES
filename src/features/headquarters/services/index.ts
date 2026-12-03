
import type { Headquarters } from "@/types/headquarters";

// FAKE DATA
import { mockDelay, mockHeadquarters } from "@/utils/fakeData";
import { AddUpdateHeadquartersData } from "../schemas/AddUpdateHeadquartersSchema";
import { getDateInfo } from "@/utils/dates";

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
    },

    updateHeadquarter: async (hq: AddUpdateHeadquartersData) => {
        try {

            await mockDelay();
            hq.updatedAt = getDateInfo().iso;


            if (!hq || !hq.id) {
                throw new Error('El id de la sede es necesario');
            }

            const sedeFounded = mockHeadquarters.find(item => item.id == hq.id);

            if (!sedeFounded) throw new Error('No se encontro la sede con el id proporcionado');

            return { ...sedeFounded, ...hq };

        } catch (error) {
            console.error('update hq', error);
            throw error;
        }
    },

    createHeadquarter: async (hq: AddUpdateHeadquartersData) => {
        try {

            await mockDelay();

            if (!hq) {
                throw new Error('No se recibió la información de la sede');
            }

            const newHeadquarter: AddUpdateHeadquartersData = {
                ...hq,
                id: crypto.randomUUID(),
                createdAt: getDateInfo().iso,
                updatedAt: getDateInfo().iso,
            };

            console.log('en servicio', newHeadquarter);

            return newHeadquarter;

        } catch (error) {
            console.error('create hq', error);
            throw error;
        }
    },
    deleteHeadquarter: async function (idHq: string = '') {
        try {

            await mockDelay();
            // if (!idHq) throw new Error('No se recibió id del personal o sede');



            return mockHeadquarters;
        } catch (error) {
            console.error('update staff ==>', error);
            throw error;
        }
    },

}