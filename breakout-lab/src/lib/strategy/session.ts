/** CME equity/FX/energy date in America/Chicago. Daily stop resets on this date change. */
export function sessionDateChicago(iso: string): string {
  const date = new Date(iso);
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return fmt.format(date);
}
