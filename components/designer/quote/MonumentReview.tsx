import { useHeadstoneStore } from '#/lib/headstone-store';
import { getDesignerProductStepHref } from '#/lib/designer-product-routes';
import Link from 'next/link';

export default function MonumentReview({ close }: { close?: () => void }) {
  const twin = useHeadstoneStore((s) => s.construction?.id === 'twin-gable');
  const size = useHeadstoneStore((s) => s.construction?.dimensionsMm);
  const id = useHeadstoneStore((s) => s.productId);
  if (!size || !id) return null;
  const { width, length, height } = size;
  const params = new URLSearchParams({
    project: twin ? 'twin-gable' : 'pediment',
    style: id,
    width: String(width),
    length: String(length),
    height: String(height),
  });
  return (
    <section className="day:bg-[#f7f4ee] day:text-[#211d18] mx-auto max-w-xl rounded-xl bg-[#161412] p-6 text-white">
      <h2 id="check-price-dialog-title" className="font-serif text-2xl">
        Individual quote
      </h2>
      <p className="mt-4">
        {twin ? 'Twin Gable' : 'Pediment & Twin Pillars'} ·{' '}
        {id === '100' ? 'Laser-Etched' : 'Traditional'}
      </p>
      <p>
        {width} × {length} × {height} mm
      </p>
      <p className="my-4 text-sm">
        Our team will review the stonework and additions before confirming a
        price. The enquiry includes the style and dimensions. Attach a
        screenshot or add a saved design link to show your details.
      </p>
      <Link
        onClick={close}
        className="inline-block rounded-lg bg-[#c49a45] px-4 py-3 text-black"
        href={'/contact?' + params + '#cemetery-review'}
      >
        Request a quote
      </Link>
      {close ? (
        <button className="p-3" onClick={close}>
          Close
        </button>
      ) : (
        <Link
          className="p-3"
          href={getDesignerProductStepHref('design-menu', id)}
        >
          Back to design
        </Link>
      )}
    </section>
  );
}
