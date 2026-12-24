// Formats a Unix time in the city's own time zone: shift by the city's offset, then read it as UTC
export function formatCityTime(dt: number, timezone: number, options: Intl.DateTimeFormatOptions): string {
    return new Date((dt + timezone) * 1000).toLocaleString([], { ...options, timeZone: "UTC" });
}
