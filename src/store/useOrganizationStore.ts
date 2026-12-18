import type { Organization } from '@/types/systemTypes';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface OrganizationStore {
    currentOrganization: Organization | null; // Tenant / empresa activa de la sesión
    setCurrentOrganization: (organization: Organization) => void;
    clearOrganization: () => void;
}

export const useOrganizationStore = create<OrganizationStore>()(
    persist(
        (set) => ({
            currentOrganization: null,
            setCurrentOrganization: (organization) => set({ currentOrganization: organization }),
            clearOrganization: () => set({ currentOrganization: null }),
        }),
        { name: 'organization-store' },
    ),
);
