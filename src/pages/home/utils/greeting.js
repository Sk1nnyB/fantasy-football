/** "morning", "afternoon" or "evening" for the given time. */
export function getGreeting(now = new Date()) {
  const hour = now.getHours();
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}
