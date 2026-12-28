export function isNightTime(now: Date, sunrise?: string, sunset?: string): boolean {
  if (!sunrise || !sunset) return false
  const sunriseTime = new Date(sunrise).getTime()
  const sunsetTime = new Date(sunset).getTime()
  if (!Number.isFinite(sunriseTime) || !Number.isFinite(sunsetTime)) return false
  return now.getTime() < sunriseTime || now.getTime() >= sunsetTime
}
