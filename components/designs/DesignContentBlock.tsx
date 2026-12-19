'use client';

import DesignContentSections from './DesignContentSections';
import type { SavedDesignMetadata } from '#/lib/saved-designs-data';
import {
  getRelatedDesigns,
  getDesignsByCategory,
} from '#/lib/saved-designs-data';
import { isHiddenDesign } from '#/lib/design-hidden';
import {
  getRegionFromMlDir,
  LOCALIZED_CONTENT,
  formatDimensionRange,
} from '#/lib/localization';

const BRONZE_PLAQUE_FINISH = 'Clear lacquer seal over natural aluminium';
const BRONZE_PLAQUE_FINISH_DESCRIPTION =
  'To finish, the whole plaque is sealed with a high quality clear lacquer that helps preserve the bright natural color of the aluminum.';

function formatList(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

interface DesignContentBlockProps {
  design: SavedDesignMetadata;
  categoryTitle: string;
  simplifiedProductName: string;
  shapeName: string | null;
  productType: 'headstone' | 'plaque' | 'monument';
  productSlug: string;
}

export default function DesignContentBlock({
  design,
  categoryTitle,
  simplifiedProductName,
  shapeName,
  productType,
  productSlug,
}: DesignContentBlockProps) {
  // Get region and localized content
  const region = getRegionFromMlDir(design.mlDir);
  const locale = LOCALIZED_CONTENT[region];
  const isBronzePlaqueDesign =
    productSlug === 'bronze-plaque' ||
    design.productSlug === 'bronze-plaque' ||
    design.productId === '5';

  // Generate a unique intro from structured traits instead of raw inscription text.
  // Raw inscriptions often contain personal names and dates, so keep marketing copy privacy-safe.
  const generateIntro = () => {
    const shape = shapeName ? `${shapeName.toLowerCase()} ` : '';
    const material = simplifiedProductName.toLowerCase();
    const finish = isBronzePlaqueDesign
      ? 'clear lacquer sealed'
      : material.includes('laser')
        ? 'laser-etched'
        : material.includes('traditional')
          ? 'traditional engraved'
          : 'laser-etched';
    const motifDesc =
      design.motifNames.length > 0
        ? ` with ${formatList(design.motifNames.slice(0, 3))} motif${design.motifNames.length > 1 ? 's' : ''}`
        : '';
    const textAreaDesc =
      design.inscriptionCount <= 2
        ? 'a concise name, date and short message'
        : design.inscriptionCount <= 5
          ? 'names, dates and a short verse'
          : 'multiple names, dates and a longer tribute';
    const photoDesc = design.hasPhoto
      ? ' It also includes a photo area that can be replaced or removed.'
      : '';

    return `This ${shape}${categoryTitle.toLowerCase()} ${productType} uses a ${finish} ${material} layout${motifDesc}. It is best suited to ${textAreaDesc}, with room to adjust the wording, typefaces, motif placement and overall balance before you request a proof.${photoDesc}`;
  };

  // Generate design notes
  const generateDesignNotes = () => {
    const hasMotifs = design.hasMotifs;
    const hasPhoto = design.hasPhoto;
    const inscriptionCount = design.inscriptionCount;

    const verseLength =
      inscriptionCount <= 2
        ? 'short to medium'
        : inscriptionCount <= 4
          ? 'medium length'
          : 'multiple short';

    const fontGuidance = simplifiedProductName.toLowerCase().includes('laser')
      ? 'This laser-etched design offers exceptional detail, making it ideal for script fonts like Chopin, Edwardian, or elegant serif fonts like Times New Roman and Garamond.'
      : 'Traditional engraving works best with bold, clear fonts such as Arial, Helvetica, or strong serif options like Georgia for optimal readability.';

    const motifGuidance = hasMotifs
      ? `This design includes ${formatList(design.motifNames)} motif${design.motifNames.length > 1 ? 's' : ''}. Keep motifs close to the visual edges or above and below the main text so the inscription stays easy to read.`
      : 'Motifs can be added to enhance this design. Popular choices include flowers, crosses, doves, or butterflies, typically placed in corner positions or as header elements.';

    const photoGuidance = hasPhoto
      ? 'Photo placement is included in this design. For best results, use high-resolution portrait photos (minimum 300 DPI) with good contrast.'
      : productType === 'headstone'
        ? 'Photo placement can be added to this design, typically positioned in the upper section or corner area.'
        : '';

    return { verseLength, fontGuidance, motifGuidance, photoGuidance };
  };

  // Generate specifications with localized units
  const generateSpecs = () => {
    const material = simplifiedProductName.toLowerCase();

    const specs: Record<string, string> = {};

    // Material
    specs['Material'] = material.includes('granite')
      ? 'Black Granite'
      : material.includes('bronze')
        ? 'Bronze'
        : material.includes('stainless')
          ? 'Stainless Steel'
          : 'Black Granite';

    // Finish
    specs['Finish'] = isBronzePlaqueDesign
      ? BRONZE_PLAQUE_FINISH
      : material.includes('laser')
        ? 'Laser-etched'
        : material.includes('traditional')
          ? 'Traditional hand-engraved'
          : 'Laser-etched';

    // Dimensions (localized)
    if (productType === 'headstone') {
      if (locale.unitSystem === 'metric') {
        specs['Standard Sizes'] =
          '600mm × 450mm × 75mm, 750mm × 600mm × 100mm, 900mm × 600mm × 100mm';
        specs['Thickness'] = formatDimensionRange(75, 100, region);
      } else {
        specs['Standard Sizes'] =
          '24" × 18" × 3", 30" × 24" × 4", 36" × 24" × 4"';
        specs['Thickness'] = '3" to 4"';
      }
    } else if (productType === 'plaque') {
      if (locale.unitSystem === 'metric') {
        specs['Standard Sizes'] = '300mm × 200mm, 400mm × 300mm, 500mm × 400mm';
        specs['Thickness'] = formatDimensionRange(12, 25, region);
      } else {
        specs['Standard Sizes'] = '12" × 8", 16" × 12", 20" × 16"';
        specs['Thickness'] = '0.5" to 1"';
      }
    } else {
      if (locale.unitSystem === 'metric') {
        specs['Standard Sizes'] =
          '1200mm × 900mm × 150mm, 1500mm × 1050mm × 200mm';
        specs['Thickness'] = formatDimensionRange(150, 200, region);
      } else {
        specs['Standard Sizes'] = '48" × 36" × 6", 60" × 42" × 8"';
        specs['Thickness'] = '6" to 8"';
      }
    }

    // Edge finish
    const isBronze = material.includes('bronze');
    const isStainless = material.includes('stainless');
    const isGranite =
      material.includes('granite') || (!isBronze && !isStainless);
    if (isGranite) {
      specs['Edge'] = 'Polished or pitched edge';
    } else if (isBronze) {
      specs['Edge'] = 'Smooth cast edge';
    } else {
      specs['Edge'] = 'Brushed or polished edge';
    }

    // Other specs
    specs['Warranty'] = '30-year manufacturer warranty';
    specs['Lead Time'] = '2-3 weeks (standard), 1 week (express available)';
    specs['Installation'] = 'Professional installation recommended';
    specs['Customization'] = 'Inscriptions, motifs, photos, and border options';

    return specs;
  };

  // Generate compliance notes without implying one regional market.
  const generateComplianceNote = () => {
    return {
      title: 'Cemetery Requirements',
      content: `This ${productType} design can be adapted to meet local cemetery or churchyard requirements. Regulations vary by location and cemetery, including permitted materials, dimensions, inscription rules, foundations, and installation procedures. We recommend confirming the requirements with your cemetery administration before finalizing your order. Delivery and installation options are confirmed with your quote based on the memorial type and destination.`,
    };
  };

  // Generate care and longevity content
  const generateCareContent = () => {
    const material = simplifiedProductName.toLowerCase();
    const isBronze = material.includes('bronze');
    const isStainless = material.includes('stainless');
    const isGranite =
      material.includes('granite') || (!isBronze && !isStainless);
    const finish = material.includes('laser')
      ? 'laser-etched'
      : 'traditional engraved';

    if (isGranite) {
      return {
        title: 'Care & Longevity: Why Granite Lasts',
        content: `${finish.charAt(0).toUpperCase() + finish.slice(1)} granite memorials are renowned for their exceptional durability and longevity. Granite is one of the hardest natural stones, with a Mohs hardness rating of 6-7, making it highly resistant to weathering, erosion, and environmental damage. ${finish === 'laser-etched' ? 'Laser etching penetrates deep into the granite surface (typically 0.5-1mm), creating permanent markings that will not fade or wear away. The laser removes the polished surface layer, exposing the lighter granite beneath, which creates a lasting contrast that remains legible for centuries.' : 'Traditional hand engraving cuts deep into the granite, creating permanent inscriptions that resist weathering and remain clearly legible for generations.'} With minimal maintenance—typically just an annual gentle wash with water and a soft brush—your granite memorial will maintain its appearance for over 100 years. The natural density of granite prevents moisture absorption, eliminating issues with freeze-thaw damage common in softer materials.`,
      };
    } else if (isBronze) {
      return {
        title: 'Care & Longevity: Bronze Excellence',
        content: isBronzePlaqueDesign
          ? `${BRONZE_PLAQUE_FINISH_DESCRIPTION} Regular cleaning with a soft cloth and mild soap helps maintain the plaque finish, and professional refinishing services are available if the lacquered surface needs renewal over time.`
          : `Bronze memorials develop a beautiful natural patina over time while maintaining their structural integrity for centuries. Bronze is an incredibly durable alloy that resists corrosion and weathering. Regular cleaning with a soft cloth and mild soap helps maintain the bronze finish. The natural oxidation process creates a protective layer that actually enhances longevity. Professional refinishing services are available to restore the original luster if desired. With proper care, bronze memorials can last 200+ years while maintaining excellent legibility and visual appeal.`,
      };
    } else {
      return {
        title: 'Care & Longevity: Stainless Steel Durability',
        content: `Stainless steel memorials offer modern aesthetics combined with exceptional weather resistance. The chromium content in stainless steel creates a passive oxide layer that protects against corrosion and staining. Regular cleaning with water and a microfiber cloth keeps the surface pristine. Stainless steel maintains its appearance in all weather conditions and is particularly suitable for coastal environments where salt air can damage other materials. Expected lifespan exceeds 50+ years with minimal maintenance required.`,
      };
    }
  };

  const designNotes = generateDesignNotes();
  const specs = generateSpecs();
  const compliance = generateComplianceNote();
  const care = generateCareContent();

  // Generate FAQ based on design characteristics
  const generateFAQ = () => {
    const material = simplifiedProductName.toLowerCase();
    const isLaser = material.includes('laser');
    const isBronze = material.includes('bronze');
    const shape = shapeName || 'standard';
    const leadTimeText = `Standard production time is ${isBronze ? '3-4 weeks' : '2-3 weeks'}, with express service available where available.`;

    const faqs = [
      {
        question: `What inscription length fits on the ${categoryTitle} ${shape !== 'standard' ? `(${shape})` : ''}?`,
        answer: `This ${categoryTitle.toLowerCase()} design accommodates ${design.inscriptionCount <= 2 ? 'short to medium' : design.inscriptionCount <= 4 ? 'medium length' : 'multiple'} inscriptions comfortably. You can add names, dates, verses, and personal messages. The design tool provides real-time preview so you can see exactly how your text will appear. We recommend keeping individual lines to 30-40 characters for optimal readability.`,
      },
      {
        question: `Can I change fonts and motifs on this design?`,
        answer: `Absolutely! This design is fully ${locale.spellings.customise}able. You can choose from 10+ professional fonts suitable for memorials, adjust text sizes, and select from over 5,000 motifs including religious symbols, flora, fauna, and custom imagery. ${design.hasMotifs ? 'This design already includes motifs which you can keep, replace, or remove.' : 'You can easily add motifs to personalize your memorial.'} All changes are made through our interactive design tool with instant preview.`,
      },
      {
        question: `How long does ${isLaser ? 'laser-etched black granite' : isBronze ? 'bronze' : material.includes('stainless') ? 'stainless steel' : 'traditional engraved granite'} last outdoors?`,
        answer: isLaser
          ? 'Laser-etched black granite memorials are exceptionally durable with an expected lifespan exceeding 100-200 years. The laser etching penetrates 0.5-1mm deep into the granite surface, creating permanent markings that resist weathering, fading, and environmental damage. Granite has a Mohs hardness rating of 6-7, making it highly resistant to erosion. With minimal maintenance (annual gentle wash), your memorial will maintain its appearance for generations.'
          : isBronze
            ? 'Bronze memorials can last 200+ years when properly maintained. Bronze naturally develops a protective patina over time that actually enhances longevity. The cast bronze construction is highly resistant to corrosion and weathering. Regular cleaning with mild soap maintains the finish, and professional refinishing services can restore original luster if desired.'
            : !material.includes('stainless')
              ? 'Traditional engraved granite memorials are exceptionally durable with an expected lifespan of 100+ years. Deep engraving cuts permanently into natural granite (Mohs hardness 6-7), resisting weathering, freeze-thaw cycles, and erosion. An annual gentle wash with water and a soft brush is all that is needed to keep the stone legible for generations.'
              : `${simplifiedProductName} memorials are built for lasting durability in outdoor conditions. With proper care and maintenance, expect a lifespan of 50+ years. The materials are selected specifically for weather resistance and longevity in cemetery environments.`,
      },
      {
        question: "What's the typical lead time and delivery process?",
        answer: `${leadTimeText} After you finalize your design online, we provide detailed proofs for your approval before manufacturing begins. Delivery and installation options are confirmed with your quote based on the memorial type and destination. We'll keep you updated throughout the entire process.`,
      },
    ];

    return faqs;
  };

  const faq = generateFAQ();

  // Get related designs for internal linking
  const relatedDesigns = getRelatedDesigns(design, 6).filter(
    (d) => !isHiddenDesign(d.id),
  );
  const sameCategoryDesigns = getDesignsByCategory(design.category)
    .filter((d) => d.id !== design.id && !isHiddenDesign(d.id))
    .slice(0, 4);

  return (
    <DesignContentSections
      intro={generateIntro()}
      designNotes={{
        ...designNotes,
        inscriptionGuidance: (
          <>
            This design works best with{' '}
            <strong>{designNotes.verseLength}</strong> inscriptions.
          </>
        ),
      }}
      specs={specs}
      compliance={compliance}
      care={care}
      faq={faq}
      relatedDesigns={relatedDesigns}
      sameCategoryDesigns={sameCategoryDesigns}
      categoryTitle={categoryTitle}
      categoryHref={`/designs/${productSlug}/${design.category}`}
      showCatalogTagline
    />
  );
}
