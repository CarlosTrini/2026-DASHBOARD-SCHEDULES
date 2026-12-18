// import { apiClient } from "@/lib/axios";
import type { EffectiveStaffStatus, Staff, StaffTimeOff, TimeOffType } from "@/types/systemTypes";
import type { StaffMetrics } from "../types/index";
import type { AddUpdateStaffData } from "../schemas/AddUpdateStaffSchema";

import { mockDelay, mockStaff, mockStaffTimeOff } from "@/utils/fakeData";
import { makePagination } from "@/lib/api/paginationApi";
import type { ResponseDataPaginated } from "@/types/apiTypes";
import { getDateInfo } from "@/utils/dates";

// Resuelve effectiveStatus cruzando staff.status con ausencias vigentes en staff_time_off (v_staff_current_status)
const resolveStaffWithStatus = (staff: Staff): Staff => {
    const now = Date.now();
    const activeTimeOff =
        mockStaffTimeOff.find((t) => {
            if (t.idStaff !== staff.id) return false;
            const start = new Date(t.startsAt).getTime();
            const end = new Date(t.endsAt).getTime();
            return now >= start && now < end;
        }) || null;

    const effectiveStatus: EffectiveStaffStatus =
        staff.status === "active" && activeTimeOff ? activeTimeOff.type : staff.status;

    return {
        ...staff,
        effectiveStatus,
        currentTimeOff: activeTimeOff,
    };
};

export interface CreateStaffTimeOffPayload {
    idOrganization: string;
    idStaff: string;
    type: TimeOffType;
    startsAt: string;
    endsAt: string;
    reason?: string;
}

export const StaffActionService = {
    getAllStaff: async function (
        page: number = 1,
        limit: number = 10,
        idHq: string
    ): Promise<ResponseDataPaginated<Staff>> {
        await mockDelay();
        try {
            const staffFiltered = mockStaff
                .filter((staff) => (idHq ? staff.idHeadquarters.includes(idHq) : true))
                .map(resolveStaffWithStatus);

            return makePagination<Staff>({
                items: staffFiltered,
                page,
                limit,
            });
        } catch (error) {
            console.error("getAllStaff =>", error);
            throw error;
        }
    },

    getStaffById: async function (id: string): Promise<Staff> {
        try {
            await mockDelay();

            const staffFounded = mockStaff.find((s) => s.id === id);
            if (!staffFounded) throw new Error("No se ha encontrado a este usuario");

            return resolveStaffWithStatus(staffFounded);
        } catch (error) {
            console.error("getStaffById =>", error);
            throw error;
        }
    },

    getStaffMetrics: async function (idHq: string): Promise<StaffMetrics> {
        try {
            const staffFiltered = mockStaff
                .filter((staff) => (idHq ? staff.idHeadquarters.includes(idHq) : true))
                .map(resolveStaffWithStatus);

            const totalStaff = staffFiltered.length;
            const activeStaff = staffFiltered.filter(
                (p) => (p.effectiveStatus || p.status) === "active"
            ).length;

            return {
                total: totalStaff,
                status: {
                    active: activeStaff,
                    inactive: staffFiltered.filter(
                        (p) =>
                            p.status === "inactive" ||
                            p.status === "suspended" ||
                            p.status === "terminated"
                    ).length,
                    leave: staffFiltered.filter(
                        (p) =>
                            p.effectiveStatus === "vacation" || p.effectiveStatus === "leave"
                    ).length,
                    dayOff: staffFiltered.filter(
                        (p) =>
                            p.effectiveStatus === "sick" ||
                            p.effectiveStatus === "day_off" ||
                            p.effectiveStatus === "training"
                    ).length,
                },
                staffActive: {
                    percentaje: totalStaff > 0 ? Math.round((activeStaff / totalStaff) * 100) : 0,
                },
            };
        } catch (error) {
            console.error("getStaffMetrics =>", error);
            throw error;
        }
    },

    getStaffTimeOff: async function (idStaff: string): Promise<StaffTimeOff[]> {
        await mockDelay(200);
        return mockStaffTimeOff
            .filter((t) => t.idStaff === idStaff)
            .sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime());
    },

    createStaffTimeOff: async function (
        payload: CreateStaffTimeOffPayload
    ): Promise<StaffTimeOff> {
        await mockDelay(300);
        if (new Date(payload.endsAt) <= new Date(payload.startsAt)) {
            throw new Error("La fecha de fin debe ser posterior a la de inicio");
        }
        const now = getDateInfo().iso;
        const entry: StaffTimeOff = {
            ...payload,
            id: crypto.randomUUID(),
            createdAt: now,
            updatedAt: now,
        };
        mockStaffTimeOff.unshift(entry);
        return entry;
    },

    deleteStaffTimeOff: async function (idTimeOff: string): Promise<void> {
        await mockDelay(250);
        const idx = mockStaffTimeOff.findIndex((t) => t.id === idTimeOff);
        if (idx !== -1) {
            mockStaffTimeOff.splice(idx, 1);
        }
    },

    updateStaff: async function (staffUpdated: AddUpdateStaffData) {
        try {
            const now = getDateInfo().iso;
            await mockDelay();
            if (!staffUpdated || !staffUpdated.id) {
                throw new Error("No se recibió data del personal");
            }

            // En edición nunca se sobreescribe contraseña desde este endpoint
            const { password: _ignorePwd, ...safeData } = staffUpdated;

            const idx = mockStaff.findIndex((s) => s.id === staffUpdated.id);
            if (idx !== -1) {
                mockStaff[idx] = {
                    ...mockStaff[idx],
                    ...safeData,
                    id: mockStaff[idx].id,
                    idOrganization: mockStaff[idx].idOrganization,
                    createdAt: mockStaff[idx].createdAt,
                    updatedAt: now,
                };
            }
            return mockStaff;
        } catch (error) {
            console.error("updateStaff ==>", error);
            throw error;
        }
    },

    deleteStaff: async function (idStaff: string = "", idHq: string = "") {
        try {
            await mockDelay();
            if (!idStaff || !idHq) throw new Error("No se recibió id del personal o sede");
            const idx = mockStaff.findIndex((s) => s.id === idStaff);
            if (idx !== -1) {
                mockStaff.splice(idx, 1);
            }
            return mockStaff;
        } catch (error) {
            console.error("deleteStaff ==>", error);
            throw error;
        }
    },

    createStaff: async function (staffData: AddUpdateStaffData) {
        try {
            await mockDelay();
            if (!staffData) throw new Error("No se recibió data del personal");

            const now = getDateInfo().iso;
            const { password: _pwd, ...rest } = staffData;
            const newStaff: Staff = {
                ...rest,
                id: crypto.randomUUID(),
                idOrganization: staffData.idOrganization || "",
                createdAt: now,
                updatedAt: now,
            };

            mockStaff.unshift(newStaff);
            return newStaff;
        } catch (error) {
            console.error("createStaff ==>", error);
            throw error;
        }
    },
};
