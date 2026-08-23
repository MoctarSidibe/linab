import { revalidatePath } from "next/cache"

// Called by every backoffice mutation that affects public data
// (matches, scores, box scores, player stats) so the public site
// republishes instantly instead of waiting for the ISR window.
export function revalidatePublicPages() {
  for (const path of ["/", "/calendrier", "/classement", "/stats"]) {
    revalidatePath(path)
  }
}
