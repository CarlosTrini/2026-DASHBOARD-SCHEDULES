import type { authLoginData } from "../signin/schemas/authLoginSchema";
// FAKE DATA
import { mockOrganizations, mockStaff } from "@/utils/fakeData";
import type { Organization, UserSystem } from "@/types/systemTypes";

export interface AuthLoginResponse {
    user: UserSystem;
    organization: Organization | null;
}

export const AuthActionService = {

    authLogin: async (data: authLoginData): Promise<AuthLoginResponse> => {

        try {
            const staffMember = mockStaff.find(
                (item) => item.email.toLocaleLowerCase().trim() === data.email.toLocaleLowerCase().trim()
            );

            // por mock se evalua solo el email, ya con back se evaluan haya
            if (!staffMember) throw new Error('Credenciales inválidas.');

            const organization =
                mockOrganizations.find((org) => org.id === staffMember.idOrganization) || null;

            return {
                user: {
                    id: staffMember.id,
                    idOrganization: staffMember.idOrganization,
                    token: 'soy-un-token-fake',
                    idHeadquarters: staffMember.idHeadquarters,
                    name: staffMember.name,
                    lastName: staffMember.lastName,
                    email: staffMember.email,
                    emailVerified: staffMember.emailVerified ?? false,
                    role: staffMember.role,
                    permissions: staffMember.permissions ?? [],
                    image: staffMember.image,
                    status: staffMember.status,
                },
                organization,
            };
        } catch (error: unknown) {
            console.error('AUTH-LOGIN ==>', error);
            const message =
                error instanceof Error
                    ? error.message
                    : 'Error al autenticar';

            throw new Error(message);

            //     // PARA CON AXIOS
            //     console.error('AUTH-LOGIN ==>', error);

            //     let message = 'Error al autenticar';

            //     if (axios.isAxiosError(error)) {
            //         message = error.response?.data?.message || message;
            //     } else if (error instanceof Error) {
            //         message = error.message;
            //     }

            //     throw new Error(message);
            // }
        }
    }

};