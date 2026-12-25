import Link from 'next/link';
import { homeFaqItems } from '#/app/_internal/home-content';

export default function HomeFooterSections() {
  return (
    <>
      {/* FAQ SECTION */}
      <section
        id="faq"
        aria-labelledby="home-faq-heading"
        className="day:border-[#e2dad0] day:bg-[#f8f6f0] relative scroll-mt-24 border-t border-white/10 bg-[#0d0c0b] py-10 lg:py-14"
      >
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2
              id="home-faq-heading"
              className="day:text-[#1d1a17] mt-2 font-serif text-3xl font-normal text-white sm:text-4xl lg:text-5xl"
            >
              Questions About Designing a Memorial
            </h2>
          </div>

          <div className="mt-6 space-y-2">
            {homeFaqItems.map((item) => (
              <details
                key={item.question}
                className="group day:border-[#e4ddd2] day:bg-white overflow-hidden rounded-sm border border-white/10 bg-[#141311] transition-colors"
              >
                <summary className="day:hover:bg-[#fbf9f5] day:text-[#1d1a17] flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 text-left font-serif text-lg font-medium text-white transition-colors focus-visible:outline-2 focus-visible:outline-[#cfac6c] sm:text-xl [&::-webkit-details-marker]:hidden">
                  <span>{item.question}</span>
                  <span className="day:text-[#74551d] ml-2 text-xl font-light text-[#cfac6c] transition-transform duration-200 group-open:rotate-45">
                    +
                  </span>
                </summary>
                <div className="day:border-[#eee7dc] border-t border-white/10 px-5 pt-3 pb-5">
                  <p className="day:text-[#625a51] text-base leading-relaxed text-white/70">
                    {item.answer}
                  </p>
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CONSULTATION CTA BANNER */}
      <section className="bg-[#25211c] text-white">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-5 px-5 py-8 text-center md:flex-row md:text-left">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl">
              Would you prefer to speak with someone?
            </h2>
            <p className="mt-2 text-[#e2dad0]">
              Our consultants can help you choose a memorial and check cemetery
              requirements.
            </p>
          </div>
          <Link
            href="/contact"
            prefetch={false}
            className="shrink-0 rounded-sm bg-[#cfac6c] px-6 py-3 text-sm font-semibold text-[#181611] hover:bg-[#e2c688]"
          >
            Contact a consultant
          </Link>
        </div>
      </section>
    </>
  );
}
