import MonumentFinish from '../_ui/MonumentFinish';
import { getArchitecturalPrices } from '#/lib/server/product-pricing';

export const metadata = { title: 'Pediment & Twin Pillars – Select Finish' };
export const revalidate = 900;

export default async function Page() {
  return (
    <MonumentFinish
      modelId="pediment-single"
      prices={await getArchitecturalPrices()}
    />
  );
}
