import MonumentFinish from '../_ui/MonumentFinish';
import { getArchitecturalPrices } from '#/lib/server/product-pricing';

export const metadata = { title: 'Twin Chapel – Select Finish' };
export const revalidate = 900;

export default async function Page() {
  return (
    <MonumentFinish
      modelId="twin-gable"
      prices={await getArchitecturalPrices()}
    />
  );
}
