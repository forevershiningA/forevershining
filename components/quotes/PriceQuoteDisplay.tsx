import type { PDFQuote } from '#/lib/design-quote';

const fmt = (amount: number, currency: string) =>
  new Intl.NumberFormat('en-AU', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amount);

export function PriceQuoteDisplay({ quote }: { quote: PDFQuote }) {
  const {
    authority,
    currency,
    items,
    additions,
    motifs,
    inscriptions,
    subtotal,
    tax,
    total,
    note,
  } = quote;
  const isEstimate = authority === 'estimate';

  return (
    <div className="day:border-gray-200 day:bg-gray-50 day:text-gray-900 space-y-4 rounded-xl border border-white/10 bg-white/5 p-5 text-sm text-white">
      <div className="day:bg-amber-50 rounded-lg border-l-2 border-[#D4A84F] bg-white/[0.04] px-3 py-2">
        <p className="day:text-gray-900 font-semibold text-white">
          {isEstimate ? 'Estimated pricing' : 'Confirmed order pricing'}
        </p>
        {note && (
          <p className="day:text-gray-600 mt-0.5 text-xs text-white/60">
            {note}
          </p>
        )}
      </div>
      {/* Line items */}
      <table className="w-full">
        <thead>
          <tr className="day:border-gray-200 day:text-gray-400 border-b border-white/10 text-xs tracking-widest text-white/40 uppercase">
            <th className="pb-2 text-left font-medium">Item</th>
            <th className="pb-2 text-center font-medium">Qty</th>
            <th className="pb-2 text-right font-medium">Amount</th>
          </tr>
        </thead>
        <tbody className="day:divide-gray-100 divide-y divide-white/5">
          {items.map((item) => (
            <tr key={item.label}>
              <td className="py-2">{item.label}</td>
              <td className="day:text-gray-500 py-2 text-center text-white/60">
                {item.quantity}
              </td>
              <td className="py-2 text-right">{fmt(item.amount, currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Keep the tax calculation adjacent to the line-item amounts. */}
      <div className="day:border-gray-200 space-y-1 border-t border-white/10 pt-3">
        <div className="day:text-gray-500 flex justify-between text-white/60">
          <span>{isEstimate ? 'Estimated subtotal' : 'Subtotal'}</span>
          <span>{fmt(subtotal, currency)}</span>
        </div>
        <div className="day:text-gray-500 flex justify-between text-white/60">
          <span>{isEstimate ? 'Estimated tax (GST 10%)' : 'GST (10%)'}</span>
          <span>{fmt(tax, currency)}</span>
        </div>
        <div className="flex justify-between text-base font-semibold text-[#D4A84F]">
          <span>{isEstimate ? 'Estimated total' : 'Confirmed total'}</span>
          <span>{fmt(total, currency)}</span>
        </div>
      </div>

      {/* Motifs */}
      {motifs.length > 0 && (
        <div>
          <p className="day:text-gray-400 mb-2 text-xs tracking-widest text-white/45 uppercase">
            Motifs
          </p>
          <div className="space-y-2">
            {motifs.map((m) => (
              <div
                key={m.id}
                className="day:border-gray-200 day:bg-white flex items-center justify-between gap-3 rounded-lg border border-white/5 bg-white/[0.03] px-3 py-2"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {m.thumbnail && (
                    <span className="day:bg-gray-100 flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-white/10 p-1.5">
                      <img
                        src={m.thumbnail}
                        alt={m.name}
                        className="day:invert-0 h-full w-full object-contain opacity-95 invert"
                      />
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="day:text-gray-900 truncate text-sm font-semibold text-white/90">
                      {m.name}
                    </p>
                    <p className="day:text-gray-500 text-xs text-white/55">
                      {m.detailLabel}: {m.colorName} · {m.heightMm}mm
                    </p>
                  </div>
                </div>
                <span className="day:text-gray-900 shrink-0 text-sm font-semibold text-white/90">
                  {fmt(m.amount, currency)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Inscriptions */}
      {inscriptions.length > 0 && (
        <div>
          <p className="day:text-gray-400 mb-1.5 text-xs tracking-widest text-white/40 uppercase">
            Inscriptions
          </p>
          <div className="space-y-1">
            {inscriptions.map((ins) => (
              <div
                key={ins.id}
                className="flex items-start justify-between gap-2"
              >
                <div>
                  <span className="day:text-gray-700 text-white/80 italic">
                    "{ins.text}"
                  </span>
                  <span className="day:text-gray-400 ml-2 text-white/40">
                    {ins.font} · {ins.sizeMm}mm · {ins.colorName}
                  </span>
                </div>
                <span className="shrink-0">{fmt(ins.amount, currency)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Additions */}
      {additions.length > 0 && (
        <div>
          <p className="day:text-gray-400 mb-1.5 text-xs tracking-widest text-white/40 uppercase">
            Additions
          </p>
          <div className="space-y-1">
            {additions.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2">
                  {a.thumbnail && (
                    <img
                      src={a.thumbnail}
                      alt={a.name}
                      className="h-6 w-6 object-contain opacity-80"
                    />
                  )}
                  <span className="day:text-gray-700 text-white/80">
                    {a.name}
                  </span>
                </div>
                <span>{fmt(a.amount, currency)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
