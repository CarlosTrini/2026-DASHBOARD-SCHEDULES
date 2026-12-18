import {
    addDays,
    addMinutes,
    format,
    setHours,
    setMilliseconds,
    setMinutes,
    setSeconds,
} from "date-fns";
import {
    type Appointments,
    type AppointmentServiceItem,
    type AppointmentSource,
    type Client,
    type ClientHistory,
    type Days,
    type DaySchedule,
    type Organization,
    type Payment,
    type PaymentMethod,
    type PaymentStatusAppointment,
    type RoleSystem,
    type Service,
    type ServiceCategory,
    type Staff,
    type StaffTimeOff,
    type StatusAppointment,
    type StatusClient,
    type StatusStaff,
    type TimeOffType,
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
// TENANTS / ORGANIZACIONES (4 GIROS)
// ==========================================
export const MOCK_ORGANIZATION_ID = "org_dental_sonrisas_01"; // Dentista (5 sedes, alto flujo)
export const MOCK_ORGANIZATION_ID_2 = "org_aura_peluqueria_02"; // Estética / Peluquería (2 sedes, flujo medio-alto)
export const MOCK_ORGANIZATION_ID_3 = "org_tinta_eterna_03"; // Estudio de Tatuajes (3 sedes, flujo medio)
export const MOCK_ORGANIZATION_ID_4 = "org_optica_vision_04"; // Óptica chica (1 sede, 2 empleados)

export const mockOrganizations: Organization[] = [
    {
        id: MOCK_ORGANIZATION_ID,
        name: "Dental Sonrisas",
        slug: "dental-sonrisas",
        legalName: "Clínicas Odontológicas Sonrisas S.A. de C.V.",
        taxId: "COS210415MX1",
        email: "contacto@dentalsonrisas.com",
        phone: "5511112222",
        defaultCurrency: "MXN",
        defaultTimezone: "America/Mexico_City",
        countryCode: "MX",
        status: "active",
        createdAt: "2026-06-01T08:00:00.000Z",
        updatedAt: "2026-11-15T10:00:00.000Z",
    },
    {
        id: MOCK_ORGANIZATION_ID_2,
        name: "Aura Studio & Hair",
        slug: "aura-studio-hair",
        legalName: "Aura Beauty & Styling S. de R.L.",
        email: "hola@aurastudio.com",
        phone: "5566778899",
        defaultCurrency: "MXN",
        defaultTimezone: "America/Mexico_City",
        countryCode: "MX",
        status: "active",
        createdAt: "2026-06-01T08:00:00.000Z",
        updatedAt: "2026-11-15T10:00:00.000Z",
    },
    {
        id: MOCK_ORGANIZATION_ID_3,
        name: "Tinta Eterna Studio",
        slug: "tinta-eterna-studio",
        email: "booking@tintaeterna.com",
        phone: "5599001122",
        defaultCurrency: "MXN",
        defaultTimezone: "America/Mexico_City",
        countryCode: "MX",
        status: "active",
        createdAt: "2026-06-01T08:00:00.000Z",
        updatedAt: "2026-11-15T10:00:00.000Z",
    },
    {
        id: MOCK_ORGANIZATION_ID_4,
        name: "Óptica Visión Clara",
        slug: "optica-vision-clara",
        email: "contacto@opticavision.com",
        phone: "5544112233",
        defaultCurrency: "MXN",
        defaultTimezone: "America/Mexico_City",
        countryCode: "MX",
        status: "trial",
        createdAt: "2026-06-01T08:00:00.000Z",
        updatedAt: "2026-11-15T10:00:00.000Z",
    },
];

export const mockDelay = (ms: number = 500) =>
    new Promise((res) => setTimeout(res, ms));

// ==========================================
// HELPERS DETERMINISTAS PARA CONSTRUCCIÓN DE MOCKS (SIN Math.random)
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
        ...(omitEndAt
            ? {}
            : { endAt: addMinutes(base, durationMinutes).toISOString() }),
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
): AppointmentServiceItem => {
    const unit =
        service.discountPercent > 0
            ? service.price * (1 - service.discountPercent / 100)
            : service.price;
    return {
        idService: service.id,
        name: service.name,
        quantity,
        durationMinutes: service.durationMinutes,
        price: service.price,
        discountPercent: service.discountPercent,
        finalPrice: Math.round(unit * quantity * 100) / 100,
    };
};

// ==========================================
// 1. SEDES (headquarters)
// Dentista: 5 | Estética: 2 | Tatuajes: 3 | Óptica: 1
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

    // --- ÓPTICA CHICA: Óptica Visión Clara (1 sola sede) ---
    {
        id: "optic-hq-01",
        idOrganization: MOCK_ORGANIZATION_ID_4,
        organization: "Óptica Visión Clara",
        name: "Óptica Visión Clara - Sucursal Del Valle",
        slug: "optica-vision-clara-del-valle",
        isMain: true,
        status: "active",
        timezone: "America/Mexico_City",
        image: "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=600&q=80",
        zipCode: "03100",
        street: "Av. Insurgentes Sur",
        number: "810",
        city: "Ciudad de México",
        state: "CDMX",
        email: "contacto@opticavision.com",
        phone: "5544112233",
        whatsapp: "5215544112233",
        schedules: buildHqSchedule(["sunday"], "10:00", "19:00", {
            day: "saturday",
            startTime: "10:00",
            endTime: "15:00",
        }),
    },
];

export const mockHeadquarters: Headquarters[] = hqInput.map(({ organization: _orgName, number, ...hq }) => ({
    ...hq,
    extNumber: number,
    countryCode: "MX",
    createdAt: "2026-06-01T09:00:00.000Z",
    updatedAt: "2026-11-15T10:00:00.000Z",
}));

// ==========================================
// 2. PERSONAL (staff) Y AUSENCIAS (staff_time_off) — Máx. 10 por empresa (Óptica: 2)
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
    activeTimeOff?: TimeOffType;
    phone: string;
    daysOff: Days[];
    start?: string;
    end?: string;
    image?: string;
}

const staffSeeds: StaffSeed[] = [
    // --- DENTISTA (10) ---
    { id: "dental-staff-01", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarters: ["dental-hq-01", "dental-hq-02", "dental-hq-03", "dental-hq-04", "dental-hq-05"], name: "Carlos", lastName: "Mendoza", email: "admin@dentalsonrisas.com", role: "administrator", jobPosition: "Director Clínico", status: "active", phone: "5510000001", daysOff: ["sunday"], image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80" },
    { id: "dental-staff-02", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarters: ["dental-hq-01", "dental-hq-02"], name: "Sofía", lastName: "Ramírez", email: "sofia.ramirez@dentalsonrisas.com", role: "employee", jobPosition: "Odontóloga General", status: "active", phone: "5510000002", daysOff: ["sunday", "monday"], image: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&q=80" },
    { id: "dental-staff-03", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarters: ["dental-hq-01", "dental-hq-03"], name: "Alejandro", lastName: "Torres", email: "alejandro.torres@dentalsonrisas.com", role: "employee", jobPosition: "Ortodoncista", status: "active", phone: "5510000003", daysOff: ["sunday", "wednesday"], start: "10:00", end: "19:00" },
    { id: "dental-staff-04", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarters: ["dental-hq-01"], name: "Camila", lastName: "Vargas", email: "camila.vargas@dentalsonrisas.com", role: "receptionist", jobPosition: "Recepción y Agenda", status: "active", phone: "5510000004", daysOff: ["sunday"], image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&q=80" },
    { id: "dental-staff-05", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarters: ["dental-hq-02", "dental-hq-03"], name: "Paola", lastName: "Salazar", email: "paola.salazar@dentalsonrisas.com", role: "employee", jobPosition: "Periodoncista e Implantes", status: "active", phone: "5510000005", daysOff: ["friday", "sunday"], image: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80" },
    { id: "dental-staff-06", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarters: ["dental-hq-02"], name: "Ricardo", lastName: "Castro", email: "ricardo.castro@dentalsonrisas.com", role: "employee", jobPosition: "Endodoncista", status: "active", activeTimeOff: "vacation", phone: "5510000006", daysOff: ["saturday", "sunday"] },
    { id: "dental-staff-07", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarters: ["dental-hq-03", "dental-hq-04"], name: "Lucía", lastName: "Delgado", email: "lucia.delgado@dentalsonrisas.com", role: "employee", jobPosition: "Odontopediatra", status: "active", phone: "3310000007", daysOff: ["thursday", "sunday"] },
    { id: "dental-staff-08", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarters: ["dental-hq-04"], name: "Javier", lastName: "Morales", email: "javier.morales@dentalsonrisas.com", role: "employee", jobPosition: "Cirujano Maxilofacial", status: "active", activeTimeOff: "sick", phone: "8110000008", daysOff: ["monday", "sunday"] },
    { id: "dental-staff-09", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarters: ["dental-hq-01", "dental-hq-05"], name: "Andrea", lastName: "Guzmán", email: "andrea.guzman@dentalsonrisas.com", role: "employee", jobPosition: "Higienista Dental", status: "active", activeTimeOff: "day_off", phone: "4421000009", daysOff: ["tuesday", "sunday"], image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80" },
    { id: "dental-staff-10", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarters: ["dental-hq-03", "dental-hq-05"], name: "Mateo", lastName: "Navarro", email: "mateo.navarro@dentalsonrisas.com", role: "receptionist", jobPosition: "Admisión y Seguimiento", status: "inactive", phone: "4421000010", daysOff: ["saturday", "sunday"], start: "14:00", end: "19:00" },

    // --- PELUQUERÍA / ESTÉTICA (10) ---
    { id: "hair-staff-01", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarters: ["hair-hq-01", "hair-hq-02"], name: "Valeria", lastName: "Montes", email: "admin@aurastudio.com", role: "administrator", jobPosition: "Directora Creativa", status: "active", phone: "5520000001", daysOff: ["monday"], start: "10:00", end: "19:00", image: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&q=80" },
    { id: "hair-staff-02", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarters: ["hair-hq-01"], name: "Sebastián", lastName: "Cruz", email: "sebastian.cruz@aurastudio.com", role: "employee", jobPosition: "Master Barber", status: "active", phone: "5520000002", daysOff: ["monday", "tuesday"], start: "10:00", end: "20:00", image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80" },
    { id: "hair-staff-03", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarters: ["hair-hq-01", "hair-hq-02"], name: "Renata", lastName: "Solís", email: "renata.solis@aurastudio.com", role: "employee", jobPosition: "Especialista en Colorimetría", status: "active", phone: "5520000003", daysOff: ["monday"], start: "10:00", end: "19:00" },
    { id: "hair-staff-04", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarters: ["hair-hq-01"], name: "Natalia", lastName: "Pineda", email: "natalia.pineda@aurastudio.com", role: "receptionist", jobPosition: "Recepción Roma", status: "active", phone: "5520000004", daysOff: ["monday"], start: "10:00", end: "19:00" },
    { id: "hair-staff-05", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarters: ["hair-hq-02"], name: "Diego", lastName: "Roldán", email: "diego.roldan@aurastudio.com", role: "employee", jobPosition: "Estilista Senior", status: "active", phone: "5520000005", daysOff: ["sunday", "wednesday"], start: "09:30", end: "19:30" },
    { id: "hair-staff-06", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarters: ["hair-hq-02"], name: "Fernanda", lastName: "Núñez", email: "fernanda.nunez@aurastudio.com", role: "employee", jobPosition: "Tratamientos Capilares", status: "active", phone: "5520000006", daysOff: ["sunday"], image: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80" },
    { id: "hair-staff-07", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarters: ["hair-hq-01", "hair-hq-02"], name: "Gael", lastName: "Ibarra", email: "gael.ibarra@aurastudio.com", role: "employee", jobPosition: "Barbero & Facialista", status: "active", activeTimeOff: "vacation", phone: "5520000007", daysOff: ["monday", "thursday"] },
    { id: "hair-staff-08", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarters: ["hair-hq-02"], name: "Ximena", lastName: "Lozano", email: "ximena.lozano@aurastudio.com", role: "employee", jobPosition: "Manicurista & Lashista", status: "active", activeTimeOff: "training", phone: "5520000008", daysOff: ["sunday", "monday"] },
    { id: "hair-staff-09", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarters: ["hair-hq-01"], name: "Bruno", lastName: "Peña", email: "bruno.pena@aurastudio.com", role: "employee", jobPosition: "Asistente de Styling", status: "active", activeTimeOff: "day_off", phone: "5520000009", daysOff: ["monday", "friday"], start: "12:00", end: "20:00" },
    { id: "hair-staff-10", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarters: ["hair-hq-02"], name: "Abril", lastName: "Correa", email: "abril.correa@aurastudio.com", role: "receptionist", jobPosition: "Recepción Condesa", status: "active", activeTimeOff: "leave", phone: "5520000010", daysOff: ["sunday"] },

    // --- TATUAJES (10) ---
    { id: "tattoo-staff-01", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarters: ["tattoo-hq-01", "tattoo-hq-02", "tattoo-hq-03"], name: "Dante", lastName: "Vega", email: "admin@tintaeterna.com", role: "administrator", jobPosition: "Fundador & Artista Residente", status: "active", phone: "5530000001", daysOff: ["monday", "tuesday"], start: "11:00", end: "20:00", image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80" },
    { id: "tattoo-staff-02", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarters: ["tattoo-hq-01"], name: "Maya", lastName: "Ríos", email: "maya.rios@tintaeterna.com", role: "employee", jobPosition: "Tatuadora Fine Line", status: "active", phone: "5530000002", daysOff: ["monday", "tuesday"], start: "11:00", end: "20:00", image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80" },
    { id: "tattoo-staff-03", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarters: ["tattoo-hq-01", "tattoo-hq-02"], name: "Axel", lastName: "Cordero", email: "axel.cordero@tintaeterna.com", role: "employee", jobPosition: "Tatuador Blackwork", status: "active", phone: "5530000003", daysOff: ["monday", "wednesday"], start: "12:00", end: "20:00" },
    { id: "tattoo-staff-04", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarters: ["tattoo-hq-01"], name: "Karla", lastName: "Bautista", email: "karla.bautista@tintaeterna.com", role: "receptionist", jobPosition: "Booking Manager", status: "active", phone: "5530000004", daysOff: ["monday", "tuesday"], start: "11:00", end: "20:00" },
    { id: "tattoo-staff-05", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarters: ["tattoo-hq-02"], name: "Iker", lastName: "Domínguez", email: "iker.dominguez@tintaeterna.com", role: "employee", jobPosition: "Tatuador Realismo", status: "active", phone: "3330000005", daysOff: ["sunday", "monday"], start: "12:00", end: "21:00" },
    { id: "tattoo-staff-06", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarters: ["tattoo-hq-01", "tattoo-hq-02"], name: "Zoe", lastName: "Santana", email: "zoe.santana@tintaeterna.com", role: "employee", jobPosition: "Body Piercer", status: "active", phone: "3330000006", daysOff: ["sunday", "thursday"], start: "12:00", end: "20:00", image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&q=80" },
    { id: "tattoo-staff-07", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarters: ["tattoo-hq-03"], name: "León", lastName: "Treviño", email: "leon.trevino@tintaeterna.com", role: "employee", jobPosition: "Tatuador Tradicional", status: "active", activeTimeOff: "vacation", phone: "8130000007", daysOff: ["monday", "sunday"], start: "12:00", end: "20:00" },
    { id: "tattoo-staff-08", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarters: ["tattoo-hq-02", "tattoo-hq-03"], name: "Nadia", lastName: "Cisneros", email: "nadia.cisneros@tintaeterna.com", role: "employee", jobPosition: "Ilustradora & Diseño", status: "active", phone: "8130000008", daysOff: ["sunday", "tuesday"], start: "12:00", end: "20:00" },
    { id: "tattoo-staff-09", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarters: ["tattoo-hq-03"], name: "Tadeo", lastName: "Quiroz", email: "tadeo.quiroz@tintaeterna.com", role: "employee", jobPosition: "Aprendiz de Tatuaje", status: "active", activeTimeOff: "training", phone: "8130000009", daysOff: ["monday", "sunday"], start: "13:00", end: "19:00" },
    { id: "tattoo-staff-10", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarters: ["tattoo-hq-02"], name: "Elena", lastName: "Pacheco", email: "elena.pacheco@tintaeterna.com", role: "receptionist", jobPosition: "Atención a Clientes", status: "inactive", phone: "3330000010", daysOff: ["sunday"], start: "12:00", end: "21:00" },

    // --- ÓPTICA CHICA (2 empleados) ---
    { id: "optic-staff-01", idOrganization: MOCK_ORGANIZATION_ID_4, idHeadquarters: ["optic-hq-01"], name: "Mariana", lastName: "Ledesma", email: "admin@opticavision.com", role: "administrator", jobPosition: "Optometrista Titular", status: "active", phone: "5540000001", daysOff: ["sunday"], start: "10:00", end: "19:00", image: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80" },
    { id: "optic-staff-02", idOrganization: MOCK_ORGANIZATION_ID_4, idHeadquarters: ["optic-hq-01"], name: "Tomás", lastName: "Cervantes", email: "tomas.cervantes@opticavision.com", role: "employee", jobPosition: "Asesor Óptico & Taller", status: "active", phone: "5540000002", daysOff: ["sunday", "wednesday"], start: "10:00", end: "19:00" },
];

export const mockStaffTimeOff: StaffTimeOff[] = staffSeeds
    .filter((s) => Boolean(s.activeTimeOff))
    .map((s, idx) => ({
        id: `timeoff-${String(idx + 1).padStart(3, "0")}`,
        idOrganization: s.idOrganization,
        idStaff: s.id,
        type: s.activeTimeOff!,
        startsAt: addDays(new Date(), -1).toISOString(),
        endsAt: addDays(new Date(), 4).toISOString(),
        reason: "Ausencia registrada en calendario laboral",
        createdAt: addDays(new Date(), -3).toISOString(),
        updatedAt: addDays(new Date(), -3).toISOString(),
    }));

export const mockStaff: Staff[] = staffSeeds.map((s) => {
    const activeTimeOff = mockStaffTimeOff.find((t) => t.idStaff === s.id) || null;
    return {
        id: s.id,
        idOrganization: s.idOrganization,
        idHeadquarters: s.idHeadquarters,
        name: s.name,
        lastName: s.lastName,
        email: s.email,
        emailVerified: s.status !== "inactive",
        role: s.role,
        permissions: permissionsByRole(s.role),
        jobPosition: s.jobPosition,
        image: s.image,
        status: s.status,
        effectiveStatus: s.status === "active" && activeTimeOff ? activeTimeOff.type : s.status,
        currentTimeOff: activeTimeOff,
        phone: s.phone,
        emergencyContactName: "Familiar directo",
        emergencyContactPhone: "5599887766",
        street: "Calle Principal 100",
        city: "Ciudad de México",
        state: "CDMX",
        zipCode: "06000",
        countryCode: "MX",
        schedules: buildStaffSchedule(
            s.daysOff,
            s.start || "09:00",
            s.end || "18:00",
            "14:00",
            "15:00"
        ),
        createdAt: "2026-06-05T10:00:00.000Z",
        updatedAt: "2026-11-12T10:00:00.000Z",
    };
});

// ==========================================
// 3. SERVICIOS (services) — Catálogo realista por giro
// Dentista: 8 | Estética: 8 | Tatuajes: 7 | Óptica: 6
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
    discountPercent: number;
    durationMinutes: number;
    available?: boolean;
    image?: string;
}

const serviceSeeds: ServiceSeed[] = [
    // --- DENTISTA (8) ---
    { id: "dental-srv-01", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarters: ["dental-hq-01", "dental-hq-02", "dental-hq-03", "dental-hq-04", "dental-hq-05"], idStaff: ["dental-staff-01", "dental-staff-02"], name: "Consulta General", description: "Valoración clínica completa, diagnóstico y plan de tratamiento.", category: "Valoración", price: 500, discountPercent: 0, durationMinutes: 30, image: "https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=600&q=80" },
    { id: "dental-srv-02", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarters: ["dental-hq-01", "dental-hq-02", "dental-hq-03"], idStaff: ["dental-staff-02", "dental-staff-09"], name: "Limpieza Dental Ultrasónica", description: "Profilaxis con ultrasonido, remoción de sarro y pulido.", category: "Prevención", price: 750, discountPercent: 0, durationMinutes: 45, image: "https://images.unsplash.com/photo-1609840114035-3c981b782dfe?auto=format&fit=crop&w=600&q=80" },
    { id: "dental-srv-03", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarters: ["dental-hq-01", "dental-hq-02", "dental-hq-03", "dental-hq-04"], name: "Radiografía Periapical Digital", description: "Toma radiográfica digital de alta precisión por pieza.", category: "Diagnóstico", price: 250, discountPercent: 0, durationMinutes: 15, image: "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=600&q=80" },
    { id: "dental-srv-04", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarters: ["dental-hq-01", "dental-hq-02", "dental-hq-03"], idStaff: ["dental-staff-03"], name: "Control de Ortodoncia", description: "Ajuste mensual de brackets o entrega de alineadores.", category: "Ortodoncia", price: 850, discountPercent: 10, durationMinutes: 40, image: "https://images.unsplash.com/photo-1606811971618-4486d14f3f99?auto=format&fit=crop&w=600&q=80" },
    { id: "dental-srv-05", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarters: ["dental-hq-01", "dental-hq-02", "dental-hq-03"], idStaff: ["dental-staff-02"], name: "Resina Estética", description: "Restauración dental con resina fotocurable de tono natural.", category: "Restauración", price: 900, discountPercent: 0, durationMinutes: 45, image: "https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=600&q=80" },
    { id: "dental-srv-06", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarters: ["dental-hq-01", "dental-hq-02"], idStaff: ["dental-staff-09"], name: "Blanqueamiento LED", description: "Aclaramiento dental en consultorio con lámpara LED.", category: "Estética", price: 2800, discountPercent: 20, durationMinutes: 60, image: "https://images.unsplash.com/photo-1598256989800-fe5f95da9787?auto=format&fit=crop&w=600&q=80" },
    { id: "dental-srv-07", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarters: ["dental-hq-02", "dental-hq-03", "dental-hq-04"], idStaff: ["dental-staff-06", "dental-staff-07"], name: "Endodoncia Unirradicular", description: "Tratamiento de conductos con localizador apical.", category: "Endodoncia", price: 3200, discountPercent: 5, durationMinutes: 75 },
    { id: "dental-srv-08", idOrganization: MOCK_ORGANIZATION_ID, idHeadquarters: ["dental-hq-02", "dental-hq-05"], idStaff: ["dental-staff-05"], name: "Corona de Zirconia CAD/CAM", description: "Prótesis fija libre de metal diseñada digitalmente.", category: "Prótesis", price: 6800, discountPercent: 0, durationMinutes: 60, available: false },

    // --- PELUQUERÍA / ESTÉTICA (8) ---
    { id: "hair-srv-01", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarters: ["hair-hq-01", "hair-hq-02"], idStaff: ["hair-staff-01", "hair-staff-05"], name: "Corte de Cabello Estilizado", description: "Lavado, diagnóstico capilar, corte personalizado y secado.", category: "Corte", price: 450, discountPercent: 0, durationMinutes: 45, image: "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=600&q=80" },
    { id: "hair-srv-02", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarters: ["hair-hq-01", "hair-hq-02"], idStaff: ["hair-staff-02", "hair-staff-07"], name: "Diseño y Perfilado de Barba", description: "Toalla caliente, perfilado con navaja y bálsamo hidratante.", category: "Barbería", price: 280, discountPercent: 0, durationMinutes: 30, image: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=600&q=80" },
    { id: "hair-srv-03", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarters: ["hair-hq-01", "hair-hq-02"], idStaff: ["hair-staff-03"], name: "Balayage & Matiz", description: "Técnica de iluminación personalizada con protección de fibra.", category: "Colorimetría", price: 2600, discountPercent: 15, durationMinutes: 150, image: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=600&q=80" },
    { id: "hair-srv-04", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarters: ["hair-hq-01", "hair-hq-02"], idStaff: ["hair-staff-03"], name: "Retoque de Raíz", description: "Aplicación de tinte profesional en crecimiento y sellado.", category: "Colorimetría", price: 950, discountPercent: 0, durationMinutes: 60 },
    { id: "hair-srv-05", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarters: ["hair-hq-01", "hair-hq-02"], idStaff: ["hair-staff-06"], name: "Hidratación Profunda Capilar", description: "Mascarilla intensiva con vapor de ozono y ampolleta.", category: "Tratamientos", price: 650, discountPercent: 10, durationMinutes: 40 },
    { id: "hair-srv-06", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarters: ["hair-hq-01", "hair-hq-02"], idStaff: ["hair-staff-02", "hair-staff-07"], name: "Limpieza Facial Express", description: "Exfoliación suave, mascarilla purificante e hidratación.", category: "Estética", price: 420, discountPercent: 0, durationMinutes: 30 },
    { id: "hair-srv-07", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarters: ["hair-hq-01", "hair-hq-02"], idStaff: ["hair-staff-01", "hair-staff-05"], name: "Peinado Social / Ondas", description: "Estilizado profesional con termoprotector para eventos.", category: "Styling", price: 550, discountPercent: 0, durationMinutes: 45 },
    { id: "hair-srv-08", idOrganization: MOCK_ORGANIZATION_ID_2, idHeadquarters: ["hair-hq-01"], idStaff: ["hair-staff-08"], name: "Lifting de Pestañas", description: "Rizado natural con tinte nutritivo de larga duración.", category: "Estética", price: 680, discountPercent: 0, durationMinutes: 50, available: false },

    // --- TATUAJES (7) ---
    { id: "tattoo-srv-01", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarters: ["tattoo-hq-01", "tattoo-hq-02", "tattoo-hq-03"], idStaff: ["tattoo-staff-02", "tattoo-staff-01"], name: "Tatuaje Minimalista / Fine Line", description: "Pieza delicada hasta 6 cm con aguja fina y tinta negra.", category: "Fine Line", price: 1200, discountPercent: 0, durationMinutes: 60, image: "https://images.unsplash.com/photo-1598371839696-5c5bb00bdc28?auto=format&fit=crop&w=600&q=80" },
    { id: "tattoo-srv-02", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarters: ["tattoo-hq-01", "tattoo-hq-02"], idStaff: ["tattoo-staff-03"], name: "Sesión Blackwork Mediano", description: "Pieza de 10 a 15 cm en tinta sólida y puntillismo.", category: "Blackwork", price: 2800, discountPercent: 10, durationMinutes: 120, image: "https://images.unsplash.com/photo-1562962230-16e4623d36e6?auto=format&fit=crop&w=600&q=80" },
    { id: "tattoo-srv-03", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarters: ["tattoo-hq-02", "tattoo-hq-03"], idStaff: ["tattoo-staff-05"], name: "Sesión Realismo Sombras", description: "Sesión de 3 horas enfocada en volumen y detalle realista.", category: "Realismo", price: 4500, discountPercent: 0, durationMinutes: 180 },
    { id: "tattoo-srv-04", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarters: ["tattoo-hq-01", "tattoo-hq-02", "tattoo-hq-03"], idStaff: ["tattoo-staff-08", "tattoo-staff-01"], name: "Cotización y Diseño Custom", description: "Sesión creativa para definir composición, tamaño y boceto.", category: "Diseño", price: 500, discountPercent: 0, durationMinutes: 30 },
    { id: "tattoo-srv-05", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarters: ["tattoo-hq-01", "tattoo-hq-02"], idStaff: ["tattoo-staff-06"], name: "Piercing Titanio Grado Implante", description: "Perforación estéril con joyería de titanio hipoalergénica.", category: "Piercing", price: 650, discountPercent: 0, durationMinutes: 25 },
    { id: "tattoo-srv-06", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarters: ["tattoo-hq-01", "tattoo-hq-02", "tattoo-hq-03"], idStaff: ["tattoo-staff-01", "tattoo-staff-02", "tattoo-staff-03"], name: "Retoque de Tatuaje", description: "Repaso de líneas o sombras en piezas previamente cicatrizadas.", category: "Mantenimiento", price: 600, discountPercent: 15, durationMinutes: 45 },
    { id: "tattoo-srv-07", idOrganization: MOCK_ORGANIZATION_ID_3, idHeadquarters: ["tattoo-hq-01", "tattoo-hq-02", "tattoo-hq-03"], name: "Kit de Cuidado Post-Tatuaje", description: "Jabón neutro, bálsamo cicatrizante y parche dermoprotector.", category: "Cuidado", price: 320, discountPercent: 0, durationMinutes: 10 },

    // --- ÓPTICA CHICA (6 servicios realistas) ---
    { id: "optic-srv-01", idOrganization: MOCK_ORGANIZATION_ID_4, idHeadquarters: ["optic-hq-01"], idStaff: ["optic-staff-01"], name: "Examen Visual Computarizado", description: "Evaluación completa de agudeza visual, refracción y graduación.", category: "Optometría", price: 350, discountPercent: 0, durationMinutes: 30, image: "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=600&q=80" },
    { id: "optic-srv-02", idOrganization: MOCK_ORGANIZATION_ID_4, idHeadquarters: ["optic-hq-01"], idStaff: ["optic-staff-01"], name: "Adaptación de Lentes de Contacto", description: "Pruebas de curvatura corneal, tolerancia e instrucción de uso.", category: "Contactología", price: 600, discountPercent: 10, durationMinutes: 45 },
    { id: "optic-srv-03", idOrganization: MOCK_ORGANIZATION_ID_4, idHeadquarters: ["optic-hq-01"], idStaff: ["optic-staff-02"], name: "Ajuste y Mantenimiento de Armazón", description: "Nivelación de varillas, cambio de plaquetas y limpieza ultrasónica.", category: "Taller", price: 150, discountPercent: 0, durationMinutes: 15 },
    { id: "optic-srv-04", idOrganization: MOCK_ORGANIZATION_ID_4, idHeadquarters: ["optic-hq-01"], idStaff: ["optic-staff-01"], name: "Evaluación Visual Infantil", description: "Tamizaje visual especializado para niños en edad escolar.", category: "Pediatría Visual", price: 450, discountPercent: 0, durationMinutes: 40 },
    { id: "optic-srv-05", idOrganization: MOCK_ORGANIZATION_ID_4, idHeadquarters: ["optic-hq-01"], idStaff: ["optic-staff-02"], name: "Entrega y Calibración de Lentes", description: "Verificación de graduación, centro óptico y comodidad final.", category: "Entrega", price: 0, discountPercent: 0, durationMinutes: 20 },
    { id: "optic-srv-06", idOrganization: MOCK_ORGANIZATION_ID_4, idHeadquarters: ["optic-hq-01"], idStaff: ["optic-staff-01"], name: "Paquete Lentes Monofocales + Antirreflejante", description: "Armazón de línea con micas graduadas y tratamiento filtro azul.", category: "Paquetes", price: 1850, discountPercent: 15, durationMinutes: 35 },
];

export const mockServiceCategories: ServiceCategory[] = Array.from(
    new Map(
        serviceSeeds.map((s) => [
            `${s.idOrganization}::${s.category}`,
            { idOrganization: s.idOrganization, name: s.category },
        ])
    ).values()
).map((cat, idx) => ({
    id: `cat-${String(idx + 1).padStart(3, "0")}`,
    idOrganization: cat.idOrganization,
    name: cat.name,
    sortOrder: idx + 1,
}));

export const mockServices: Service[] = serviceSeeds.map((s) => {
    const matchedCat = mockServiceCategories.find(
        (c) => c.idOrganization === s.idOrganization && c.name === s.category
    );
    const org = mockOrganizations.find((o) => o.id === s.idOrganization);
    return {
        ...s,
        categoryId: matchedCat?.id ?? null,
        currency: org?.defaultCurrency || "MXN",
        available: s.available ?? true,
        createdAt: "2026-06-02T10:00:00.000Z",
        updatedAt: "2026-11-10T10:00:00.000Z",
    };
});

// ==========================================
// 4. CLIENTES (clients) — Generador realista de 6 meses por empresa
// Dentista: 32 | Estética: 26 | Tatuajes: 22 | Óptica: 18
// ==========================================
const FIRST_NAMES = [
    "Ana", "Diego", "Valeria", "Roberto", "Mariana", "Héctor", "Claudia", "Eduardo",
    "Mónica", "Jorge", "Camila", "Luis", "Regina", "Arturo", "Paulina", "Santiago",
    "Daniela", "Fabián", "Lorena", "Iván", "Emiliano", "Frida", "Rodrigo", "Valentina",
    "Nicolás", "Sofía", "Mauricio", "Kenia", "Óscar", "Alejandra", "Gabriel", "Patricia",
];
const LAST_NAMES = [
    "Gómez", "Paredes", "Soto", "Castañeda", "Escobar", "Villanueva", "Herrera", "Medina",
    "Aguilar", "Lira", "Fierro", "Benítez", "Ochoa", "Vázquez", "Ramos", "Mora",
    "Acosta", "Serrano", "Campos", "Márquez", "Salinas", "Alvarado", "Esquivel", "Lara",
    "Fuentes", "Mejía", "Garza", "Villarreal", "Del Valle", "Nava", "Ortega", "Romero",
];
const TAG_POOLS = [
    ["VIP", "Frecuente"],
    ["Frecuente"],
    ["Referido"],
    ["Primera vez"],
    ["Preferente"],
    ["Seguimiento"],
    ["Anticipo requerido"],
];

// Genera una cartera realista distribuida en los últimos 180 días
const generateOrgClients = (
    prefix: string,
    idOrganization: string,
    hqIds: string[],
    count: number,
    nameOffset: number,
    phonePrefix: string
): Client[] => {
    const list: Client[] = [];
    for (let i = 0; i < count; i++) {
        const name = FIRST_NAMES[(i + nameOffset) % FIRST_NAMES.length];
        const lastName = LAST_NAMES[(i * 3 + nameOffset) % LAST_NAMES.length];
        const status: StatusClient =
            i % 13 === 11 ? "blocked" : i % 9 === 7 ? "inactive" : "active";
        const noShowCount = status === "blocked" ? 2 + (i % 2) : i % 7 === 0 ? 1 : 0;
        const createdDaysAgo = Math.max(5, 180 - Math.floor((i * 170) / count));
        const lastVisitDaysAgo = Math.max(1, (i * 11) % 65);
        const phone = `${phonePrefix}${String(100000 + i * 37).slice(0, 6)}`;
        const hasEmail = i % 5 !== 4;
        const hasWhatsapp = i % 4 !== 3;

        list.push({
            id: `${prefix}-cli-${String(i + 1).padStart(2, "0")}`,
            idOrganization,
            preferredHeadquarterId: hqIds[i % hqIds.length],
            name,
            lastName,
            email: hasEmail
                ? `${name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")}.${lastName.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")}${i + 1}@correo.com`
                : undefined,
            phone,
            whatsapp: hasWhatsapp ? phone : undefined,
            tags: TAG_POOLS[i % TAG_POOLS.length],
            noShowCount,
            lastVisitAt:
                i % 6 === 5
                    ? undefined
                    : addDays(new Date(), -lastVisitDaysAgo).toISOString(),
            notes:
                i % 4 === 0
                    ? "Prefiere citas en horario matutino y confirmación por mensaje."
                    : undefined,
            status,
            createdAt: addDays(new Date(), -createdDaysAgo).toISOString(),
            updatedAt: addDays(new Date(), -Math.min(createdDaysAgo, lastVisitDaysAgo)).toISOString(),
        });
    }
    return list;
};

export const mockClients: Client[] = [
    ...generateOrgClients(
        "dental",
        MOCK_ORGANIZATION_ID,
        ["dental-hq-01", "dental-hq-02", "dental-hq-03", "dental-hq-04", "dental-hq-05"],
        32,
        0,
        "5512"
    ),
    ...generateOrgClients(
        "hair",
        MOCK_ORGANIZATION_ID_2,
        ["hair-hq-01", "hair-hq-02"],
        26,
        10,
        "5522"
    ),
    ...generateOrgClients(
        "tattoo",
        MOCK_ORGANIZATION_ID_3,
        ["tattoo-hq-01", "tattoo-hq-02", "tattoo-hq-03"],
        22,
        18,
        "5532"
    ),
    ...generateOrgClients(
        "optic",
        MOCK_ORGANIZATION_ID_4,
        ["optic-hq-01"],
        18,
        5,
        "5544"
    ),
];

// ==========================================
// 5. CITAS (appointments) — Flujo de 6 meses (-180 días a +10 días)
// Dentista: 115 | Estética: 90 | Tatuajes: 65 | Óptica: 45
// ==========================================
const SOURCES: AppointmentSource[] = ["whatsapp", "web", "admin", "phone", "walk_in"];

// Genera citas distribuidas en 6 meses + hoy + próximos días con distribución realista de estatus
const generateOrgAppointments = (
    prefix: string,
    idOrganization: string,
    totalHistorical: number,
    todayCount: number,
    upcomingCount: number,
    openHour: number
): Appointments[] => {
    const orgHqs = mockHeadquarters.filter(
        (h) => h.idOrganization === idOrganization && h.status !== "inactive"
    );
    const orgClients = mockClients.filter((c) => c.idOrganization === idOrganization);
    const orgServices = mockServices.filter(
        (s) => s.idOrganization === idOrganization && s.available
    );
    const orgStaff = mockStaff.filter(
        (st) => st.idOrganization === idOrganization && st.status === "active"
    );

    const appointments: Appointments[] = [];
    let counter = 1;

    const pushAppointment = (
        dayOffset: number,
        hour: number,
        minute: number,
        status: StatusAppointment,
        paymentStatus: PaymentStatusAppointment,
        hqIndex: number,
        seedIndex: number,
        omitEndAt: boolean = false
    ) => {
        const hq = orgHqs[hqIndex % orgHqs.length];
        const hqStaff = orgStaff.filter((st) => st.idHeadquarters.includes(hq.id));
        const staff = (hqStaff.length > 0 ? hqStaff : orgStaff)[
            seedIndex % (hqStaff.length > 0 ? hqStaff.length : orgStaff.length)
        ];
        const client = orgClients[seedIndex % orgClients.length];

        // 25% de las citas llevan 2 servicios o cantidad x2 para reflejar carrito real
        const primaryService = orgServices[seedIndex % orgServices.length];
        const items: AppointmentServiceItem[] = [
            makeServiceItem(primaryService, seedIndex % 9 === 0 ? 2 : 1),
        ];
        if (seedIndex % 4 === 0 && orgServices.length > 1) {
            const extraService = orgServices[(seedIndex + 2) % orgServices.length];
            if (extraService.id !== primaryService.id) {
                items.push(makeServiceItem(extraService, 1));
            }
        }

        const durationMinutes = items.reduce(
            (acc, it) => acc + it.durationMinutes * it.quantity,
            0
        );
        const price = items.reduce((acc, it) => acc + it.price * it.quantity, 0);
        const finalPrice =
            Math.round(items.reduce((acc, it) => acc + it.finalPrice, 0) * 100) / 100;

        const createdDate = addDays(new Date(), Math.min(dayOffset - 2, -1)).toISOString();

        appointments.push({
            id: `${prefix}-apt-${String(counter++).padStart(3, "0")}`,
            idOrganization,
            idHeadquarter: hq.id,
            idClient: client.id,
            idStaff: staff.id,
            services: items,
            status,
            source: SOURCES[seedIndex % SOURCES.length],
            ...buildRelativeSlot(dayOffset, hour, minute, durationMinutes, omitEndAt),
            durationMinutes,
            price,
            discountPercent: 0,
            finalPrice,
            currency: "MXN",
            paymentStatus,
            amountPaid:
                paymentStatus === "paid"
                    ? finalPrice
                    : paymentStatus === "partial"
                        ? Math.round(finalPrice * 0.4 * 100) / 100
                        : 0,
            reminderSentAt:
                status === "confirmed" || status === "completed"
                    ? createdDate
                    : null,
            notes:
                omitEndAt
                    ? "Hora de término abierta según atención."
                    : seedIndex % 5 === 0
                        ? "Cliente confirmó puntualidad por mensaje."
                        : undefined,
            cancellationReason:
                status === "cancelled" ? "Cliente solicitó reagendar fecha" : undefined,
            cancelledAt: status === "cancelled" ? createdDate : null,
            createdByStaffId: staff.id,
            createdAt: createdDate,
            updatedAt: createdDate,
        });
    };

    // 1. Citas de HOY (sede principal y secundarias)
    for (let i = 0; i < todayCount; i++) {
        const status: StatusAppointment =
            i === 0 ? "completed" : i === 1 ? "in_progress" : i % 2 === 0 ? "confirmed" : "pending";
        const payment: PaymentStatusAppointment =
            status === "completed" ? "paid" : status === "in_progress" ? "partial" : "pending";
        // La mayoría en la sede principal (index 0) para que al iniciar sesión el dashboard se vea vivo
        const hqIndex = i < Math.ceil(todayCount * 0.7) ? 0 : i % orgHqs.length;
        pushAppointment(
            0,
            openHour + (i * 2) % 8,
            i % 2 === 0 ? 0 : 30,
            status,
            payment,
            hqIndex,
            i + 1,
            i === 2 // 1 cita de hoy con hora de fin opcional (sin endAt)
        );
    }

    // 2. Citas FUTURAS (+1 a +12 días)
    for (let i = 0; i < upcomingCount; i++) {
        const dayOffset = 1 + (i % 12);
        const status: StatusAppointment =
            i % 4 === 0 ? "pending" : i % 7 === 0 ? "rescheduled" : "confirmed";
        const payment: PaymentStatusAppointment =
            i % 3 === 0 ? "paid" : i % 5 === 0 ? "partial" : "pending";
        const hqIndex = i % 2 === 0 ? 0 : i % orgHqs.length;
        pushAppointment(
            dayOffset,
            openHour + ((i * 2) % 7),
            i % 2 === 0 ? 0 : 30,
            status,
            payment,
            hqIndex,
            i + 20
        );
    }

    // 3. Flujo HISTÓRICO de 6 meses (-1 a -180 días)
    for (let i = 0; i < totalHistorical; i++) {
        const dayOffset = -(1 + Math.floor((i * 179) / totalHistorical));
        const mod = i % 20;
        const status: StatusAppointment =
            mod === 18 ? "no_show" : mod === 19 || mod === 14 ? "cancelled" : "completed";
        const payment: PaymentStatusAppointment =
            status === "completed"
                ? i % 11 === 0
                    ? "partial"
                    : "paid"
                : status === "cancelled"
                    ? "refunded"
                    : "pending";
        // Pondera ~50% en sede principal y el resto distribuido entre las demás sedes activas
        const hqIndex = i % 2 === 0 ? 0 : (i % (orgHqs.length || 1));
        pushAppointment(
            dayOffset,
            openHour + (i % 8),
            i % 3 === 0 ? 0 : 30,
            status,
            payment,
            hqIndex,
            i + 50
        );
    }

    return appointments;
};

export const mockAppointments: Appointments[] = [
    ...generateOrgAppointments("dental", MOCK_ORGANIZATION_ID, 98, 6, 14, 9),
    ...generateOrgAppointments("hair", MOCK_ORGANIZATION_ID_2, 74, 5, 12, 10),
    ...generateOrgAppointments("tattoo", MOCK_ORGANIZATION_ID_3, 52, 4, 10, 11),
    ...generateOrgAppointments("optic", MOCK_ORGANIZATION_ID_4, 34, 3, 8, 10),
];

// ==========================================
// 6. HISTORIAL / EXPEDIENTE (client_history) — Derivado de citas completadas + seguimientos
// ==========================================
const HISTORY_IMAGES: Record<string, string[]> = {
    [MOCK_ORGANIZATION_ID]: [
        "https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=600&q=80",
        "https://images.unsplash.com/photo-1609840114035-3c981b782dfe?auto=format&fit=crop&w=600&q=80",
    ],
    [MOCK_ORGANIZATION_ID_2]: [
        "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=600&q=80",
        "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=600&q=80",
    ],
    [MOCK_ORGANIZATION_ID_3]: [
        "https://images.unsplash.com/photo-1598371839696-5c5bb00bdc28?auto=format&fit=crop&w=600&q=80",
        "https://images.unsplash.com/photo-1562962230-16e4623d36e6?auto=format&fit=crop&w=600&q=80",
    ],
    [MOCK_ORGANIZATION_ID_4]: [
        "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=600&q=80",
    ],
};

// Construye expedientes reales enlazados a las citas completadas de cada organización
const buildOrgHistory = (idOrganization: string, maxEntries: number): ClientHistory[] => {
    const completed = mockAppointments
        .filter((a) => a.idOrganization === idOrganization && a.status === "completed")
        .slice(0, maxEntries);

    const imgs = HISTORY_IMAGES[idOrganization] || [];

    return completed.map((apt, idx) => {
        const primary = apt.services[0];
        const hasRecommendation = idx < 6;
        const recommendedDate = hasRecommendation
            ? format(addDays(new Date(), 5 + idx * 7), "yyyy-MM-dd")
            : undefined;

        return {
            id: `${apt.id.split("-")[0]}-his-${String(idx + 1).padStart(3, "0")}`,
            idOrganization,
            idHeadquarter: apt.idHeadquarter,
            idClient: apt.idClient,
            idAppointment: apt.id,
            idStaff: apt.idStaff,
            idService: primary?.idService,
            title: primary ? primary.name : "Atención general",
            description:
                idx % 2 === 0
                    ? "Atención concluida satisfactoriamente. Se registraron observaciones y recomendaciones generales para el cliente."
                    : "Sesión realizada sin contratiempos. El cliente quedó satisfecho con el resultado.",
            notes:
                idx % 3 === 0
                    ? "Se sugiere enviar recordatorio previo a la próxima fecha recomendada."
                    : undefined,
            images: idx % 3 === 0 && imgs.length > 0 ? [imgs[idx % imgs.length]] : undefined,
            nextVisitRecommendation: recommendedDate,
            performedAt: apt.startAt,
            createdAt: apt.startAt,
            updatedAt: apt.updatedAt,
        };
    });
};

export const mockClientHistory: ClientHistory[] = [
    ...buildOrgHistory(MOCK_ORGANIZATION_ID, 40),
    ...buildOrgHistory(MOCK_ORGANIZATION_ID_2, 32),
    ...buildOrgHistory(MOCK_ORGANIZATION_ID_3, 24),
    ...buildOrgHistory(MOCK_ORGANIZATION_ID_4, 18),
];

// ==========================================
// 7. PAGOS Y REEMBOLSOS (payments) — Derivados de mockAppointments
// ==========================================
const PAYMENT_METHODS: PaymentMethod[] = ["card", "cash", "transfer"];

export const mockPayments: Payment[] = mockAppointments.flatMap<Payment>((apt, idx): Payment[] => {
    if (apt.finalPrice <= 0) return [];
    const method = PAYMENT_METHODS[idx % PAYMENT_METHODS.length];

    if (apt.paymentStatus === "paid") {
        return [
            {
                id: `pay-${apt.id}-1`,
                idOrganization: apt.idOrganization,
                idAppointment: apt.id,
                kind: "payment",
                method,
                amount: apt.finalPrice,
                currency: apt.currency || "MXN",
                reference: method !== "cash" ? `REF-${1000 + idx}` : undefined,
                paidAt: apt.startAt,
                receivedByStaffId: apt.idStaff,
                createdAt: apt.startAt,
            },
        ];
    }

    if (apt.paymentStatus === "partial") {
        const advance = Math.round(apt.finalPrice * 0.4 * 100) / 100;
        return [
            {
                id: `pay-${apt.id}-1`,
                idOrganization: apt.idOrganization,
                idAppointment: apt.id,
                kind: "payment",
                method,
                amount: advance > 0 ? advance : apt.finalPrice,
                currency: apt.currency || "MXN",
                notes: "Anticipo de reserva",
                paidAt: apt.createdAt,
                receivedByStaffId: apt.idStaff,
                createdAt: apt.createdAt,
            },
        ];
    }

    if (apt.paymentStatus === "refunded") {
        const deposit = Math.round(apt.finalPrice * 0.5 * 100) / 100;
        if (deposit <= 0) return [];
        return [
            {
                id: `pay-${apt.id}-1`,
                idOrganization: apt.idOrganization,
                idAppointment: apt.id,
                kind: "payment",
                method,
                amount: deposit,
                currency: apt.currency || "MXN",
                notes: "Anticipo inicial",
                paidAt: apt.createdAt,
                receivedByStaffId: apt.idStaff,
                createdAt: apt.createdAt,
            },
            {
                id: `pay-${apt.id}-2`,
                idOrganization: apt.idOrganization,
                idAppointment: apt.id,
                kind: "refund",
                method,
                amount: deposit,
                currency: apt.currency || "MXN",
                notes: "Reembolso por cancelación",
                paidAt: apt.cancelledAt || apt.updatedAt,
                receivedByStaffId: apt.idStaff,
                createdAt: apt.cancelledAt || apt.updatedAt,
            },
        ];
    }

    return [];
});
