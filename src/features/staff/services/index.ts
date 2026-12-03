// import { apiClient } from "@/lib/axios";
import { Staff } from "@/types/systemTypes";
import type { StaffMetrics } from "../types/index";
import type { AddUpdateStaffData } from "../schemas/AddUpdateStaffSchema";

import { mockDelay, mockStaff } from "@/utils/fakeData";
import { makePagination } from "@/lib/api/paginationApi";
import { ResponseDataPaginated } from "@/types/apiTypes";
import { getDateInfo } from "@/utils/dates";



export const StaffActionService = {
    getAllStaff: async function (page: number = 1, limit: number = 10, idHq: string): Promise<ResponseDataPaginated<Staff>> {
        // data del personal que se ve en la data
        await mockDelay();
        try {
            // 1 - FILTRAR POR LOS QUE PERTENECEN A LA SEDE
            const staffFiltered = mockStaff.filter(staff => staff.idHeadquarter.includes(idHq));

            // 2- PAGINAR
            const data = makePagination<Staff>({
                items: staffFiltered,
                page,
                limit
            })
            return data;
        } catch (error) {
            console.error('getAllStaff =>', error);
            throw error;
        }
    },

    getStaffById: async function (id: string): Promise<Staff> {
        try {
            await mockDelay();

            const staffFounded = mockStaff.find(s => s.id == id);

            if (!staffFounded) throw new Error('No se ha encontrado a este usuario');


            return staffFounded;
        } catch (error) {
            console.error('getStaffId =>', error);
            throw error;
        }

    },

    getStaffMetrics: async function (idHq: string): Promise<StaffMetrics> {
        // todo el personal de la sede
        try {
            // const res = await fetch('/api/staff');
            // if (!res.ok) throw new Error(`HTTP ${res.status}`);

            // const data: unknown = await res.json();    // unknown: no confiamos todavía
            // return z.array(StaffSchema).parse(data);   // valida y devuelve tipado
            const staffFiltered = mockStaff.filter(staff => staff.idHeadquarter.includes(idHq));

            const totalStaff = staffFiltered.length;
            const activeStaff = staffFiltered.filter((p) => p.status === "active").length
            return {
                total: totalStaff,
                status: {
                    active: activeStaff,
                    inactive: staffFiltered.filter((p) => p.status === "inactive").length,
                    leave: staffFiltered.filter((p) => p.status === "vacation").length,
                    dayOff: staffFiltered.filter((p) => p.status === "sick").length
                },
                staffActive: {
                    percentaje: totalStaff > 0 ? Math.round((activeStaff / totalStaff) * 100) : 0,
                },
            };
        } catch (error) {
            console.error('getStaffMetrics =>', error)
            throw error;
        }

    },

    updateStaff: async function (staffUpdated: AddUpdateStaffData) {
        try {

            staffUpdated.updatedAt = getDateInfo().iso;

            await mockDelay();
            if (!staffUpdated) throw new Error('No se recibió data el personal');

            const updateMockStaff = mockStaff.map(s => {
                if (s.id == staffUpdated.id) {
                    return { ...s, ...staffUpdated, id: s.id, createdAt: s.createdAt, updatedAt: staffUpdated.updatedAt ?? s.updatedAt };
                }
                return s;
            });

            throw new Error('falló alv...')
            return updateMockStaff;
        } catch (error) {
            console.error('update staff ==>', error);
            throw error;
        }
    },

    deleteStaff: async function (idStaff: string = '', idHq: string = '') {
        try {

            await mockDelay();
            if (!idStaff || !idHq) throw new Error('No se recibió id del personal o sede');



            return mockStaff;
        } catch (error) {
            console.error('update staff ==>', error);
            throw error;
        }
    },

    createStaff: async function (staffData: AddUpdateStaffData) {

        try {


            await mockDelay();
            if (!staffData) throw new Error('No se recibió data el personal');

            const newStaff: AddUpdateStaffData = {
                ...staffData,
                id: crypto.randomUUID(),
                createdAt: getDateInfo().iso,
                updatedAt: getDateInfo().iso,
            };

            console.log(newStaff)

            return staffData;
        } catch (error) {
            console.error('create staff ==>', error);
            throw error;
        }
    }

}

