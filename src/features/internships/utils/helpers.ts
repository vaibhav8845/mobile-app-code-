import { format, formatDistanceToNow, parseISO } from 'date-fns';

export const formatDate = (dateString: string, formatStr = 'MMM dd, yyyy'): string => {
  try {
    return format(parseISO(dateString), formatStr);
  } catch {
    return dateString;
  }
};

export const formatTimeAgo = (dateString: string): string => {
  try {
    return formatDistanceToNow(parseISO(dateString), { addSuffix: true });
  } catch {
    return dateString;
  }
};

export const formatCurrency = (amount: number, currency = 'INR'): string => {
  const symbols: Record<string, string> = { USD: '$', INR: '₹', EUR: '€', GBP: '£' };
  const symbol = symbols[currency] || '₹';
  return `${symbol}${amount.toLocaleString('en-IN')}`;
};

export const formatPhoneNumber = (phone: string): string => {
  const cleaned = phone.replace(/\D/g, '');
  const match = cleaned.match(/^(\d{0,3})(\d{0,3})(\d{0,4})$/);
  if (!match) return phone;
  const [, area, exchange, line] = match;
  if (!exchange) return area;
  if (!line) return `${area}-${exchange}`;
  return `${area}-${exchange}-${line}`;
};

export const truncateText = (text: string, length: number): string =>
  text.length <= length ? text : `${text.slice(0, length)}...`;

export const getInitials = (name: string): string =>
  name.split(' ').map((p) => p[0]).join('').toUpperCase().slice(0, 2);

export const isValidEmail = (email: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export const getPasswordStrength = (password: string): 'weak' | 'medium' | 'strong' => {
  if (password.length < 8) return 'weak';
  if (password.length < 12) return 'medium';
  if (/[A-Z]/.test(password) && /\d/.test(password) && /[@$!%*?&]/.test(password)) return 'strong';
  return 'medium';
};

export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number,
): ((...args: Parameters<T>) => void) => {
  let timeout: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

export const deepClone = <T>(obj: T): T => JSON.parse(JSON.stringify(obj));

export const getQueryParams = (url: string): Record<string, string> => {
  const queryString = url.split('?')[1];
  if (!queryString) return {};
  return queryString.split('&').reduce((acc, param) => {
    const [key, value] = param.split('=');
    acc[decodeURIComponent(key)] = decodeURIComponent(value);
    return acc;
  }, {} as Record<string, string>);
};
