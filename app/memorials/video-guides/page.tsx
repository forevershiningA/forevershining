import VideoGuides from '#/app/_ui/VideoGuides';
import guides from '#/app/_internal/video-guides.json';
import { SITE_URL } from '#/lib/site-url';
import Link from 'next/link';
export const metadata = {
  title: 'Memorial Design Video Guides',
  description:
    'Watch short videos on choosing granite, placing inscriptions, adding portraits and decorating a headstone in 3D.',
  alternates: { canonical: SITE_URL + '/memorials/video-guides' },
};
export default function Page() {
  return (
    <>
      <Link href="/memorials" className="text-sm hover:underline">
        ← Memorials
      </Link>
      <h1 className="mt-6 font-serif text-4xl sm:text-5xl">
        Memorial Design Video Guides
      </h1>
      <p className="mt-3 mb-7 max-w-2xl">
        Watch a short demonstration, then try the same step in the 3D designer.
      </p>
      <VideoGuides
        guides={guides.map(({ transcript: _transcript, ...guide }) => guide)}
      />
    </>
  );
}
