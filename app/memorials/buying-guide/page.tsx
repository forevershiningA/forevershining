import MemorialGuide from '../_guide';
import { guideMetadata } from '#/lib/guide-seo';

const seo = {
  path: '/memorials/buying-guide',
  title: 'Memorial Buying Guide',
  description:
    'From checking cemetery rules to approving the inscription, follow the steps for choosing, ordering, and arranging delivery of a memorial.',
};
export const metadata = guideMetadata(seo);
export default function BuyingGuide() {
  return (
    <MemorialGuide
      seo={seo}
      image="/visuals/home-styles/4.webp"
      alt="Upright granite headstone with a personalized inscription"
      sections={[
        {
          title: 'Check cemetery rules',
          text: 'Ask the cemetery office about permitted styles, dimensions, materials, foundations, and installers. Confirm who must submit drawings or obtain permits. Check your quote for any help with these steps.',
        },
        {
          title: 'Design your memorial',
          text: 'Start with a template or choose a shape and material in the 3D designer. Add names, dates, a verse, and motifs. Where available, upload a portrait for laser etching or a ceramic photo. Review the estimate as you make changes.',
        },
        {
          title: 'Confirm your order',
          text: 'Review the written quote, delivery address, and installation arrangements. Ask for warranty coverage, exclusions, and transport costs in writing. Check the payment options at checkout before placing your order.',
        },
        {
          title: 'Approve the proof',
          text: 'After ordering, compare the digital proof with your original wording. Check every name, date, photo, and dimension. Ask for any corrections before giving final approval for production.',
        },
        {
          title: 'Plan for production',
          text: 'Ask for a manufacturing estimate for your chosen material and design. Production begins after proof approval. Allow extra time for revisions, freight, and any installation included in your quote.',
        },
        {
          title: 'Arrange delivery',
          text: 'Confirm the delivery point and who will unload and install the memorial. Heavy headstones may need freight delivery to a commercial address or local depot. Coordinate site access with the cemetery and installer.',
        },
      ]}
    />
  );
}
