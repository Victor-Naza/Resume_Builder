const formatter = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });

const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ["year", 365 * 24 * 60 * 60],
  ["month", 30 * 24 * 60 * 60],
  ["week", 7 * 24 * 60 * 60],
  ["day", 24 * 60 * 60],
  ["hour", 60 * 60],
  ["minute", 60]
];

/** "agora mesmo", "há 5 minutos", "ontem", "há 3 semanas"... */
export const formatRelativeTime = (value: string | Date, now: Date = new Date()): string => {
  const seconds = Math.round((new Date(value).getTime() - now.getTime()) / 1000);
  if (Math.abs(seconds) < 45) {
    return "agora mesmo";
  }

  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size || unit === "minute") {
      return formatter.format(Math.round(seconds / size), unit);
    }
  }

  return formatter.format(seconds, "second");
};

export const formatFullDate = (value: string | Date): string =>
  new Date(value).toLocaleString("pt-BR", { dateStyle: "long", timeStyle: "short" });
