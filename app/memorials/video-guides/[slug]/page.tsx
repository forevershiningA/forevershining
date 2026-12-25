import { GuidePlayer } from '#/app/_ui/VideoGuides';
import guides from '#/app/_internal/video-guides.json';
import { SITE_URL } from '#/lib/site-url';
import Link from 'next/link';
import { notFound } from 'next/navigation';

type Props = { params: Promise<{ slug: string }> };
const base = '/memorials/video-guides';
export function generateStaticParams() {
  return guides.map(({ slug }) => ({ slug }));
}
async function resolveGuide({ params }: Props) {
  const { slug } = await params;
  return guides.find((g) => g.slug === slug) ?? notFound();
}
export async function generateMetadata(props: Props) {
  const g = await resolveGuide(props);
  return {
    title: g.title + ' | Video Guides',
    description: g.description,
    alternates: { canonical: SITE_URL + base + '/' + g.slug },
    openGraph: {
      title: g.title,
      description: g.description,
      images: [g.poster],
      url: SITE_URL + base + '/' + g.slug,
    },
  };
}
export default async function Page(props: Props) {
  const g = await resolveGuide(props);
  const structured = {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: g.title,
    description: g.description,
    thumbnailUrl: SITE_URL + g.poster,
    contentUrl: SITE_URL + g.src,
    duration: 'PT' + g.duration + 'S',
    transcript: g.transcript.join('\n'),
    url: SITE_URL + base + '/' + g.slug,
  };
  return (
    <div className="mx-auto max-w-4xl">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structured).replace(/</g, '\\u003c'),
        }}
      />
      <Link href={base} className="mb-6 inline-block text-sm hover:underline">
        ← All video guides
      </Link>
      <GuidePlayer guide={g} />
      <details className="mt-8 border-t border-current/20 pt-5">
        <summary className="cursor-pointer font-serif text-2xl">
          Video transcript
        </summary>
        <ol className="mt-4 list-decimal space-y-3 pl-5">
          {g.transcript.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ol>
      </details>
    </div>
  );
}
