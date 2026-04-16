function getEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env variable: ${name}`);
  }
  return value;
}

export function getRequiredEnv(name: string): string {
  return getEnv(name);
}

export const env = {
  trackingApiKey: process.env.TRACKING_API_KEY ?? "",
  allowedOrigins: (process.env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  ipHashSalt: process.env.IP_HASH_SALT ?? "portfolio-tracker-default-salt",
};
