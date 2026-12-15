import {
    addDays,
    addMinutes,
    setHours,
    setMilliseconds,
    setMinutes,
    setSeconds,
} from "date-fns";
import {
    type AvailabilitySchedule,
    type AvailabilityTime,
    type Client,
    type ClientHistory,
    type Days,
    type DaySchedule,
    type PaymentStatusSchedule,
    type RoleSystem,
    type Schedule,
    type ScheduleServiceItem,
    type ScheduleSource,
    type Service,
    type Staff,
    type StatusClient,
    type StatusSchedule,
    type StatusStaff,
} from "@/types/systemTypes";
import {
    ALL_WEEK_DAYS,
    PERMISSIONS_ADMIN,
    PERMISSIONS_EMPLOYEE,
    PERMISSIONS_RECEPTIONIST,
} from "@/utils/constants";
import type { Headquarters, StatusHeadquarter } from "@/types/headquarters";
import { buildStaffSchedule } from "./schedulesBuilder";

// ==========================================
// TENANTS / ORGANIZACIONES (3 GIROS)
// ==========================================
export const MOCK_ORGANIZATION_ID = "org_dental_sonrisas_01"; // Dentista (5 sedes)
export const MOCK_ORGANIZATION_ID_2 = "org_aura_peluqueria_02"; // Estética / Peluquería (2 sedes)
export const MOCK_ORGANIZATION_ID_3 = "org_tinta_eterna_03"; // Estudio de Tatuajes (3 sedes)

export const mockDelay = (ms: number = 500) =>
    new Promise((res) => setTimeout(res, ms));

// ==========================================
// HELPERS INTERNOS PARA CONSTRUCCIÓN DE MOCKS
// ==========================================
const buildHqSchedule = (
    closedDays: Days[],
    startTime: string = "09:00",
    endTime: string = "19:00",
    halfDay?: { day: Days; startTime: string; endTime: string }
): DaySchedule[] =>
    ALL_WEEK_DAYS.map((dayOfWeek) => {
        if (closedDays.includes(dayOfWeek)) {
            return { dayOfWeek, isActive: false, startTime, endTime };
        }
        if (halfDay && halfDay.day === dayOfWeek) {
            return {
                dayOfWeek,
                isActive: true,
                startTime: halfDay.startTime,
                endTime: halfDay.endTime,
            };
        }
        return { dayOfWeek, isActive: true, startTime, endTime };
    });

const buildRelativeSlot = (
    dayOffset: number,
    hour: number,
    minute: number,
    durationMinutes: number,
    omitEndAt: boolean = false
): { startAt: string; endAt?: string } => {
    const base = setMilliseconds(
        setSeconds(
            setMinutes(setHours(addDays(new Date(), dayOffset), hour), minute),
            0
        ),
        0
    );
    return {
        startAt: base.toISOString(),
        ...(omitEndAt ? {} : { endAt: addMinutes(base, durationMinutes).toISOString() }),
    };
};

const permissionsByRole = (role: RoleSystem) => {
    if (role === "administrator") return PERMISSIONS_ADMIN;
    if (role === "receptionist") return PERMISSIONS_RECEPTIONIST;
    return PERMISSIONS_EMPLOYEE;
};

const makeServiceItem = (
    service: Service,
    quantity: number = 1
): ScheduleServiceItem => {
    const unit =
        service.discount && service.discount > 0
            ? service.price * (1 - service.discount / 100)
            : service.price;
    return {
        idService: service.id,
        name: service.name,
        quantity,
        durationMinutes: service.durationMinutes,
        price: service.price,
        discount: service.discount,
        finalPrice: Math.round(unit * quantity * 100) / 100,
    };
};

// ==========================================
// 1. SEDES (headquarters)
// Dentista: 5 | Estética: 2 | Tatuajes: 3
// ==========================================
const hqInput: Array<{
    id: string;
    idOrganization: string;
    organization: string;
    name: string;
    slug: string;
    isMain?: boolean;
    status: StatusHeadquarter;
    timezone: string;
    image: string;
    zipCode: string;
    street: string;
    number: string;
    city: string;
    state: string;
    email: string;
    phone: string;
    whatsapp: string;
    schedules: DaySchedule[];
}> = [
    // --- DENTISTA: Dental Sonrisas (5 sedes) ---
    {
        id: "dental-hq-01",
        idOrganization: MOCK_ORGANIZATION_ID,
        organization: "Dental Sonrisas",
        name: "Dental Sonrisas - Sede Centro",
        slug: "dental-sonrisas-centro",
        isMain: true,
        status: "active",
        timezone: "America/Mexico_City",
        image: "https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=600&q=80",
        zipCode: "06000",
        street: "Av. Juárez",
        number: "120",
        city: "Ciudad de México",
        state: "CDMX",
        email: "centro@dentalsonrisas.com",
        phone: "5511112222",
        whatsapp: "5215511112222",
        schedules: buildHqSchedule(["sunday"], "08:00", "20:00", {
            day: "saturday",
            startTime: "09:00",
            endTime: "15:00",
        }),
    },
    {
        id: "dental-hq-02",
        idOrganization: MOCK_ORGANIZATION_ID,
        organization: "Dental Sonrisas",
        name: "Dental Sonrisas - Sede Polanco",
        slug: "dental-sonrisas-polanco",
        status: "active",
        timezone: "America/Mexico_City",
        image: "https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=600&q=80",
        zipCode: "11560",
        street: "Av. Presidente Masaryk",
        number: "312",
        city: "Ciudad de México",
        state: "CDMX",
        email: "polanco@dentalsonrisas.com",
        phone: "5522223333",
        whatsapp: "5215522223333",
        schedules: buildHqSchedule(["sunday", "monday"], "09:00", "19:00"),
    },
    {
        id: "dental-hq-03",
        idOrganization: MOCK_ORGANIZATION_ID,
        organization: "Dental Sonrisas",
        name: "Dental Sonrisas - Sede Guadalajara",
        slug: "dental-sonrisas-gdl",
        status: "active",
        timezone: "America/Mexico_City",
        image: "https://images.unsplash.com/photo-1606811841689-23dfddce3e95?auto=format&fit=crop&w=600&q=80",
        zipCode: "44610",
        street: "Av. Américas",
        number: "1450",
        city: "Guadalajara",
        state: "Jalisco",
        email: "gdl@dentalsonrisas.com",
        phone: "3333334444",
        whatsapp: "5213333334444",
        schedules: buildHqSchedule(["sunday"], "09:00", "18:30", {
            day: "saturday",
            startTime: "09:00",
            endTime: "14:00",
        }),
    },
    {
        id: "dental-hq-04",
        idOrganization: MOCK_ORGANIZATION_ID,
        organization: "Dental Sonrisas",
        name: "Dental Sonrisas - Sede Monterrey",
        slug: "dental-sonrisas-mty",
        status: "maintenance",
        timezone: "America/Monterrey",
        image: "https://images.unsplash.com/photo-1609840114035-3c981b782dfe?auto=format&fit=crop&w=600&q=80",
        zipCode: "66269",
        street: "Av. Lázaro Cárdenas",
        number: "2400",
        city: "San Pedro Garza García",
        state: "Nuevo León",
        email: "mty@dentalsonrisas.com",
        phone: "8144445555",
        whatsapp: "5218144445555",
        schedules: buildHqSchedule(["sunday", "saturday"], "08:30", "18:00"),
    },
    {
        id: "dental-hq-05",
        idOrganization: MOCK_ORGANIZATION_ID,
        organization: "Dental Sonrisas",
        name: "Dental Sonrisas - Sede Querétaro",
        slug: "dental-sonrisas-qro",
        status: "inactive",
        timezone: "America/Mexico_City",
        image: "https://images.unsplash.com/photo-1598256989800-fe5f95da9787?auto=format&fit=crop&w=600&q=80",
        zipCode: "76000",
        street: "Av. Zaragoza",
        number: "215",
        city: "Santiago de Querétaro",
        state: "Querétaro",
        email: "qro@dentalsonrisas.com",
        phone: "4425556666",
        whatsapp: "5214425556666",
        schedules: buildHqSchedule(["sunday"], "10:00", "19:00"),
    },

    // --- PELUQUERÍA / ESTÉTICA: Aura Studio & Hair (2 sedes) ---
    {
        id: "hair-hq-01",
        idOrganization: MOCK_ORGANIZATION_ID_2,
        organization: "Aura Studio & Hair",
        name: "Aura Studio - Roma Norte",
        slug: "aura-studio-roma",
        isMain: true,
        status: "active",
        timezone: "America/Mexico_City",
        image: "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=600&q=80",
        zipCode: "06700",
        street: "Calle Álvaro Obregón",
        number: "185",
        city: "Ciudad de México",
        state: "CDMX",
        email: "roma@aurastudio.com",
        phone: "5566778899",
        whatsapp: "5215566778899",
        schedules: buildHqSchedule(["monday"], "10:00", "20:00", {
            day: "sunday",
            startTime: "10:00",
            endTime: "16:00",
        }),
    },
    {
        id: "hair-hq-02",
        idOrganization: MOCK_ORGANIZATION_ID_2,
        organization: "Aura Studio & Hair",
        name: "Aura Studio - Condesa",
        slug: "aura-studio-condesa",
        status: "active",
        timezone: "America/Mexico_City",
        image: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=600&q=80",
        zipCode: "06140",
        street: "Av. Tamaulipas",
        number: "94",
        city: "Ciudad de México",
        state: "CDMX",
        email: "condesa@aurastudio.com",
        phone: "5566778800",
        whatsapp: "5215566778800",
        schedules: buildHqSchedule(["sunday"], "09:30", "19:30", {
            day: "saturday",
            startTime: "09:00",
            endTime: "18:00",
        }),
    },

    // --- TATUAJES: Tinta Eterna Studio (3 sedes) ---
    {
        id: "tattoo-hq-01",
        idOrganization: MOCK_ORGANIZATION_ID_3,
        organization: "Tinta Eterna Studio",
        name: "Tinta Eterna - Coyoacán",
        slug: "tinta-eterna-coyoacan",
        isMain: true,
        status: "active",
        timezone: "America/Mexico_City",
        image: "https://images.unsplash.com/photo-1598371839696-5c5bb00bdc28?auto=format&fit=crop&w=600&q=80",
        zipCode: "04000",
        street: "Calle Felipe Carrillo Puerto",
        number: "62",
        city: "Ciudad de México",
        state: "CDMX",
        email: "coyoacan@tintaeterna.com",
        phone: "5599001122",
        whatsapp: "5215599001122",
        schedules: buildHqSchedule(["monday", "tuesday"], "11:00", "20:00"),
    },
    {
        id: "tattoo-hq-02",
        idOrganization: MOCK_ORGANIZATION_ID_3,
        organization: "Tinta Eterna Studio",
        name: "Tinta Eterna - Chapultepec GDL",
        slug: "tinta-eterna-gdl",
        status: "active",
        timezone: "America/Mexico_City",
        image: "https://images.unsplash.com/photo-1562962230-16e4623d36e6?auto=format&fit=crop&w=600&q=80",
        zipCode: "44160",
        street: "Av. Chapultepec Sur",
        number: "240",
        city: "Guadalajara",
        state: "Jalisco",
        email: "gdl@tintaeterna.com",
        phone: "3399001133",
        whatsapp: "5213399001133",
        schedules: buildHqSchedule(["sunday"], "12:00", "21:00"),
    },
    {
        id: "tattoo-hq-03",
        idOrganization: MOCK_ORGANIZATION_ID_3,
        organization: "Tinta Eterna Studio",
        name: "Tinta Eterna - Barrio Antiguo MTY",
        slug: "tinta-eterna-mty",
        status: "maintenance",
        timezone: "America/Monterrey",
        image: "https://images.unsplash.com/photo-1611501275019-9b5cda994e8d?auto=format&fit=crop&w=600&q=80",
        zipCode: "64000",
        street: "Calle Morelos",
        number: "870",
        city: "Monterrey",
        state: "Nuevo León",
        email: "mty@tintaeterna.com",
        phone: "8199001144",
        whatsapp: "5218199001144",
        schedules: buildHqSchedule(["monday", "sunday"], "12:00", "20:00"),
    },
];

export const mockHeadquarters: Headquarters[] = hqInput.map((hq) => ({
    ...hq,
    country: "México",
    createdAt: "2026-10-01T09:00:00.000Z",
    updatedAt: "2026-11-15T10:00:00.000Z",
}));

// ==========================================
// 2. PERSONAL (staff) — 10 por empresa (30 total)
// ==========================================
interface StaffSeed {
    id: string;
    idOrganization: string;
    idHeadquarters: string[];
    name: string;
    lastName: string;
    email: string;
    role: RoleSystem;
    jobPosition: string;
    status: StatusStaff;
    phone: string;
    daysOff: Days[];
    start?: string;
    end?: string;
    image?: string;
}

const staffSeeds: StaffSeed[] = [
    // --- DENTISTA (10) ---
    {
        id: "dental-staff-01",
        idOrganization: MOCK_ORGANIZATION_ID,
        idHeadquarters: ["dental-hq-01", "dental-hq-02", "dental-hq-03", "dental-hq-04", "dental-hq-05"],
        name: "Carlos",
        lastName: "Mendoza",
        email: "admin@dentalsonrisas.com",
        role: "administrator",
        jobPosition: "Director Clínico",
        status: "active",
        phone: "5510000001",
        daysOff: ["sunday"],
        image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80",
    },
    {
        id: "dental-staff-02",
        idOrganization: MOCK_ORGANIZATION_ID,
        idHeadquarters: ["dental-hq-01", "dental-hq-02"],
        name: "Sofía",
        lastName: "Ramírez",
        email: "sofia.ramirez@dentalsonrisas.com",
        role: "employee",
        jobPosition: "Odontóloga General",
        status: "active",
        phone: "5510000002",
        daysOff: ["sunday", "monday"],
        image: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&q=80",
    },
    {
        id: "dental-staff-03",
        idOrganization: MOCK_ORGANIZATION_ID,
        idHeadquarters: ["dental-hq-01", "dental-hq-03"],
        name: "Alejandro",
        lastName: "Torres",
        email: "alejandro.torres@dentalsonrisas.com",
        role: "employee",
        jobPosition: "Ortodoncista",
        status: "active",
        phone: "5510000003",
        daysOff: ["sunday", "wednesday"],
        start: "10:00",
        end: "19:00",
    },
    {
        id: "dental-staff-04",
        idOrganization: MOCK_ORGANIZATION_ID,
        idHeadquarters: ["dental-hq-01"],
        name: "Camila",
        lastName: "Vargas",
        email: "camila.vargas@dentalsonrisas.com",
        role: "receptionist",
        jobPosition: "Recepción y Agenda",
        status: "active",
        phone: "5510000004",
        daysOff: ["sunday"],
        image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&q=80",
    },
    {
        id: "dental-staff-05",
        idOrganization: MOCK_ORGANIZATION_ID,
        idHeadquarters: ["dental-hq-02", "dental-hq-03"],
        name: "Paola",
        lastName: "Salazar",
        email: "paola.salazar@dentalsonrisas.com",
        role: "employee",
        jobPosition: "Periodoncista e Implantes",
        status: "active",
        phone: "5510000005",
        daysOff: ["friday", "sunday"],
        start: "09:00",
        end: "18:00",
        image: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80",
    },
    {
        id: "dental-staff-06",
        idOrganization: MOCK_ORGANIZATION_ID,
        idHeadquarters: ["dental-hq-02"],
        name: "Ricardo",
        lastName: "Castro",
        email: "ricardo.castro@dentalsonrisas.com",
        role: "employee",
        jobPosition: "Endodoncista",
        status: "vacation",
        phone: "5510000006",
        daysOff: ["saturday", "sunday"],
    },
    {
        id: "dental-staff-07",
        idOrganization: MOCK_ORGANIZATION_ID,
        idHeadquarters: ["dental-hq-03", "dental-hq-04"],
        name: "Lucía",
        lastName: "Delgado",
        email: "lucia.delgado@dentalsonrisas.com",
        role: "employee",
        jobPosition: "Odontopediatra",
        status: "active",
        phone: "3310000007",
        daysOff: ["thursday", "sunday"],
    },
    {
        id: "dental-staff-08",
        idOrganization: MOCK_ORGANIZATION_ID,
        idHeadquarters: ["dental-hq-04"],
        name: "Javier",
        lastName: "Morales",
        email: "javier.morales@dentalsonrisas.com",
        role: "employee",
        jobPosition: "Cirujano Maxilofacial",
        status: "sick",
        phone: "8110000008",
        daysOff: ["monday", "sunday"],
    },
    {
        id: "dental-staff-09",
        idOrganization: MOCK_ORGANIZATION_ID,
        idHeadquarters: ["dental-hq-01", "dental-hq-05"],
        name: "Andrea",
        lastName: "Guzmán",
        email: "andrea.guzman@dentalsonrisas.com",
        role: "employee",
        jobPosition: "Higienista Dental",
        status: "dayOff",
        phone: "4421000009",
        daysOff: ["tuesday", "sunday"],
        image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80",
    },
    {
        id: "dental-staff-10",
        idOrganization: MOCK_ORGANIZATION_ID,
        idHeadquarters: ["dental-hq-03", "dental-hq-05"],
        name: "Mateo",
        lastName: "Navarro",
        email: "mateo.navarro@dentalsonrisas.com",
        role: "receptionist",
        jobPosition: "Admisión y Seguimiento",
        status: "inactive",
        phone: "4421000010",
        daysOff: ["saturday", "sunday"],
        start: "14:00",
        end: "19:00",
    },

    // --- PELUQUERÍA / ESTÉTICA: Aura Studio & Hair (10) ---
    {
        id: "hair-staff-01",
        idOrganization: MOCK_ORGANIZATION_ID_2,
        idHeadquarters: ["hair-hq-01", "hair-hq-02"],
        name: "Valeria",
        lastName: "Montes",
        email: "admin@aurastudio.com",
        role: "administrator",
        jobPosition: "Directora Creativa",
        status: "active",
        phone: "5520000001",
        daysOff: ["monday"],
        start: "10:00",
        end: "19:00",
        image: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&q=80",
    },
    {
        id: "hair-staff-02",
        idOrganization: MOCK_ORGANIZATION_ID_2,
        idHeadquarters: ["hair-hq-01"],
        name: "Sebastián",
        lastName: "Cruz",
        email: "sebastian.cruz@aurastudio.com",
        role: "employee",
        jobPosition: "Master Barber",
        status: "active",
        phone: "5520000002",
        daysOff: ["monday", "tuesday"],
        start: "10:00",
        end: "20:00",
        image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80",
    },
    {
        id: "hair-staff-03",
        idOrganization: MOCK_ORGANIZATION_ID_2,
        idHeadquarters: ["hair-hq-01", "hair-hq-02"],
        name: "Renata",
        lastName: "Solís",
        email: "renata.solis@aurastudio.com",
        role: "employee",
        jobPosition: "Especialista en Colorimetría",
        status: "active",
        phone: "5520000003",
        daysOff: ["monday"],
        start: "10:00",
        end: "19:00",
    },
    {
        id: "hair-staff-04",
        idOrganization: MOCK_ORGANIZATION_ID_2,
        idHeadquarters: ["hair-hq-01"],
        name: "Natalia",
        lastName: "Pineda",
        email: "natalia.pineda@aurastudio.com",
        role: "receptionist",
        jobPosition: "Recepción Roma",
        status: "active",
        phone: "5520000004",
        daysOff: ["monday"],
        start: "10:00",
        end: "19:00",
    },
    {
        id: "hair-staff-05",
        idOrganization: MOCK_ORGANIZATION_ID_2,
        idHeadquarters: ["hair-hq-02"],
        name: "Diego",
        lastName: "Roldán",
        email: "diego.roldan@aurastudio.com",
        role: "employee",
        jobPosition: "Estilista Senior",
        status: "active",
        phone: "5520000005",
        daysOff: ["sunday", "wednesday"],
        start: "09:30",
        end: "19:30",
    },
    {
        id: "hair-staff-06",
        idOrganization: MOCK_ORGANIZATION_ID_2,
        idHeadquarters: ["hair-hq-02"],
        name: "Fernanda",
        lastName: "Núñez",
        email: "fernanda.nunez@aurastudio.com",
        role: "employee",
        jobPosition: "Especialista en Tratamientos Capilares",
        status: "active",
        phone: "5520000006",
        daysOff: ["sunday"],
        image: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80",
    },
    {
        id: "hair-staff-07",
        idOrganization: MOCK_ORGANIZATION_ID_2,
        idHeadquarters: ["hair-hq-01", "hair-hq-02"],
        name: "Gael",
        lastName: "Ibarra",
        email: "gael.ibarra@aurastudio.com",
        role: "employee",
        jobPosition: "Barbero & Facialista",
        status: "vacation",
        phone: "5520000007",
        daysOff: ["monday", "thursday"],
    },
    {
        id: "hair-staff-08",
        idOrganization: MOCK_ORGANIZATION_ID_2,
        idHeadquarters: ["hair-hq-02"],
        name: "Ximena",
        lastName: "Lozano",
        email: "ximena.lozano@aurastudio.com",
        role: "employee",
        jobPosition: "Manicurista & Lashista",
        status: "training",
        phone: "5520000008",
        daysOff: ["sunday", "monday"],
    },
    {
        id: "hair-staff-09",
        idOrganization: MOCK_ORGANIZATION_ID_2,
        idHeadquarters: ["hair-hq-01"],
        name: "Bruno",
        lastName: "Peña",
        email: "bruno.pena@aurastudio.com",
        role: "employee",
        jobPosition: "Asistente de Lavado y Styling",
        status: "dayOff",
        phone: "5520000009",
        daysOff: ["monday", "friday"],
        start: "12:00",
        end: "20:00",
    },
    {
        id: "hair-staff-10",
        idOrganization: MOCK_ORGANIZATION_ID_2,
        idHeadquarters: ["hair-hq-02"],
        name: "Abril",
        lastName: "Correa",
        email: "abril.correa@aurastudio.com",
        role: "receptionist",
        jobPosition: "Recepción Condesa",
        status: "leave",
        phone: "5520000010",
        daysOff: ["sunday"],
    },

    // --- TATUAJES: Tinta Eterna Studio (10) ---
    {
        id: "tattoo-staff-01",
        idOrganization: MOCK_ORGANIZATION_ID_3,
        idHeadquarters: ["tattoo-hq-01", "tattoo-hq-02", "tattoo-hq-03"],
        name: "Dante",
        lastName: "Vega",
        email: "admin@tintaeterna.com",
        role: "administrator",
        jobPosition: "Fundador & Artista Residente",
        status: "active",
        phone: "5530000001",
        daysOff: ["monday", "tuesday"],
        start: "11:00",
        end: "20:00",
        image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80",
    },
    {
        id: "tattoo-staff-02",
        idOrganization: MOCK_ORGANIZATION_ID_3,
        idHeadquarters: ["tattoo-hq-01"],
        name: "Maya",
        lastName: "Ríos",
        email: "maya.rios@tintaeterna.com",
        role: "employee",
        jobPosition: "Tatuadora Fine Line & Botánico",
        status: "active",
        phone: "5530000002",
        daysOff: ["monday", "tuesday"],
        start: "11:00",
        end: "20:00",
        image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80",
    },
    {
        id: "tattoo-staff-03",
        idOrganization: MOCK_ORGANIZATION_ID_3,
        idHeadquarters: ["tattoo-hq-01", "tattoo-hq-02"],
        name: "Axel",
        lastName: "Cordero",
        email: "axel.cordero@tintaeterna.com",
        role: "employee",
        jobPosition: "Tatuador Blackwork & Neotradicional",
        status: "active",
        phone: "5530000003",
        daysOff: ["monday", "wednesday"],
        start: "12:00",
        end: "20:00",
    },
    {
        id: "tattoo-staff-04",
        idOrganization: MOCK_ORGANIZATION_ID_3,
        idHeadquarters: ["tattoo-hq-01"],
        name: "Karla",
        lastName: "Bautista",
        email: "karla.bautista@tintaeterna.com",
        role: "receptionist",
        jobPosition: "Booking Manager Coyoacán",
        status: "active",
        phone: "5530000004",
        daysOff: ["monday", "tuesday"],
        start: "11:00",
        end: "20:00",
    },
    {
        id: "tattoo-staff-05",
        idOrganization: MOCK_ORGANIZATION_ID_3,
        idHeadquarters: ["tattoo-hq-02"],
        name: "Iker",
        lastName: "Domínguez",
        email: "iker.dominguez@tintaeterna.com",
        role: "employee",
        jobPosition: "Tatuador Realismo Sombras",
        status: "active",
        phone: "3330000005",
        daysOff: ["sunday", "monday"],
        start: "12:00",
        end: "21:00",
    },
    {
        id: "tattoo-staff-06",
        idOrganization: MOCK_ORGANIZATION_ID_3,
        idHeadquarters: ["tattoo-hq-01", "tattoo-hq-02"],
        name: "Zoe",
        lastName: "Santana",
        email: "zoe.santana@tintaeterna.com",
        role: "employee",
        jobPosition: "Body Piercer Profesional",
        status: "active",
        phone: "3330000006",
        daysOff: ["sunday", "thursday"],
        start: "12:00",
        end: "20:00",
        image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&q=80",
    },
    {
        id: "tattoo-staff-07",
        idOrganization: MOCK_ORGANIZATION_ID_3,
        idHeadquarters: ["tattoo-hq-03"],
        name: "León",
        lastName: "Treviño",
        email: "leon.trevino@tintaeterna.com",
        role: "employee",
        jobPosition: "Tatuador Tradicional Americano",
        status: "vacation",
        phone: "8130000007",
        daysOff: ["monday", "sunday"],
        start: "12:00",
        end: "20:00",
    },
    {
        id: "tattoo-staff-08",
        idOrganization: MOCK_ORGANIZATION_ID_3,
        idHeadquarters: ["tattoo-hq-02", "tattoo-hq-03"],
        name: "Nadia",
        lastName: "Cisneros",
        email: "nadia.cisneros@tintaeterna.com",
        role: "employee",
        jobPosition: "Ilustradora & Diseño Custom",
        status: "active",
        phone: "8130000008",
        daysOff: ["sunday", "tuesday"],
        start: "12:00",
        end: "20:00",
    },
    {
        id: "tattoo-staff-09",
        idOrganization: MOCK_ORGANIZATION_ID_3,
        idHeadquarters: ["tattoo-hq-03"],
        name: "Tadeo",
        lastName: "Quiroz",
        email: "tadeo.quiroz@tintaeterna.com",
        role: "employee",
        jobPosition: "Aprendiz de Tatuaje",
        status: "training",
        phone: "8130000009",
        daysOff: ["monday", "sunday"],
        start: "13:00",
        end: "19:00",
    },
    {
        id: "tattoo-staff-10",
        idOrganization: MOCK_ORGANIZATION_ID_3,
        idHeadquarters: ["tattoo-hq-02"],
        name: "Elena",
        lastName: "Pacheco",
        email: "elena.pacheco@tintaeterna.com",
        role: "receptionist",
        jobPosition: "Atención a Clientes GDL",
        status: "inactive",
        phone: "3330000010",
        daysOff: ["sunday"],
        start: "12:00",
        end: "21:00",
    },
];

export const mockStaff: Staff[] = staffSeeds.map((s) => ({
    id: s.id,
    idOrganization: s.idOrganization,
    idHeadquarters: s.idHeadquarters,
    name: s.name,
    lastName: s.lastName,
    email: s.email,
    emailVerified: s.status !== "inactive",
    password: "Password123!",
    role: s.role,
    permissions: permissionsByRole(s.role),
    jobPosition: s.jobPosition,
    image: s.image,
    status: s.status,
    phone: s.phone,
    emergencyContact: "5599887766 (Familiar)",
    street: "Calle Principal 100",
    city: "Ciudad de México",
    state: "CDMX",
    zipCode: "06000",
    country: "México",
    schedules: buildStaffSchedule(
        s.daysOff,
        s.start || "09:00",
        s.end || "18:00",
        "14:00",
        "15:00"
    ),
    createdAt: "2026-10-05T10:00:00.000Z",
    updatedAt: "2026-11-12T10:00:00.000Z",
}));

// ==========================================
// 3. SERVICIOS (services) — 10 por empresa (30 total)
// ==========================================
interface ServiceSeed {
    id: string;
    idOrganization: string;
    idHeadquarters: string[];
    idStaff?: string[];
    name: string;
    description: string;
    category: string;
    price: number;
    discount: number | null;
    durationMinutes: number;
    available?: boolean;
    image?: string;
}

const serviceSeeds: ServiceSeed[] = [
    // --- DENTISTA (10) ---
    {
        id: "dental-srv-01",
        idOrganization: MOCK_ORGANIZATION_ID,
        idHeadquarters: ["dental-hq-01", "dental-hq-02", "dental-hq-03", "dental-hq-04", "dental-hq-05"],
        idStaff: ["dental-staff-01", "dental-staff-02"],
        name: "Consulta General",
        description: "Valoración clínica completa, diagnóstico y plan de tratamiento.",
        category: "Valoración",
        price: 500,
        discount: null,
        durationMinutes: 30,
        image: "https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=600&q=80",
    },
    {
        id: "dental-srv-02",
        idOrganization: MOCK_ORGANIZATION_ID,
        idHeadquarters: ["dental-hq-01", "dental-hq-02", "dental-hq-03"],
        idStaff: ["dental-staff-02", "dental-staff-09"],
        name: "Limpieza Dental Ultrasónica",
        description: "Profilaxis con ultrasonido, remoción de sarro y pulido.",
        category: "Prevención",
        price: 750,
        discount: null,
        durationMinutes: 45,
        image: "https://images.unsplash.com/photo-1609840114035-3c981b782dfe?auto=format&fit=crop&w=600&q=80",
    },
    {
        id: "dental-srv-03",
        idOrganization: MOCK_ORGANIZATION_ID,
        idHeadquarters: ["dental-hq-01", "dental-hq-02", "dental-hq-03", "dental-hq-04"],
        name: "Radiografía Periapical Digital",
        description: "Toma radiográfica digital de alta precisión por pieza.",
        category: "Diagnóstico",
        price: 250,
        discount: null,
        durationMinutes: 15,
        image: "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=600&q=80",
    },
    {
        id: "dental-srv-04",
        idOrganization: MOCK_ORGANIZATION_ID,
        idHeadquarters: ["dental-hq-01", "dental-hq-02"],
        idStaff: ["dental-staff-03"],
        name: "Control de Ortodoncia",
        description: "Ajuste mensual de brackets o entrega de alineadores.",
        category: "Ortodoncia",
        price: 850,
        discount: 10,
        durationMinutes: 40,
        image: "https://images.unsplash.com/photo-1606811971618-4486d14f3f99?auto=format&fit=crop&w=600&q=80",
    },
    {
        id: "dental-srv-05",
        idOrganization: MOCK_ORGANIZATION_ID,
        idHeadquarters: ["dental-hq-01", "dental-hq-02", "dental-hq-03"],
        idStaff: ["dental-staff-02"],
        name: "Resina Estética",
        description: "Restauración dental con resina fotocurable de tono natural.",
        category: "Restauración",
        price: 900,
        discount: null,
        durationMinutes: 45,
        image: "https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=600&q=80",
    },
    {
        id: "dental-srv-06",
        idOrganization: MOCK_ORGANIZATION_ID,
        idHeadquarters: ["dental-hq-01", "dental-hq-02"],
        idStaff: ["dental-staff-09"],
        name: "Blanqueamiento LED",
        description: "Aclaramiento dental en consultorio con lámpara LED.",
        category: "Estética",
        price: 2800,
        discount: 20,
        durationMinutes: 60,
        image: "https://images.unsplash.com/photo-1598256989800-fe5f95da9787?auto=format&fit=crop&w=600&q=80",
    },
    {
        id: "dental-srv-07",
        idOrganization: MOCK_ORGANIZATION_ID,
        idHeadquarters: ["dental-hq-02", "dental-hq-03", "dental-hq-04"],
        idStaff: ["dental-staff-06"],
        name: "Endodoncia Unirradicular",
        description: "Tratamiento de conductos con localizador apical.",
        category: "Endodoncia",
        price: 3200,
        discount: 5,
        durationMinutes: 75,
    },
    {
        id: "dental-srv-08",
        idOrganization: MOCK_ORGANIZATION_ID,
        idHeadquarters: ["dental-hq-01", "dental-hq-04"],
        idStaff: ["dental-staff-08"],
        name: "Extracción de Tercer Molar",
        description: "Cirugía de muela del juicio con protocolo postoperatorio.",
        category: "Cirugía",
        price: 2400,
        discount: null,
        durationMinutes: 60,
    },
    {
        id: "dental-srv-09",
        idOrganization: MOCK_ORGANIZATION_ID,
        idHeadquarters: ["dental-hq-03", "dental-hq-04"],
        idStaff: ["dental-staff-07"],
        name: "Consulta de Odontopediatría",
        description: "Revisión infantil preventiva y aplicación de flúor.",
        category: "Pediatría",
        price: 600,
        discount: 10,
        durationMinutes: 35,
    },
    {
        id: "dental-srv-10",
        idOrganization: MOCK_ORGANIZATION_ID,
        idHeadquarters: ["dental-hq-02", "dental-hq-05"],
        idStaff: ["dental-staff-05"],
        name: "Corona de Zirconia CAD/CAM",
        description: "Prótesis fija libre de metal diseñada digitalmente.",
        category: "Prótesis",
        price: 6800,
        discount: null,
        durationMinutes: 60,
        available: false,
    },

    // --- PELUQUERÍA / ESTÉTICA: Aura Studio & Hair (10) ---
    {
        id: "hair-srv-01",
        idOrganization: MOCK_ORGANIZATION_ID_2,
        idHeadquarters: ["hair-hq-01", "hair-hq-02"],
        idStaff: ["hair-staff-01", "hair-staff-05"],
        name: "Corte de Cabello Estilizado",
        description: "Lavado, diagnóstico capilar, corte personalizado y secado.",
        category: "Corte",
        price: 450,
        discount: null,
        durationMinutes: 45,
        image: "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=600&q=80",
    },
    {
        id: "hair-srv-02",
        idOrganization: MOCK_ORGANIZATION_ID_2,
        idHeadquarters: ["hair-hq-01", "hair-hq-02"],
        idStaff: ["hair-staff-02", "hair-staff-07"],
        name: "Diseño y Perfilado de Barba",
        description: "Toalla caliente, perfilado con navaja y bálsamo hidratante.",
        category: "Barbería",
        price: 280,
        discount: null,
        durationMinutes: 30,
        image: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=600&q=80",
    },
    {
        id: "hair-srv-03",
        idOrganization: MOCK_ORGANIZATION_ID_2,
        idHeadquarters: ["hair-hq-01", "hair-hq-02"],
        idStaff: ["hair-staff-03"],
        name: "Balayage & Matiz",
        description: "Técnica de iluminación personalizada con protección de fibra.",
        category: "Colorimetría",
        price: 2600,
        discount: 15,
        durationMinutes: 150,
        image: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=600&q=80",
    },
    {
        id: "hair-srv-04",
        idOrganization: MOCK_ORGANIZATION_ID_2,
        idHeadquarters: ["hair-hq-01", "hair-hq-02"],
        idStaff: ["hair-staff-03"],
        name: "Retoque de Raíz",
        description: "Aplicación de tinte profesional en crecimiento y sellado.",
        category: "Colorimetría",
        price: 950,
        discount: null,
        durationMinutes: 60,
    },
    {
        id: "hair-srv-05",
        idOrganization: MOCK_ORGANIZATION_ID_2,
        idHeadquarters: ["hair-hq-01", "hair-hq-02"],
        idStaff: ["hair-staff-06"],
        name: "Hidratación Profunda Capilar",
        description: "Mascarilla intensiva con vapor de ozono y ampolleta.",
        category: "Tratamientos",
        price: 650,
        discount: 10,
        durationMinutes: 40,
    },
    {
        id: "hair-srv-06",
        idOrganization: MOCK_ORGANIZATION_ID_2,
        idHeadquarters: ["hair-hq-01"],
        idStaff: ["hair-staff-02", "hair-staff-07"],
        name: "Limpieza Facial Express",
        description: "Exfoliación suave, mascarilla purificante e hidratación.",
        category: "Estética",
        price: 420,
        discount: null,
        durationMinutes: 30,
    },
    {
        id: "hair-srv-07",
        idOrganization: MOCK_ORGANIZATION_ID_2,
        idHeadquarters: ["hair-hq-01", "hair-hq-02"],
        idStaff: ["hair-staff-01", "hair-staff-05"],
        name: "Peinado Social / Ondas",
        description: "Estilizado profesional con termoprotector para eventos.",
        category: "Styling",
        price: 550,
        discount: null,
        durationMinutes: 45,
    },
    {
        id: "hair-srv-08",
        idOrganization: MOCK_ORGANIZATION_ID_2,
        idHeadquarters: ["hair-hq-02"],
        idStaff: ["hair-staff-06"],
        name: "Alaciado de Keratina Orgánica",
        description: "Reducción de frizz y alaciado progresivo libre de formol.",
        category: "Tratamientos",
        price: 2200,
        discount: 10,
        durationMinutes: 120,
    },
    {
        id: "hair-srv-09",
        idOrganization: MOCK_ORGANIZATION_ID_2,
        idHeadquarters: ["hair-hq-02"],
        idStaff: ["hair-staff-08"],
        name: "Manicure Gelish",
        description: "Limpieza de cutícula, limado y esmaltado semipermanente.",
        category: "Uñas",
        price: 380,
        discount: null,
        durationMinutes: 45,
    },
    {
        id: "hair-srv-10",
        idOrganization: MOCK_ORGANIZATION_ID_2,
        idHeadquarters: ["hair-hq-01"],
        idStaff: ["hair-staff-08"],
        name: "Lifting de Pestañas",
        description: "Rizado natural con tinte nutritivo de larga duración.",
        category: "Estética",
        price: 680,
        discount: null,
        durationMinutes: 50,
        available: false,
    },

    // --- TATUAJES: Tinta Eterna Studio (10) ---
    {
        id: "tattoo-srv-01",
        idOrganization: MOCK_ORGANIZATION_ID_3,
        idHeadquarters: ["tattoo-hq-01", "tattoo-hq-02", "tattoo-hq-03"],
        idStaff: ["tattoo-staff-02", "tattoo-staff-01"],
        name: "Tatuaje Minimalista / Fine Line",
        description: "Pieza delicada hasta 6 cm con aguja fina y tinta negra.",
        category: "Fine Line",
        price: 1200,
        discount: null,
        durationMinutes: 60,
        image: "https://images.unsplash.com/photo-1598371839696-5c5bb00bdc28?auto=format&fit=crop&w=600&q=80",
    },
    {
        id: "tattoo-srv-02",
        idOrganization: MOCK_ORGANIZATION_ID_3,
        idHeadquarters: ["tattoo-hq-01", "tattoo-hq-02"],
        idStaff: ["tattoo-staff-03"],
        name: "Sesión Blackwork Mediano",
        description: "Pieza de 10 a 15 cm en tinta sólida y puntillismo.",
        category: "Blackwork",
        price: 2800,
        discount: 10,
        durationMinutes: 120,
        image: "https://images.unsplash.com/photo-1562962230-16e4623d36e6?auto=format&fit=crop&w=600&q=80",
    },
    {
        id: "tattoo-srv-03",
        idOrganization: MOCK_ORGANIZATION_ID_3,
        idHeadquarters: ["tattoo-hq-02", "tattoo-hq-03"],
        idStaff: ["tattoo-staff-05"],
        name: "Sesión Realismo Sombras (Medio Día)",
        description: "Sesión de 3 horas enfocada en volumen y detalle realista.",
        category: "Realismo",
        price: 4500,
        discount: null,
        durationMinutes: 180,
    },
    {
        id: "tattoo-srv-04",
        idOrganization: MOCK_ORGANIZATION_ID_3,
        idHeadquarters: ["tattoo-hq-01", "tattoo-hq-02", "tattoo-hq-03"],
        idStaff: ["tattoo-staff-08", "tattoo-staff-01"],
        name: "Cotización y Diseño Personalizado",
        description: "Sesión creativa para definir composición, tamaño y boceto.",
        category: "Diseño",
        price: 500,
        discount: null,
        durationMinutes: 30,
    },
    {
        id: "tattoo-srv-05",
        idOrganization: MOCK_ORGANIZATION_ID_3,
        idHeadquarters: ["tattoo-hq-01", "tattoo-hq-02"],
        idStaff: ["tattoo-staff-06"],
        name: "Piercing Básico Titanio",
        description: "Perforación estéril con joyería de titanio grado implante.",
        category: "Piercing",
        price: 650,
        discount: null,
        durationMinutes: 25,
    },
    {
        id: "tattoo-srv-06",
        idOrganization: MOCK_ORGANIZATION_ID_3,
        idHeadquarters: ["tattoo-hq-01", "tattoo-hq-02"],
        idStaff: ["tattoo-staff-06"],
        name: "Cambio de Joyería & Revisión",
        description: "Limpieza profesional y reemplazo de pieza cicatrizada.",
        category: "Piercing",
        price: 250,
        discount: null,
        durationMinutes: 15,
    },
    {
        id: "tattoo-srv-07",
        idOrganization: MOCK_ORGANIZATION_ID_3,
        idHeadquarters: ["tattoo-hq-01", "tattoo-hq-02", "tattoo-hq-03"],
        idStaff: ["tattoo-staff-01", "tattoo-staff-02", "tattoo-staff-03"],
        name: "Retoque de Tatuaje",
        description: "Repaso de líneas o sombras en piezas previamente cicatrizadas.",
        category: "Mantenimiento",
        price: 600,
        discount: 15,
        durationMinutes: 45,
    },
    {
        id: "tattoo-srv-08",
        idOrganization: MOCK_ORGANIZATION_ID_3,
        idHeadquarters: ["tattoo-hq-01", "tattoo-hq-03"],
        idStaff: ["tattoo-staff-03", "tattoo-staff-07"],
        name: "Cover-Up (Cobertura)",
        description: "Rediseño estratégico para cubrir un tatuaje anterior.",
        category: "Cover-Up",
        price: 3800,
        discount: null,
        durationMinutes: 150,
    },
    {
        id: "tattoo-srv-09",
        idOrganization: MOCK_ORGANIZATION_ID_3,
        idHeadquarters: ["tattoo-hq-01", "tattoo-hq-02", "tattoo-hq-03"],
        name: "Kit de Cuidado Post-Tatuaje",
        description: "Jabón neutro, bálsamo cicatrizante y parche dermoprotector.",
        category: "Cuidado",
        price: 320,
        discount: null,
        durationMinutes: 10,
    },
    {
        id: "tattoo-srv-10",
        idOrganization: MOCK_ORGANIZATION_ID_3,
        idHeadquarters: ["tattoo-hq-03"],
        idStaff: ["tattoo-staff-07"],
        name: "Flash Tradicional a Color",
        description: "Pieza de catálogo tradicional con paleta clásica.",
        category: "Tradicional",
        price: 1800,
        discount: 10,
        durationMinutes: 90,
        available: false,
    },
];

export const mockServices: Service[] = serviceSeeds.map((s) => ({
    ...s,
    currency: "MXN",
    available: s.available ?? true,
    createdAt: "2026-10-02T10:00:00.000Z",
    updatedAt: "2026-11-10T10:00:00.000Z",
}));

// ==========================================
// 4. CLIENTES (clients) — 10 por empresa (30 total)
// ==========================================
interface ClientSeed {
    id: string;
    idOrganization: string;
    idHeadquarter: string;
    name: string;
    lastName: string;
    email?: string;
    phone: string;
    whatsapp?: string;
    tags: string[];
    status: StatusClient;
    noShowCount?: number;
    lastVisitAt?: string;
    notes?: string;
}

const clientSeeds: ClientSeed[] = [
    // --- DENTISTA (10) ---
    { id: "dental-cli-01", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-01", name: "Ana", lastName: "Gómez", email: "ana.gomez@correo.com", phone: "5512345601", whatsapp: "5512345601", tags: ["VIP", "Frecuente"], status: "active", lastVisitAt: "2026-12-01T10:30:00.000Z", notes: "Prefiere horarios matutinos." },
    { id: "dental-cli-02", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-01", name: "Diego", lastName: "Paredes", email: "diego.paredes@correo.com", phone: "5512345602", whatsapp: "5512345602", tags: ["Primera vez"], status: "active", noShowCount: 1, lastVisitAt: "2026-11-28T16:00:00.000Z" },
    { id: "dental-cli-03", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-02", name: "Valeria", lastName: "Soto", email: "valeria.soto@correo.com", phone: "5512345603", whatsapp: "5512345603", tags: ["Frecuente"], status: "active", lastVisitAt: "2026-12-03T11:20:00.000Z" },
    { id: "dental-cli-04", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-02", name: "Roberto", lastName: "Castañeda", email: "roberto.cast@correo.com", phone: "5512345604", tags: ["VIP"], status: "active", lastVisitAt: "2026-11-25T12:00:00.000Z" },
    { id: "dental-cli-05", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-01", name: "Mariana", lastName: "Escobar", email: "mariana.esc@correo.com", phone: "5512345605", tags: ["Anticipo requerido"], status: "blocked", noShowCount: 3, lastVisitAt: "2026-09-12T15:00:00.000Z", notes: "Solicitar anticipo antes de confirmar." },
    { id: "dental-cli-06", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-03", name: "Héctor", lastName: "Villanueva", phone: "3312345606", whatsapp: "3312345606", tags: ["Seguimiento"], status: "inactive", lastVisitAt: "2026-08-20T10:00:00.000Z" },
    { id: "dental-cli-07", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-03", name: "Claudia", lastName: "Herrera", email: "claudia.h@correo.com", phone: "3312345607", whatsapp: "3312345607", tags: ["Frecuente"], status: "active", lastVisitAt: "2026-12-02T14:00:00.000Z" },
    { id: "dental-cli-08", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-04", name: "Eduardo", lastName: "Medina", email: "eduardo.m@correo.com", phone: "8112345608", tags: ["Referido"], status: "active" },
    { id: "dental-cli-09", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-04", name: "Mónica", lastName: "Aguilar", phone: "8112345609", whatsapp: "8112345609", tags: ["Preferente"], status: "active", lastVisitAt: "2026-11-19T17:30:00.000Z" },
    { id: "dental-cli-10", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-05", name: "Jorge", lastName: "Lira", email: "jorge.lira@correo.com", phone: "4421235610", tags: ["Nuevo"], status: "inactive" },

    // --- PELUQUERÍA / ESTÉTICA (10) ---
    { id: "hair-cli-01", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-01", name: "Camila", lastName: "Fierro", email: "camila.fierro@correo.com", phone: "5522345601", whatsapp: "5522345601", tags: ["VIP", "Frecuente"], status: "active", lastVisitAt: "2026-12-04T13:00:00.000Z", notes: "Le gusta el café americano al llegar." },
    { id: "hair-cli-02", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-01", name: "Luis", lastName: "Benítez", email: "luis.benitez@correo.com", phone: "5522345602", whatsapp: "5522345602", tags: ["Barbería", "Frecuente"], status: "active", lastVisitAt: "2026-12-01T18:00:00.000Z" },
    { id: "hair-cli-03", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-01", name: "Regina", lastName: "Ochoa", email: "regina.ochoa@correo.com", phone: "5522345603", whatsapp: "5522345603", tags: ["Color"], status: "active", lastVisitAt: "2026-11-22T15:00:00.000Z" },
    { id: "hair-cli-04", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-02", name: "Arturo", lastName: "Vázquez", phone: "5522345604", whatsapp: "5522345604", tags: ["Mensual"], status: "active", lastVisitAt: "2026-11-30T11:30:00.000Z" },
    { id: "hair-cli-05", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-02", name: "Paulina", lastName: "Ramos", email: "paulina.ramos@correo.com", phone: "5522345605", tags: ["VIP"], status: "active", lastVisitAt: "2026-12-05T16:00:00.000Z" },
    { id: "hair-cli-06", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-01", name: "Santiago", lastName: "Mora", email: "santiago.mora@correo.com", phone: "5522345606", tags: ["Nuevo"], status: "active", noShowCount: 1 },
    { id: "hair-cli-07", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-02", name: "Daniela", lastName: "Acosta", phone: "5522345607", whatsapp: "5522345607", tags: ["Eventos"], status: "active", lastVisitAt: "2026-11-14T12:00:00.000Z" },
    { id: "hair-cli-08", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-01", name: "Fabián", lastName: "Serrano", email: "fabian.s@correo.com", phone: "5522345608", tags: ["Sin anticipo"], status: "blocked", noShowCount: 2 },
    { id: "hair-cli-09", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-02", name: "Lorena", lastName: "Campos", email: "lorena.c@correo.com", phone: "5522345609", whatsapp: "5522345609", tags: ["Frecuente"], status: "inactive", lastVisitAt: "2026-09-02T14:00:00.000Z" },
    { id: "hair-cli-10", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-02", name: "Iván", lastName: "Márquez", phone: "5522345610", tags: ["Referido"], status: "active" },

    // --- TATUAJES (10) ---
    { id: "tattoo-cli-01", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-01", name: "Emiliano", lastName: "Salinas", email: "emiliano.s@correo.com", phone: "5532345601", whatsapp: "5532345601", tags: ["Coleccionista", "VIP"], status: "active", lastVisitAt: "2026-12-02T17:00:00.000Z", notes: "Proyecto de manga completa en progreso." },
    { id: "tattoo-cli-02", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-01", name: "Frida", lastName: "Alvarado", email: "frida.a@correo.com", phone: "5532345602", whatsapp: "5532345602", tags: ["Primera vez"], status: "active", lastVisitAt: "2026-11-29T13:30:00.000Z" },
    { id: "tattoo-cli-03", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-01", name: "Rodrigo", lastName: "Esquivel", phone: "5532345603", whatsapp: "5532345603", tags: ["Frecuente"], status: "active", lastVisitAt: "2026-12-06T16:00:00.000Z" },
    { id: "tattoo-cli-04", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-02", name: "Valentina", lastName: "Lara", email: "valentina.l@correo.com", phone: "3332345604", whatsapp: "3332345604", tags: ["Piercing"], status: "active", lastVisitAt: "2026-12-01T14:00:00.000Z" },
    { id: "tattoo-cli-05", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-02", name: "Nicolás", lastName: "Fuentes", email: "nicolas.f@correo.com", phone: "3332345605", tags: ["Realismo"], status: "active", lastVisitAt: "2026-11-20T18:00:00.000Z" },
    { id: "tattoo-cli-06", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-02", name: "Sofía", lastName: "Mejía", phone: "3332345606", whatsapp: "3332345606", tags: ["Fine Line"], status: "active", noShowCount: 1 },
    { id: "tattoo-cli-07", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-03", name: "Mauricio", lastName: "Garza", email: "mauricio.g@correo.com", phone: "8132345607", whatsapp: "8132345607", tags: ["VIP"], status: "active", lastVisitAt: "2026-11-15T15:00:00.000Z" },
    { id: "tattoo-cli-08", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-01", name: "Kenia", lastName: "Villarreal", email: "kenia.v@correo.com", phone: "5532345608", tags: ["Anticipo"], status: "blocked", noShowCount: 2 },
    { id: "tattoo-cli-09", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-03", name: "Óscar", lastName: "Del Valle", phone: "8132345609", tags: ["Cover-Up"], status: "inactive", lastVisitAt: "2026-08-11T16:00:00.000Z" },
    { id: "tattoo-cli-10", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-02", name: "Alejandra", lastName: "Nava", email: "ale.nava@correo.com", phone: "3332345610", whatsapp: "3332345610", tags: ["Nuevo"], status: "active" },
];

export const mockClients: Client[] = clientSeeds.map((c) => ({
    ...c,
    noShowCount: c.noShowCount ?? 0,
    createdAt: "2026-10-10T12:00:00.000Z",
    updatedAt: "2026-11-28T12:00:00.000Z",
}));

// ==========================================
// 5. CITAS (schedules) — 10 por empresa (30 total)
// ==========================================
const findSrv = (id: string) => mockServices.find((s) => s.id === id)!;

interface ScheduleSeed {
    id: string;
    idOrganization: string;
    idHeadquarter: string;
    idClient: string;
    idStaff: string;
    items: Array<{ idService: string; qty?: number }>;
    status: StatusSchedule;
    source: ScheduleSource;
    paymentStatus: PaymentStatusSchedule;
    dayOffset: number;
    hour: number;
    minute: number;
    omitEndAt?: boolean;
    notes?: string;
    cancellationReason?: string;
}

const scheduleSeeds: ScheduleSeed[] = [
    // --- DENTISTA (10) ---
    { id: "dental-sch-01", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-01", idClient: "dental-cli-01", idStaff: "dental-staff-02", items: [{ idService: "dental-srv-01" }, { idService: "dental-srv-03", qty: 2 }], status: "confirmed", source: "whatsapp", paymentStatus: "pending", dayOffset: 0, hour: 10, minute: 0, notes: "Incluye 2 tomas digitales adicionales." },
    { id: "dental-sch-02", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-01", idClient: "dental-cli-02", idStaff: "dental-staff-03", items: [{ idService: "dental-srv-04" }], status: "pending", source: "admin", paymentStatus: "pending", dayOffset: 0, hour: 13, minute: 0, omitEndAt: true, notes: "Hora de término abierta según ajuste." },
    { id: "dental-sch-03", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-01", idClient: "dental-cli-04", idStaff: "dental-staff-01", items: [{ idService: "dental-srv-02" }, { idService: "dental-srv-05" }], status: "in_progress", source: "walk_in", paymentStatus: "partial", dayOffset: 0, hour: 16, minute: 0 },
    { id: "dental-sch-04", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-01", idClient: "dental-cli-01", idStaff: "dental-staff-02", items: [{ idService: "dental-srv-06" }], status: "confirmed", source: "web", paymentStatus: "paid", dayOffset: 1, hour: 11, minute: 0 },
    { id: "dental-sch-05", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-01", idClient: "dental-cli-05", idStaff: "dental-staff-02", items: [{ idService: "dental-srv-01" }], status: "cancelled", source: "phone", paymentStatus: "refunded", dayOffset: 2, hour: 9, minute: 30, cancellationReason: "Cliente reprogramará próxima semana" },
    { id: "dental-sch-06", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-02", idClient: "dental-cli-03", idStaff: "dental-staff-05", items: [{ idService: "dental-srv-02" }], status: "completed", source: "whatsapp", paymentStatus: "paid", dayOffset: -1, hour: 11, minute: 0 },
    { id: "dental-sch-07", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-02", idClient: "dental-cli-04", idStaff: "dental-staff-02", items: [{ idService: "dental-srv-05", qty: 2 }], status: "confirmed", source: "admin", paymentStatus: "partial", dayOffset: 1, hour: 15, minute: 0 },
    { id: "dental-sch-08", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-03", idClient: "dental-cli-07", idStaff: "dental-staff-07", items: [{ idService: "dental-srv-09" }], status: "completed", source: "phone", paymentStatus: "paid", dayOffset: -2, hour: 10, minute: 30 },
    { id: "dental-sch-09", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-03", idClient: "dental-cli-06", idStaff: "dental-staff-03", items: [{ idService: "dental-srv-01" }], status: "no_show", source: "web", paymentStatus: "pending", dayOffset: -1, hour: 17, minute: 0 },
    { id: "dental-sch-10", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-04", idClient: "dental-cli-09", idStaff: "dental-staff-07", items: [{ idService: "dental-srv-01" }, { idService: "dental-srv-03" }], status: "rescheduled", source: "whatsapp", paymentStatus: "pending", dayOffset: 3, hour: 12, minute: 0 },

    // --- PELUQUERÍA / ESTÉTICA (10) ---
    { id: "hair-sch-01", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-01", idClient: "hair-cli-02", idStaff: "hair-staff-02", items: [{ idService: "hair-srv-01" }, { idService: "hair-srv-02" }, { idService: "hair-srv-06" }], status: "confirmed", source: "whatsapp", paymentStatus: "pending", dayOffset: 0, hour: 11, minute: 0, notes: "Combo Corte + Barba + Facial." },
    { id: "hair-sch-02", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-01", idClient: "hair-cli-01", idStaff: "hair-staff-03", items: [{ idService: "hair-srv-03" }, { idService: "hair-srv-05" }], status: "in_progress", source: "web", paymentStatus: "partial", dayOffset: 0, hour: 13, minute: 0, omitEndAt: true, notes: "Tiempo abierto según tono." },
    { id: "hair-sch-03", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-01", idClient: "hair-cli-03", idStaff: "hair-staff-01", items: [{ idService: "hair-srv-07" }], status: "pending", source: "admin", paymentStatus: "pending", dayOffset: 0, hour: 17, minute: 0 },
    { id: "hair-sch-04", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-01", idClient: "hair-cli-06", idStaff: "hair-staff-02", items: [{ idService: "hair-srv-01", qty: 2 }], status: "confirmed", source: "phone", paymentStatus: "pending", dayOffset: 1, hour: 12, minute: 0, notes: "Asiste con acompañante (2 cortes)." },
    { id: "hair-sch-05", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-01", idClient: "hair-cli-08", idStaff: "hair-staff-02", items: [{ idService: "hair-srv-02" }], status: "no_show", source: "whatsapp", paymentStatus: "pending", dayOffset: -1, hour: 16, minute: 0 },
    { id: "hair-sch-06", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-01", idClient: "hair-cli-01", idStaff: "hair-staff-03", items: [{ idService: "hair-srv-04" }], status: "completed", source: "web", paymentStatus: "paid", dayOffset: -2, hour: 11, minute: 30 },
    { id: "hair-sch-07", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-02", idClient: "hair-cli-04", idStaff: "hair-staff-05", items: [{ idService: "hair-srv-01" }, { idService: "hair-srv-02" }], status: "confirmed", source: "whatsapp", paymentStatus: "paid", dayOffset: 0, hour: 10, minute: 30 },
    { id: "hair-sch-08", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-02", idClient: "hair-cli-05", idStaff: "hair-staff-06", items: [{ idService: "hair-srv-08" }], status: "pending", source: "admin", paymentStatus: "partial", dayOffset: 1, hour: 14, minute: 0 },
    { id: "hair-sch-09", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-02", idClient: "hair-cli-07", idStaff: "hair-staff-05", items: [{ idService: "hair-srv-07" }, { idService: "hair-srv-09" }], status: "completed", source: "walk_in", paymentStatus: "paid", dayOffset: -1, hour: 12, minute: 0 },
    { id: "hair-sch-10", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-02", idClient: "hair-cli-09", idStaff: "hair-staff-06", items: [{ idService: "hair-srv-05" }], status: "cancelled", source: "phone", paymentStatus: "refunded", dayOffset: 2, hour: 15, minute: 0, cancellationReason: "Cambio de agenda del cliente" },

    // --- TATUAJES (10) ---
    { id: "tattoo-sch-01", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-01", idClient: "tattoo-cli-01", idStaff: "tattoo-staff-03", items: [{ idService: "tattoo-srv-02" }, { idService: "tattoo-srv-09" }], status: "confirmed", source: "whatsapp", paymentStatus: "partial", dayOffset: 0, hour: 12, minute: 0, notes: "Anticipo cubierto + kit post-cuidado." },
    { id: "tattoo-sch-02", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-01", idClient: "tattoo-cli-02", idStaff: "tattoo-staff-02", items: [{ idService: "tattoo-srv-01" }], status: "in_progress", source: "web", paymentStatus: "paid", dayOffset: 0, hour: 15, minute: 0, omitEndAt: true, notes: "Sesión abierta hasta concluir detalles." },
    { id: "tattoo-sch-03", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-01", idClient: "tattoo-cli-03", idStaff: "tattoo-staff-06", items: [{ idService: "tattoo-srv-05", qty: 2 }], status: "pending", source: "walk_in", paymentStatus: "pending", dayOffset: 0, hour: 18, minute: 0, notes: "2 perforaciones en oreja." },
    { id: "tattoo-sch-04", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-01", idClient: "tattoo-cli-01", idStaff: "tattoo-staff-01", items: [{ idService: "tattoo-srv-04" }], status: "completed", source: "admin", paymentStatus: "paid", dayOffset: -1, hour: 13, minute: 0 },
    { id: "tattoo-sch-05", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-01", idClient: "tattoo-cli-08", idStaff: "tattoo-staff-02", items: [{ idService: "tattoo-srv-01" }], status: "cancelled", source: "whatsapp", paymentStatus: "refunded", dayOffset: 2, hour: 14, minute: 0, cancellationReason: "No envió confirmación previa" },
    { id: "tattoo-sch-06", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-02", idClient: "tattoo-cli-04", idStaff: "tattoo-staff-06", items: [{ idService: "tattoo-srv-06" }], status: "completed", source: "phone", paymentStatus: "paid", dayOffset: -1, hour: 14, minute: 0 },
    { id: "tattoo-sch-07", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-02", idClient: "tattoo-cli-05", idStaff: "tattoo-staff-05", items: [{ idService: "tattoo-srv-03" }], status: "confirmed", source: "admin", paymentStatus: "partial", dayOffset: 1, hour: 13, minute: 0 },
    { id: "tattoo-sch-08", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-02", idClient: "tattoo-cli-06", idStaff: "tattoo-staff-08", items: [{ idService: "tattoo-srv-04" }, { idService: "tattoo-srv-07" }], status: "rescheduled", source: "whatsapp", paymentStatus: "pending", dayOffset: 2, hour: 16, minute: 0 },
    { id: "tattoo-sch-09", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-02", idClient: "tattoo-cli-10", idStaff: "tattoo-staff-03", items: [{ idService: "tattoo-srv-01" }], status: "no_show", source: "web", paymentStatus: "pending", dayOffset: -2, hour: 17, minute: 0 },
    { id: "tattoo-sch-10", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-03", idClient: "tattoo-cli-07", idStaff: "tattoo-staff-08", items: [{ idService: "tattoo-srv-08" }], status: "pending", source: "admin", paymentStatus: "partial", dayOffset: 3, hour: 14, minute: 0 },
];

export const mockSchedules: Schedule[] = scheduleSeeds.map((seed) => {
    const services = seed.items.map((it) =>
        makeServiceItem(findSrv(it.idService), it.qty ?? 1)
    );
    const durationMinutes = services.reduce(
        (acc, it) => acc + it.durationMinutes * it.quantity,
        0
    );
    const price = services.reduce((acc, it) => acc + it.price * it.quantity, 0);
    const finalPrice =
        Math.round(services.reduce((acc, it) => acc + it.finalPrice, 0) * 100) / 100;

    return {
        id: seed.id,
        idOrganization: seed.idOrganization,
        idHeadquarter: seed.idHeadquarter,
        idClient: seed.idClient,
        idStaff: seed.idStaff,
        services,
        status: seed.status,
        source: seed.source,
        ...buildRelativeSlot(
            seed.dayOffset,
            seed.hour,
            seed.minute,
            durationMinutes,
            seed.omitEndAt
        ),
        durationMinutes,
        price,
        discount: null,
        finalPrice,
        currency: "MXN",
        paymentStatus: seed.paymentStatus,
        reminderSent: seed.status === "confirmed" || seed.status === "completed",
        notes: seed.notes,
        cancellationReason: seed.cancellationReason,
        createdAt: "2026-11-20T12:00:00.000Z",
        updatedAt: "2026-12-01T12:00:00.000Z",
    };
});

// ==========================================
// 6. HISTORIAL / EXPEDIENTE (client_history) — 10 por empresa (30 total)
// ==========================================
export const mockClientHistory: ClientHistory[] = [
    // --- DENTISTA (10) ---
    { id: "dental-his-01", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-01", idClient: "dental-cli-01", idSchedule: "dental-sch-01", idStaff: "dental-staff-02", idService: "dental-srv-01", title: "Consulta General y Radiografías", description: "Valoración completa con 2 tomas digitales. Sin complicaciones.", notes: "Interesada en aclaramiento en próxima visita.", images: ["https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=600&q=80"], nextVisitRecommendation: "2027-01-15", performedAt: "2026-12-01T10:30:00.000Z", createdAt: "2026-12-01T10:40:00.000Z", updatedAt: "2026-12-01T10:40:00.000Z" },
    { id: "dental-his-02", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-01", idClient: "dental-cli-01", idStaff: "dental-staff-09", idService: "dental-srv-02", title: "Limpieza Ultrasónica", description: "Profilaxis completa y pulido sin sensibilidad.", nextVisitRecommendation: "2027-05-01", performedAt: "2026-11-01T09:45:00.000Z", createdAt: "2026-11-01T10:00:00.000Z", updatedAt: "2026-11-01T10:00:00.000Z" },
    { id: "dental-his-03", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-01", idClient: "dental-cli-02", idSchedule: "dental-sch-02", idStaff: "dental-staff-03", idService: "dental-srv-04", title: "Valoración Inicial", description: "Se entregó plan de fases y presupuesto.", performedAt: "2026-11-28T16:00:00.000Z", createdAt: "2026-11-28T16:20:00.000Z", updatedAt: "2026-11-28T16:20:00.000Z" },
    { id: "dental-his-04", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-02", idClient: "dental-cli-03", idSchedule: "dental-sch-06", idStaff: "dental-staff-05", idService: "dental-srv-02", title: "Control Semestral", description: "Limpieza general y revisión de encías favorable.", nextVisitRecommendation: "2027-06-03", performedAt: "2026-12-03T11:20:00.000Z", createdAt: "2026-12-03T11:30:00.000Z", updatedAt: "2026-12-03T11:30:00.000Z" },
    { id: "dental-his-05", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-02", idClient: "dental-cli-04", idStaff: "dental-staff-01", idService: "dental-srv-05", title: "Restauración con Resina", description: "Restauración de pieza superior sin molestias.", performedAt: "2026-11-25T12:00:00.000Z", createdAt: "2026-11-25T12:30:00.000Z", updatedAt: "2026-11-25T12:30:00.000Z" },
    { id: "dental-his-06", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-01", idClient: "dental-cli-05", idStaff: "dental-staff-04", title: "Seguimiento por WhatsApp", description: "Se notificó política de anticipo para nuevas reservas.", performedAt: "2026-10-28T14:00:00.000Z", createdAt: "2026-10-28T14:05:00.000Z", updatedAt: "2026-10-28T14:05:00.000Z" },
    { id: "dental-his-07", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-03", idClient: "dental-cli-06", idStaff: "dental-staff-03", idService: "dental-srv-01", title: "Revisión de Control", description: "Avance estable; se sugirió retomar en 3 meses.", performedAt: "2026-08-20T10:00:00.000Z", createdAt: "2026-08-20T10:30:00.000Z", updatedAt: "2026-08-20T10:30:00.000Z" },
    { id: "dental-his-08", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-03", idClient: "dental-cli-07", idSchedule: "dental-sch-08", idStaff: "dental-staff-07", idService: "dental-srv-09", title: "Consulta Preventiva", description: "Aplicación de flúor y recomendaciones de higiene.", nextVisitRecommendation: "2027-03-02", performedAt: "2026-12-02T14:00:00.000Z", createdAt: "2026-12-02T14:20:00.000Z", updatedAt: "2026-12-02T14:20:00.000Z" },
    { id: "dental-his-09", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-04", idClient: "dental-cli-09", idStaff: "dental-staff-08", idService: "dental-srv-03", title: "Estudio Radiográfico", description: "Evaluación previa a procedimiento.", performedAt: "2026-11-19T17:30:00.000Z", createdAt: "2026-11-19T17:45:00.000Z", updatedAt: "2026-11-19T17:45:00.000Z" },
    { id: "dental-his-10", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarter: "dental-hq-01", idClient: "dental-cli-01", idStaff: "dental-staff-04", title: "Confirmación de Seguimiento", description: "Paciente reporta excelente evolución sin molestias.", performedAt: "2026-12-03T11:00:00.000Z", createdAt: "2026-12-03T11:05:00.000Z", updatedAt: "2026-12-03T11:05:00.000Z" },

    // --- PELUQUERÍA / ESTÉTICA (10) ---
    { id: "hair-his-01", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-01", idClient: "hair-cli-01", idSchedule: "hair-sch-06", idStaff: "hair-staff-03", idService: "hair-srv-04", title: "Retoque de Raíz & Matiz", description: "Fórmula 7.1 + 8.0 con peróxido 20 vol. Resultado luminoso.", images: ["https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=600&q=80"], nextVisitRecommendation: "2027-01-10", performedAt: "2026-12-04T13:00:00.000Z", createdAt: "2026-12-04T13:20:00.000Z", updatedAt: "2026-12-04T13:20:00.000Z" },
    { id: "hair-his-02", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-01", idClient: "hair-cli-02", idSchedule: "hair-sch-01", idStaff: "hair-staff-02", idService: "hair-srv-01", title: "Corte Fade + Barba", description: "Desvanecido medio con navaja y aceite de argán.", nextVisitRecommendation: "2026-12-28", performedAt: "2026-12-01T18:00:00.000Z", createdAt: "2026-12-01T18:15:00.000Z", updatedAt: "2026-12-01T18:15:00.000Z" },
    { id: "hair-his-03", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-01", idClient: "hair-cli-03", idStaff: "hair-staff-03", idService: "hair-srv-03", title: "Balayage Caramelo", description: "Decoloración controlada y tratamiento sellador.", performedAt: "2026-11-22T15:00:00.000Z", createdAt: "2026-11-22T17:30:00.000Z", updatedAt: "2026-11-22T17:30:00.000Z" },
    { id: "hair-his-04", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-02", idClient: "hair-cli-04", idSchedule: "hair-sch-07", idStaff: "hair-staff-05", idService: "hair-srv-01", title: "Corte Clásico Tijera", description: "Texturizado ligero en coronilla.", performedAt: "2026-11-30T11:30:00.000Z", createdAt: "2026-11-30T12:00:00.000Z", updatedAt: "2026-11-30T12:00:00.000Z" },
    { id: "hair-his-05", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-02", idClient: "hair-cli-05", idStaff: "hair-staff-06", idService: "hair-srv-05", title: "Hidratación Profunda", description: "Cabello con buen brillo, se recomendó shampoo sin sulfatos.", nextVisitRecommendation: "2027-01-05", performedAt: "2026-12-05T16:00:00.000Z", createdAt: "2026-12-05T16:40:00.000Z", updatedAt: "2026-12-05T16:40:00.000Z" },
    { id: "hair-his-06", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-02", idClient: "hair-cli-07", idSchedule: "hair-sch-09", idStaff: "hair-staff-05", idService: "hair-srv-07", title: "Peinado para Evento", description: "Ondas suaves de larga duración.", performedAt: "2026-11-14T12:00:00.000Z", createdAt: "2026-11-14T12:50:00.000Z", updatedAt: "2026-11-14T12:50:00.000Z" },
    { id: "hair-his-07", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-01", idClient: "hair-cli-01", idStaff: "hair-staff-06", idService: "hair-srv-05", title: "Ampolleta Nutritiva", description: "Aplicación post-color para fortalecer puntas.", performedAt: "2026-11-08T14:00:00.000Z", createdAt: "2026-11-08T14:30:00.000Z", updatedAt: "2026-11-08T14:30:00.000Z" },
    { id: "hair-his-08", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-02", idClient: "hair-cli-09", idStaff: "hair-staff-08", idService: "hair-srv-09", title: "Manicure Gelish Nude", description: "Tono rosa claro, acabado brillante.", performedAt: "2026-09-02T14:00:00.000Z", createdAt: "2026-09-02T14:45:00.000Z", updatedAt: "2026-09-02T14:45:00.000Z" },
    { id: "hair-his-09", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-01", idClient: "hair-cli-06", idStaff: "hair-staff-04", title: "Nota de Recepción", description: "Solicitó recordatorio 2 horas antes de su cita.", performedAt: "2026-12-01T10:00:00.000Z", createdAt: "2026-12-01T10:05:00.000Z", updatedAt: "2026-12-01T10:05:00.000Z" },
    { id: "hair-his-10", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarter: "hair-hq-02", idClient: "hair-cli-05", idStaff: "hair-staff-01", idService: "hair-srv-01", title: "Corte en Capas Largas", description: "Despuntado de 4 cm y styling con cepillo redondo.", performedAt: "2026-10-20T16:00:00.000Z", createdAt: "2026-10-20T16:45:00.000Z", updatedAt: "2026-10-20T16:45:00.000Z" },

    // --- TATUAJES (10) ---
    { id: "tattoo-his-01", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-01", idClient: "tattoo-cli-01", idSchedule: "tattoo-sch-04", idStaff: "tattoo-staff-01", idService: "tattoo-srv-04", title: "Aprobación de Boceto Manga", description: "Se definió composición geométrica y zonas de sombra.", images: ["https://images.unsplash.com/photo-1598371839696-5c5bb00bdc28?auto=format&fit=crop&w=600&q=80"], nextVisitRecommendation: "2026-12-20", performedAt: "2026-12-02T17:00:00.000Z", createdAt: "2026-12-02T17:30:00.000Z", updatedAt: "2026-12-02T17:30:00.000Z" },
    { id: "tattoo-his-02", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-01", idClient: "tattoo-cli-01", idStaff: "tattoo-staff-03", idService: "tattoo-srv-02", title: "Sesión 1 — Antebrazo Blackwork", description: "Trazado de líneas base y relleno sólido. Piel respondió muy bien.", images: ["https://images.unsplash.com/photo-1562962230-16e4623d36e6?auto=format&fit=crop&w=600&q=80"], performedAt: "2026-11-10T14:00:00.000Z", createdAt: "2026-11-10T16:30:00.000Z", updatedAt: "2026-11-10T16:30:00.000Z" },
    { id: "tattoo-his-03", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-01", idClient: "tattoo-cli-02", idSchedule: "tattoo-sch-02", idStaff: "tattoo-staff-02", idService: "tattoo-srv-01", title: "Pieza Fine Line Botánica", description: "Tatuaje de 5 cm en muñeca con aguja 3RL. Se colocó parche protector.", nextVisitRecommendation: "2027-01-10", performedAt: "2026-11-29T13:30:00.000Z", createdAt: "2026-11-29T14:30:00.000Z", updatedAt: "2026-11-29T14:30:00.000Z" },
    { id: "tattoo-his-04", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-01", idClient: "tattoo-cli-03", idStaff: "tattoo-staff-06", idService: "tattoo-srv-05", title: "Perforación Helix Titanio", description: "Joyería labret 8mm titanio grado implante.", performedAt: "2026-12-06T16:00:00.000Z", createdAt: "2026-12-06T16:25:00.000Z", updatedAt: "2026-12-06T16:25:00.000Z" },
    { id: "tattoo-his-05", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-02", idClient: "tattoo-cli-04", idSchedule: "tattoo-sch-06", idStaff: "tattoo-staff-06", idService: "tattoo-srv-06", title: "Revisión de Cicatrización", description: "Sin inflamación, se realizó cambio a argolla definitiva.", performedAt: "2026-12-01T14:00:00.000Z", createdAt: "2026-12-01T14:20:00.000Z", updatedAt: "2026-12-01T14:20:00.000Z" },
    { id: "tattoo-his-06", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-02", idClient: "tattoo-cli-05", idStaff: "tattoo-staff-05", idService: "tattoo-srv-03", title: "Sesión 1 Realismo Hombro", description: "Avance del 60% en sombras suaves.", nextVisitRecommendation: "2026-12-22", performedAt: "2026-11-20T18:00:00.000Z", createdAt: "2026-11-20T20:00:00.000Z", updatedAt: "2026-11-20T20:00:00.000Z" },
    { id: "tattoo-his-07", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-03", idClient: "tattoo-cli-07", idStaff: "tattoo-staff-08", idService: "tattoo-srv-04", title: "Consulta para Cover-Up", description: "Se tomaron fotografías de la zona para diseñar propuesta.", performedAt: "2026-11-15T15:00:00.000Z", createdAt: "2026-11-15T15:30:00.000Z", updatedAt: "2026-11-15T15:30:00.000Z" },
    { id: "tattoo-his-08", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-03", idClient: "tattoo-cli-09", idStaff: "tattoo-staff-07", idService: "tattoo-srv-07", title: "Retoque de Color", description: "Refuerzo de pigmentos en pieza tradicional.", performedAt: "2026-08-11T16:00:00.000Z", createdAt: "2026-08-11T16:50:00.000Z", updatedAt: "2026-08-11T16:50:00.000Z" },
    { id: "tattoo-his-09", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-01", idClient: "tattoo-cli-02", idStaff: "tattoo-staff-04", title: "Seguimiento Post-Cuidado", description: "Confirmó que retiró parche sin irritación.", performedAt: "2026-12-04T12:00:00.000Z", createdAt: "2026-12-04T12:05:00.000Z", updatedAt: "2026-12-04T12:05:00.000Z" },
    { id: "tattoo-his-10", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarter: "tattoo-hq-02", idClient: "tattoo-cli-06", idStaff: "tattoo-staff-08", idService: "tattoo-srv-04", title: "Ajuste de Diseño", description: "Cliente solicitó reducir tamaño a 7 cm.", performedAt: "2026-11-27T13:00:00.000Z", createdAt: "2026-11-27T13:20:00.000Z", updatedAt: "2026-11-27T13:20:00.000Z" },
];

// ==========================================
// 7. DISPONIBILIDAD LEGACY (availability)
// ==========================================
const defaultWeekdaySlots = [
    { id: "slot-01", startTime: "09:00", endTime: "14:00", isAvailable: true },
    { id: "slot-02", startTime: "14:00", endTime: "15:00", isAvailable: false },
    { id: "slot-03", startTime: "15:00", endTime: "19:00", isAvailable: true },
];

export const mockAvailabilityByDay: Record<string, AvailabilityTime> = {
    monday: { id: "avail-mon", idHeadquarter: "dental-hq-01", dayOfWeek: "monday", status: "open", timeSlots: defaultWeekdaySlots },
    tuesday: { id: "avail-tue", idHeadquarter: "dental-hq-01", dayOfWeek: "tuesday", status: "open", timeSlots: defaultWeekdaySlots },
    wednesday: { id: "avail-wed", idHeadquarter: "dental-hq-01", dayOfWeek: "wednesday", status: "open", timeSlots: defaultWeekdaySlots },
    thursday: { id: "avail-thu", idHeadquarter: "dental-hq-01", dayOfWeek: "thursday", status: "open", timeSlots: defaultWeekdaySlots },
    friday: { id: "avail-fri", idHeadquarter: "dental-hq-01", dayOfWeek: "friday", status: "open", timeSlots: defaultWeekdaySlots },
    saturday: { id: "avail-sat", idHeadquarter: "dental-hq-01", dayOfWeek: "saturday", status: "half-day", timeSlots: [{ id: "slot-04", startTime: "09:00", endTime: "13:00", isAvailable: true }] },
    sunday: { id: "avail-sun", idHeadquarter: "dental-hq-01", dayOfWeek: "sunday", status: "closed", timeSlots: [] },
};

export const mockAvailabilitySchedule: AvailabilitySchedule = {
    idHeadquarter: "dental-hq-01",
    monday: mockAvailabilityByDay.monday,
    tuesday: mockAvailabilityByDay.tuesday,
    wednesday: mockAvailabilityByDay.wednesday,
    thursday: mockAvailabilityByDay.thursday,
    friday: mockAvailabilityByDay.friday,
    saturday: mockAvailabilityByDay.saturday,
    sunday: mockAvailabilityByDay.sunday,
};
