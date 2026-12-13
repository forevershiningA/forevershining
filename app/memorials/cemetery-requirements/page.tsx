import { redirect } from 'next/navigation';
import { cemeteryRequirementsPath } from '#/lib/cemetery-requirements';

export default function CemeteryRequirementsPage() {
  redirect(cemeteryRequirementsPath + '/usa');
}
