import type { MetadataRoute } from "next"

const BASE_URL = process.env.NEXTAUTH_URL ?? "http://localhost:3000"

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  return ["", "/calendrier", "/classement", "/stats"].map((path) => ({
    url: `${BASE_URL}${path}`,
    lastModified: now,
    changeFrequency: "daily" as const,
    priority: path === "" ? 1 : 0.8,
  }))
}
