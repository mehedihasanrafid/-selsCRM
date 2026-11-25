export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function normalizeBDPhone(value: string): string {
  const input = value.trim();
  if (!/^[+\d\s().-]*$/.test(input)) return input;
  let phone = input.replace(/[\s().-]/g, '');
  if (phone.startsWith('00880')) phone = `+${phone.slice(2)}`;
  else if (phone.startsWith('880')) phone = `+${phone}`;
  else if (phone.startsWith('0')) phone = `+880${phone.slice(1)}`;
  else if (/^1\d{9}$/.test(phone)) phone = `+880${phone}`;
  return phone;
}

export function isBDPhone(value: string): boolean {
  return /^\+880(?:1\d{9}|[2-9]\d{7,9})$/.test(normalizeBDPhone(value));
}

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
