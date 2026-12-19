import Image from 'next/image';
import Link from 'next/link';

export default function SidebarBrand() {
  return (
    <Link
      href="/"
      className="block w-full max-w-[200px] transition-opacity hover:opacity-80"
    >
      <Image
        src="/ico/forever-transparent-logo-bw.png"
        alt="Forever Shining"
        width={400}
        height={246}
        className="h-auto w-full"
        priority
      />
    </Link>
  );
}
