'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { generateDesignPDF } from '#/lib/pdf-generator';
import { data } from '#/app/_internal/_data';
import { applyDesignSnapshot } from '#/lib/project-serializer';
import { getDesignerProductStepHref } from '#/lib/designer-product-routes';
import { buildPdfQuoteFromProject } from '#/lib/design-quote';
import { PriceQuoteDisplay } from '#/components/quotes/PriceQuoteDisplay';

const EmailShareModal = dynamic(
  () => import('#/components/account/EmailShareModal'),
);

const currencyFormatter = new Intl.NumberFormat('en-AU', {
  style: 'currency',
  currency: 'AUD',
  maximumFractionDigits: 2,
});

const shareToFacebook = (url: string, title: string) => {
  window.open(
    `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(title)}`,
    '_blank',
    'width=600,height=400',
  );
};
const shareToTwitter = (url: string, title: string) => {
  window.open(
    `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent('Check out my memorial design: ' + title)}`,
    '_blank',
    'width=600,height=400',
  );
};
const shareToLinkedIn = (url: string) => {
  window.open(
    `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    '_blank',
    'width=600,height=400',
  );
};

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-AU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function buildDescription(project: any): string {
  const inscriptions = project.designState?.inscriptions || [];
  const texts = inscriptions.map((i: any) => i.text).filter(Boolean);
  return texts.length > 0
    ? texts.join(' • ').slice(0, 140)
    : 'Custom memorial design';
}

export default function DesignDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [project, setProject] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isLoadingEdit, setIsLoadingEdit] = useState(false);
  const [imagePreviewOpen, setImagePreviewOpen] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState('');
  const [shareDropdownOpen, setShareDropdownOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const shareDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(`/api/projects/${id}`)
      .then((res) => res.json())
      .then((body) => setProject(body.project ?? null))
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, [id]);

  // Lock body scroll for full-image overlay
  useEffect(() => {
    document.body.style.overflow = imagePreviewOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [imagePreviewOpen]);

  // Close share dropdown on outside click
  useEffect(() => {
    if (!shareDropdownOpen) return;
    const handler = (e: MouseEvent) => {
      if (
        shareDropdownRef.current &&
        !shareDropdownRef.current.contains(e.target as Node)
      ) {
        setShareDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [shareDropdownOpen]);

  if (isLoading) {
    return (
      <div className="day:bg-stone-100 day:text-gray-400 flex min-h-screen items-center justify-center bg-[#050301] text-white/60">
        Loading design…
      </div>
    );
  }

  if (!project) {
    return (
      <div className="day:bg-stone-100 day:text-gray-900 flex min-h-screen flex-col items-center justify-center gap-4 bg-[#050301] text-white">
        <p className="day:text-gray-500 text-white/60">Design not found.</p>
        <Link
          href="/my-account"
          className="text-[#D4A84F] underline hover:text-[#C49940]"
        >
          ← Back to Saved Designs
        </Link>
      </div>
    );
  }

  const createdDate = new Date(project.createdAt);
  const thumbnail =
    project.thumbnailPath || project.screenshotPath || '/screen.png';
  const fullScreenshot = project.screenshotPath || '/screen.png';
  const priceLabel = project.totalPriceCents
    ? `Estimated ${currencyFormatter.format(project.totalPriceCents / 100)}`
    : 'Price TBD';
  const productId = project.designState?.productId;
  const product = productId
    ? data.products.find((p: any) => p.id === productId)
    : null;
  const productName = (product as any)?.name || 'Custom memorial design';
  const priceQuote = buildPdfQuoteFromProject(project);

  const getShareAccess = async (): Promise<{
    url: string;
    accessCode?: string;
  }> => {
    try {
      const res = await fetch('/api/share/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: id }),
      });
      const body = await res.json();
      if (body.success && body.shareUrl) {
        return { url: body.shareUrl, accessCode: body.accessCode };
      }
    } catch {
      /* fall through */
    }
    return { url: window.location.origin + `/my-account/designs/${id}` };
  };

  const handleCopyShareLink = async () => {
    const { url, accessCode } = await getShareAccess();
    const clipboardText = accessCode
      ? `Review link: ${url}\nAccess code: ${accessCode}`
      : url;
    try {
      await navigator.clipboard.writeText(clipboardText);
      setCopyFeedback('Copied!');
    } catch {
      setCopyFeedback('Failed to copy');
    }
    setTimeout(() => setCopyFeedback(''), 2000);
    setShareDropdownOpen(false);
  };

  const handleShareSocial = async (
    platform: 'facebook' | 'twitter' | 'linkedin',
  ) => {
    const { url, accessCode } = await getShareAccess();
    const shareTitle = accessCode
      ? `${project.title} - access code ${accessCode}`
      : project.title;
    if (platform === 'facebook') shareToFacebook(url, shareTitle);
    else if (platform === 'twitter') shareToTwitter(url, shareTitle);
    else shareToLinkedIn(url);
    setShareDropdownOpen(false);
  };

  const handleExportPDF = async () => {
    try {
      await generateDesignPDF({
        title: project.title,
        screenshot: thumbnail,
        priceLabel,
        createdLabel: formatDate(createdDate),
        description: buildDescription(project),
        productName,
        quote: buildPdfQuoteFromProject(project),
      });
    } catch (err) {
      console.error('PDF export failed', err);
      alert('Failed to generate PDF. Please try again.');
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Delete "${project.title}"? This cannot be undone.`)) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/projects?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        router.push('/my-account');
      } else {
        throw new Error('Delete failed');
      }
    } catch {
      alert('Failed to delete. Please try again.');
      setIsDeleting(false);
    }
  };

  const handleEditDesign = async () => {
    setIsLoadingEdit(true);
    try {
      const res = await fetch(`/api/projects/${project.id}`);
      if (!res.ok) throw new Error('Failed to load project');
      const body = await res.json();
      const snapshot = {
        ...body.project.designState,
        metadata: {
          ...body.project.designState?.metadata,
          currentProjectId: body.project.id,
          currentProjectTitle: body.project.title,
        },
      };
      await applyDesignSnapshot(snapshot);
      router.push(
        getDesignerProductStepHref('select-size', snapshot.productId),
      );
    } catch {
      alert('Failed to load design. Please try again.');
      setIsLoadingEdit(false);
    }
  };

  return (
    <div className="day:bg-stone-100 day:text-gray-900 relative min-h-screen bg-[#050301] text-white">
      {/* Background gradient */}
      <div
        className="day:hidden pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(244,160,80,0.18),_transparent_45%),radial-gradient(circle_at_bottom,_rgba(88,144,255,0.18),_transparent_40%)]"
        aria-hidden
      />

      <div className="relative mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
        {/* Breadcrumb */}
        <nav className="day:text-gray-400 mb-6 flex items-center gap-2 text-sm text-white/50">
          <Link href="/my-account" className="transition hover:text-[#D4A84F]">
            My Account
          </Link>
          <span>/</span>
          <Link href="/my-account" className="transition hover:text-[#D4A84F]">
            Saved Designs
          </Link>
          <span>/</span>
          <span className="day:text-gray-700 max-w-[200px] truncate text-white/80">
            {project.title}
          </span>
        </nav>

        <div className="mb-4">
          <Link
            href="/my-account"
            className="day:text-gray-500 inline-flex items-center gap-1.5 text-sm text-white/50 transition hover:text-[#D4A84F]"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 19l-7-7 7-7"
              />
            </svg>
            Back to Design List
          </Link>
        </div>

        <div className="day:border-gray-200 day:bg-white day:shadow-md rounded-2xl border border-white/10 bg-[#0c0805]/85 px-4 pt-0 pb-6 shadow-[0_25px_65px_rgba(0,0,0,0.6)] backdrop-blur-2xl sm:rounded-[32px] sm:px-8 sm:pb-8">
          {/* Header — title left, price right */}
          <div className="day:border-gray-100 mb-[10px] border-b border-white/5 pb-[10px]">
            <div className="flex items-start justify-between gap-4 pb-[10px]">
              <h1 className="min-w-0 text-2xl leading-none font-semibold tracking-tight break-words">
                {project.title}
              </h1>
              <div className="shrink-0 text-right sm:pt-[30px]">
                <p className="text-2xl font-bold text-[#D4A84F]">
                  {priceLabel}
                </p>
                <p className="day:text-gray-400 mt-0.5 text-xs whitespace-nowrap text-white/40">
                  Created {formatDate(createdDate)}
                </p>
              </div>
            </div>

            {/* Preview and actions stack on mobile to avoid horizontal overflow. */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
              {/* Thumbnail */}
              <button
                onClick={() => setImagePreviewOpen(true)}
                className="group day:bg-gray-100 relative w-full max-w-sm self-center overflow-visible rounded-xl bg-black/40 sm:w-auto sm:max-w-[220px] sm:shrink-0"
              >
                <img
                  src={thumbnail}
                  alt={project.title}
                  className="aspect-[4/3] h-auto w-full rounded-xl object-cover transition group-hover:opacity-80 sm:w-auto sm:max-w-[220px]"
                />
                <div className="absolute inset-0 flex items-center justify-center opacity-0 transition group-hover:opacity-100">
                  <span className="rounded-full bg-black/70 px-3 py-1.5 text-xs text-white">
                    View full resolution
                  </span>
                </div>
              </button>

              <div className="flex w-full flex-1 flex-col gap-2 sm:self-stretch">
                {/* Primary actions */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    className="order-1 rounded-lg bg-[#D4A84F] px-4 py-3 text-sm font-semibold text-black transition hover:bg-[#C49940] disabled:opacity-50"
                    onClick={() =>
                      router.push(`/my-account/designs/${project.id}/buy`)
                    }
                  >
                    Buy Now
                    {priceLabel !== 'Price TBD' ? ` (${priceLabel})` : ''}
                  </button>
                  <button
                    type="button"
                    onClick={handleEditDesign}
                    disabled={isLoadingEdit}
                    className="day:border-gray-200 day:bg-gray-50 day:text-gray-700 day:hover:bg-gray-100 order-2 rounded-lg border border-white/20 bg-white/5 px-4 py-3 text-sm font-medium text-white transition hover:bg-white/10 disabled:opacity-50"
                  >
                    {isLoadingEdit ? 'Loading…' : 'Edit Design'}
                  </button>
                </div>

                {/* Secondary actions */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="relative" ref={shareDropdownRef}>
                    <button
                      type="button"
                      onClick={() => setShareDropdownOpen((o) => !o)}
                      className="day:border-gray-200 day:bg-gray-50 day:text-gray-700 day:hover:bg-gray-100 flex w-full items-center justify-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2 py-2.5 text-[11px] font-medium text-white transition hover:bg-white/20 sm:text-xs"
                    >
                      <svg
                        className="h-3.5 w-3.5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
                        />
                      </svg>
                      Share
                    </button>
                    {shareDropdownOpen && (
                      <div className="day:border-gray-200 day:bg-white absolute top-full right-0 z-50 mt-1 w-44 overflow-hidden rounded-xl border border-white/10 bg-[#1a1208] shadow-2xl">
                        <button
                          type="button"
                          onClick={handleCopyShareLink}
                          className="day:text-gray-700 day:hover:bg-gray-50 flex w-full items-center gap-2 px-4 py-2.5 text-left text-xs text-white transition hover:bg-white/10"
                        >
                          🔗 {copyFeedback || 'Copy Link'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShareDropdownOpen(false);
                            setShareModalOpen(true);
                          }}
                          className="day:text-gray-700 day:hover:bg-gray-50 flex w-full items-center gap-2 px-4 py-2.5 text-left text-xs text-white transition hover:bg-white/10"
                        >
                          ✉️ Email
                        </button>
                        <div className="day:border-gray-100 border-t border-white/10" />
                        <button
                          type="button"
                          onClick={() => handleShareSocial('facebook')}
                          className="day:text-gray-500 day:hover:bg-gray-50 w-full px-4 py-2.5 text-left text-xs text-white/60 transition hover:bg-white/10"
                        >
                          Facebook
                        </button>
                        <button
                          type="button"
                          onClick={() => handleShareSocial('twitter')}
                          className="day:text-gray-500 day:hover:bg-gray-50 w-full px-4 py-2.5 text-left text-xs text-white/60 transition hover:bg-white/10"
                        >
                          Twitter / X
                        </button>
                        <button
                          type="button"
                          onClick={() => handleShareSocial('linkedin')}
                          className="day:text-gray-500 day:hover:bg-gray-50 w-full px-4 py-2.5 text-left text-xs text-white/60 transition hover:bg-white/10"
                        >
                          LinkedIn
                        </button>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    className="day:border-gray-200 day:bg-gray-50 day:text-gray-700 day:hover:bg-gray-100 rounded-lg border border-white/20 bg-white/5 px-2 py-2.5 text-[11px] font-medium text-white transition hover:bg-white/10 sm:text-xs"
                    onClick={handleExportPDF}
                  >
                    Export PDF
                  </button>
                  <button
                    type="button"
                    className="day:text-red-600 day:hover:bg-red-50 rounded-lg border border-red-500/40 bg-red-500/10 px-2 py-2.5 text-[11px] font-medium text-red-400 transition hover:bg-red-500/20 disabled:opacity-50 sm:text-xs"
                    onClick={handleDelete}
                    disabled={isDeleting}
                  >
                    {isDeleting ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <Link
            href={`/my-account/designs/${id}/publish`}
            className="day:border-gray-200 day:hover:bg-gray-100 inline-flex min-h-11 items-center rounded-lg border border-white/20 px-4 text-sm font-medium hover:bg-white/10"
          >
            Publish to Creator profile
          </Link>

          {/* Price quote — auto-height iframe, no nested scroll */}
          <div>
            <p className="day:text-gray-400 mb-2 text-xs font-medium tracking-widest text-white/40 uppercase">
              Price Quote
            </p>
            <PriceQuoteDisplay quote={priceQuote} />
          </div>
        </div>
      </div>

      {/* Email share modal */}
      <EmailShareModal
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        projectId={id}
        projectTitle={project?.title}
        senderEmail={null}
        screenshotUrl={thumbnail}
      />

      {/* Full-resolution image overlay */}
      {imagePreviewOpen && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/95 p-4"
          onClick={() => setImagePreviewOpen(false)}
        >
          <button
            className="absolute top-4 right-4 rounded-lg bg-black/80 px-4 py-2 text-sm text-white transition hover:bg-black"
            onClick={() => setImagePreviewOpen(false)}
          >
            ✕ Close
          </button>
          <img
            src={fullScreenshot}
            alt={project.title}
            className="max-h-full max-w-full rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
