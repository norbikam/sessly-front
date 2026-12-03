import { serviceAccusative, serviceWord } from './plural';

export type CartLine = {
  count: number;
  minutes: number;
};

export function cartCheckoutLabel(line: CartLine, locale = 'pl'): string {
  const word = serviceAccusative(line.count, locale);
  return `Umów ${line.count} ${word} · ${line.minutes} min`;
}

export function bookedServicesLabel(count: number, locale = 'pl'): string {
  return `${count} ${serviceWord(count, locale)}`;
}
