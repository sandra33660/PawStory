export const formatDateFR = (value) => {
  if (!value) return '';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value + 'T12:00:00') : new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
};
export const toSupabaseDate = (date) => {
  const d = typeof date === 'string' ? new Date(date + 'T12:00:00') : date;
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
};
export const localDate = (str) => str ? new Date(str + 'T12:00:00') : new Date();
