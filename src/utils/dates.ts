// const days = [
//     'domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'
// ];
const days = ['sunday', 'saturday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export const getDateInfo = (value?: string) => {
    // value es un tipo date 
    // Si date no existe, regresa el current, caso contrario, se transforma la fecha que se le envia-

    const d = value ? new Date(value) : new Date();

    const dateShort = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;

    const dateLong = d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })
        .replace(' de ', ' del ');

    return {
        iso: d.toISOString(), //"2026-12-02T01:09:31.528Z"
        day: d.getDate(), // 1
        dayOfWeek: days[d.getDay()], // 'martes'
        month: d.getMonth() + 1, // 12
        monthText: months[d.getMonth()], // 'diciembre
        year: d.getFullYear(), // 2026
        dateShort, // '01/12/2026'
        dateLong //"1 del diciembre de 2026"
    };
}