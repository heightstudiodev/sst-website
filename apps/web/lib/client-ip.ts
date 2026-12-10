import 'server-only';
import { headers } from 'next/headers';

// IP du visiteur, telle que la voit le serveur Next. Comme c'est Next (et pas le
// navigateur) qui appelle l'API, on la transmet pour que l'API limite les essais
// par visiteur. x-forwarded-for peut contenir « client, proxy1, proxy2 » : le
// visiteur est le premier.
export async function getClientIp(): Promise<string | undefined> {
  const h = await headers();
  const forwarded = h.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || h.get('x-real-ip')?.trim() || undefined;
}