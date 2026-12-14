import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  cemeteryRegions,
  cemeteryRequirementsPath,
} from '#/lib/cemetery-requirements';
export default async function CemeteryRequirementsPage() {
  const saved = (await cookies()).get('guide-country')?.value;
  const region = cemeteryRegions.find((r) => r.id === saved);
  redirect(cemeteryRequirementsPath + '/' + (region?.id ?? 'usa'));
}
