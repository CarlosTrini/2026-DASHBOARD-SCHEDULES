// import { apiClient } from "@/lib/axios";
import type { ProfileResponse, UpdateProfilePayload } from "@/types/apiTypes";
import type { EffectiveStaffStatus, Staff } from "@/types/systemTypes";
import {
    mockDelay,
    mockHeadquarters,
    mockOrganizations,
    mockStaff,
    mockStaffTimeOff,
} from "@/utils/fakeData";
import { getDateInfo } from "@/utils/dates";

// Construye la respuesta completa del perfil con estado efectivo y nombres de org/sedes
const buildProfileResponse = (staff: Staff): ProfileResponse => {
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

    const organization = mockOrganizations.find((o) => o.id === staff.idOrganization);
    const headquartersNames = staff.idHeadquarters
        .map((hqId) => mockHeadquarters.find((h) => h.id === hqId)?.name)
        .filter((name): name is string => Boolean(name));

    const { password: _omitPassword, ...safeStaff } = staff;

    return {
        ...safeStaff,
        effectiveStatus,
        currentTimeOff: activeTimeOff,
        organizationName: organization?.name || "Organización",
        headquartersNames,
    };
};

export const ProfileActionService = {
    getMyProfile: async function (idStaff: string): Promise<ProfileResponse> {
        await mockDelay(350);
        try {
            if (!idStaff) throw new Error("No se encontró la sesión del usuario");

            const staffFound = mockStaff.find((s) => s.id === idStaff);
            if (!staffFound) throw new Error("No se encontró la información de tu perfil");

            return buildProfileResponse(staffFound);
        } catch (error) {
            console.error("getMyProfile =>", error);
            throw error;
        }
    },

    updateMyProfile: async function (
        payload: UpdateProfilePayload
    ): Promise<ProfileResponse> {
        await mockDelay(400);
        try {
            if (!payload || !payload.id) {
                throw new Error("No se recibió la información completa del perfil");
            }

            const idx = mockStaff.findIndex((s) => s.id === payload.id);
            if (idx === -1) throw new Error("No se encontró el perfil a actualizar");

            const now = getDateInfo().iso;
            const { password: _newPassword, ...restPayload } = payload;

            // Con backend real: si payload.password viene con valor, el servidor actualiza staff.password_hash
            mockStaff[idx] = {
                ...mockStaff[idx],
                ...restPayload,
                id: mockStaff[idx].id,
                idOrganization: mockStaff[idx].idOrganization,
                name: restPayload.name.trim(),
                lastName: restPayload.lastName.trim(),
                email: restPayload.email.trim(),
                phone: restPayload.phone.trim(),
                emergencyContactName: restPayload.emergencyContactName?.trim() || undefined,
                emergencyContactPhone: restPayload.emergencyContactPhone?.trim() || undefined,
                street: restPayload.street.trim(),
                city: restPayload.city.trim(),
                state: restPayload.state.trim(),
                zipCode: restPayload.zipCode.trim(),
                createdAt: mockStaff[idx].createdAt,
                updatedAt: now,
            };

            return buildProfileResponse(mockStaff[idx]);
        } catch (error) {
            console.error("updateMyProfile =>", error);
            throw error;
        }
    },
};
