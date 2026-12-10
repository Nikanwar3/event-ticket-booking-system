export const formatDateTime = (iso: string): string =>
  new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

export const formatCurrency = (amount: number): string =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(amount);

export const isPast = (iso: string): boolean => new Date(iso).getTime() <= Date.now();

export const CATEGORY_STYLES: Record<string, string> = {
  concert: 'bg-fuchsia-100 text-fuchsia-700',
  conference: 'bg-blue-100 text-blue-700',
  sports: 'bg-emerald-100 text-emerald-700',
  theatre: 'bg-amber-100 text-amber-700',
};
