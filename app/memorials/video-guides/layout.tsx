import HomeFooter from '#/app/_ui/HomeFooter';
import MemorialPublicHeader from '#/components/MemorialPublicHeader';
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main-content" className="sr-only focus:not-sr-only">
        Skip to main content
      </a>
      <MemorialPublicHeader compact activeType="guide" />
      <main
        id="main-content"
        className="day:bg-[#f8f6f0] day:text-[#1d1a17] bg-[#12100e] text-white"
      >
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          {children}
        </div>
      </main>
      <HomeFooter />
    </>
  );
}
