import type { Days } from "@/types/systemTypes";

const months = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
];

export const getDateInfo = (
    value?: string,
    timeZone: string = 'America/Mexico_City'
) => {
    // Si llega solo fecha "YYYY-MM-DD" sin hora, evitamos que UTC 00:00 la recorra al día anterior
    const normalizedValue = value && /^\d{4}-\d{2}-\d{2}$/.test(value)
        ? `${value}T12:00:00`
        : value;

    const d = normalizedValue ? new Date(normalizedValue) : new Date();

    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        weekday: 'long',
    }).formatToParts(d);

    const getPart = (type: string) => parts.find((p) => p.type === type)?.value ?? '';

    const day = Number(getPart('day'));
    const month = Number(getPart('month'));
    const year = Number(getPart('year'));
    const dayOfWeek = getPart('weekday').toLowerCase() as Days;

    const dateShort = `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
    const dateLong = d.toLocaleDateString('es-MX', {
        timeZone,
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });

    return {
        iso: d.toISOString(),
        day,
        dayOfWeek,
        month,
        monthText: months[month - 1],
        year,
        dateShort,
        dateLong,
    };
};
