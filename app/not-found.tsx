import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#050301] px-6">
      <div className="max-w-md text-center">
        <p className="mb-4 text-sm tracking-[0.4em] text-[#D4A84F] uppercase">
          404
        </p>
        <h1 className="mb-3 font-serif text-4xl text-white">Page not found</h1>
        <p className="mb-8 text-sm leading-relaxed text-white/50">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <div className="flex justify-center gap-3">
          <Link
            href="/my-account"
            className="rounded-lg bg-[#D4A84F] px-5 py-2.5 text-sm font-semibold text-[#1a0f05] transition-colors hover:bg-[#e8bc5e]"
          >
            My Account
          </Link>
          <Link
            href="/select-product"
            className="rounded-lg border border-white/20 px-5 py-2.5 text-sm text-white/70 transition-colors hover:border-white/40 hover:text-white"
          >
            Design Studio
          </Link>
        </div>
      </div>
    </div>
  );
}
