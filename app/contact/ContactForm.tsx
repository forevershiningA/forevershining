'use client';

import { projectMessage } from '#/lib/custom-monument';
import { cemeteries } from '#/lib/cemetery-check';
import { useEffect, useState } from 'react';
import {
  CheckCircleIcon,
  PaperAirplaneIcon,
} from '@heroicons/react/24/outline';

const MEMORIAL_TYPES = [
  'Granite Headstone',
  'Cast Bronze Plaque',
  'Traditional Engraved Plaque',
  'Full Monument',
  'Cremation Urn',
  'Pet Memorial',
  'Custom Architectural Memorial',
  'Other / General Enquiry',
];

const PRODUCT_TO_MEMORIAL_TYPE: Record<string, string> = {
  '1': MEMORIAL_TYPES[0],
  '4': MEMORIAL_TYPES[0],
  '22': MEMORIAL_TYPES[0],
  '23': MEMORIAL_TYPES[0],
  '124': MEMORIAL_TYPES[0],
  '5': MEMORIAL_TYPES[1],
  '30': MEMORIAL_TYPES[2],
  '32': MEMORIAL_TYPES[2],
  '34': MEMORIAL_TYPES[2],
  '52': MEMORIAL_TYPES[2],
  '100': MEMORIAL_TYPES[3],
  '101': MEMORIAL_TYPES[3],
  '103': MEMORIAL_TYPES[3],
  '8': MEMORIAL_TYPES[5],
  '9': MEMORIAL_TYPES[5],
  '135': MEMORIAL_TYPES[5],
};

export default function ContactForm() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    memorialType: 'Not sure yet',
    cemetery: '',
    message: '',
  });

  const [hasFile, setHasFile] = useState(false);
  const [attachmentFailed, setAttachmentFailed] = useState(false);
  const [status, setStatus] = useState<
    'idle' | 'submitting' | 'success' | 'error'
  >('idle');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const customMessage = projectMessage(params);
    if (customMessage) {
      setFormData((previous) => ({
        ...previous,
        memorialType: MEMORIAL_TYPES[6],
        message: previous.message || customMessage,
      }));
      return;
    }
    if (window.location.hash !== '#cemetery-review') return;
    const product = params.get('product');
    const cemetery = cemeteries.find((c) => c.id === params.get('cemetery'));
    const cemeteryName = params.get('cemeteryName')?.trim();
    const size = cemetery?.sizes.find(
      (s) => s.presetId === params.get('preset'),
    );
    const values = ['width', 'height', 'depth'].map((key) => params.get(key));
    const hasDimensions = values
      .slice(0, 2)
      .every((v) => v && /^\d{1,5}$/.test(v));
    const dimensions = hasDimensions
      ? values.filter((v) => v && /^\d{1,5}$/.test(v)).join(' × ')
      : '';
    const resolvedCemetery = cemetery
      ? cemetery.name + ', ' + cemetery.location
      : cemeteryName || '';

    setFormData((previous) => ({
      ...previous,
      memorialType: product
        ? (PRODUCT_TO_MEMORIAL_TYPE[product] ?? MEMORIAL_TYPES[7])
        : previous.memorialType,
      cemetery: previous.cemetery || resolvedCemetery,
      message:
        previous.message ||
        [
          'Please check the requirements for my plot.',
          size?.label,
          dimensions ? 'Current dimensions: ' + dimensions + ' mm' : '',
          'Plot / section: ',
        ]
          .filter(Boolean)
          .join('\n'),
    }));
  }, []);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus('submitting');
    setErrorMessage('');

    const formattedMessage = [
      formData.memorialType ? `Memorial Type: ${formData.memorialType}` : null,
      formData.cemetery ? `Cemetery/Location: ${formData.cemetery}` : null,
      '',
      formData.message,
    ]
      .filter((line) => line !== null)
      .join('\n');

    try {
      const body = new FormData(e.currentTarget);
      body.set('message', formattedMessage);
      const file = body.get('attachment');
      if (file instanceof File && file.size > 3 * 1024 * 1024) {
        throw new Error(
          'Please choose a file under 3 MB or remove the attachment.',
        );
      }
      const res = await fetch('/api/enquiries', { method: 'POST', body });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to submit your enquiry.');
      }

      const result = await res.json();
      setAttachmentFailed(Boolean(result.attachmentFailed));
      setHasFile(false);
      setStatus('success');
      setFormData({
        name: '',
        email: '',
        phone: '',
        memorialType: 'Not sure yet',
        cemetery: '',
        message: '',
      });
    } catch (err: unknown) {
      setStatus('error');
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'An error occurred while sending your enquiry.',
      );
    }
  };

  if (status === 'success') {
    return (
      <div
        role="status"
        className="day:border-[#c5d8ba] day:bg-[#f3f9f0] day:text-[#284920] rounded-sm border border-emerald-500/30 bg-emerald-950/20 p-8 text-center text-emerald-200"
      >
        <CheckCircleIcon className="mx-auto size-12 text-emerald-500" />
        <h3 className="day:text-[#1e3e16] mt-4 font-serif text-2xl font-light text-white">
          Thank you for reaching out
        </h3>
        <p className="day:text-[#385e2e] mx-auto mt-2 max-w-md text-sm leading-relaxed text-emerald-200/90">
          Your enquiry has been received. Our memorial specialist will review
          your details and contact you within one business day.
        </p>
        {attachmentFailed && (
          <p className="mt-4">
            We saved your message, but couldn’t deliver your file. Please email
            it to{' '}
            <a className="underline" href="mailto:admin@forevershining.com.au">
              admin@forevershining.com.au
            </a>
            .
          </p>
        )}
        <button
          type="button"
          onClick={() => setStatus('idle')}
          className="day:border-[#9ec08f] day:hover:bg-[#e4f1de] day:text-[#284920] mt-6 inline-flex items-center justify-center rounded-sm border border-emerald-500/40 px-5 py-2.5 text-xs font-semibold tracking-wider text-emerald-300 uppercase transition-colors hover:bg-emerald-500/10"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="min-w-0 space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="name"
            className="day:text-[#5c544a] mb-1.5 block text-sm font-medium text-[#e2dacf]"
          >
            Your name{' '}
            <span className="day:text-[#815f22] text-[#cfac6c]">*</span>
          </label>
          <input
            type="text"
            id="name"
            name="name"
            required
            value={formData.name}
            onChange={handleChange}
            placeholder="e.g. Sarah Jenkins"
            className="day:border-[#dcd5c9] day:bg-[#fbf9f5] day:text-[#1d1a17] day:focus:border-[#8a651f] day:placeholder:text-[#756c62] w-full rounded-sm border border-white/15 bg-white/5 p-3 text-base text-white transition-colors placeholder:text-white/60 focus:border-[#cfac6c] focus:ring-1 focus:ring-[#cfac6c] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="email"
            className="day:text-[#5c544a] mb-1.5 block text-sm font-medium text-[#e2dacf]"
          >
            Email address{' '}
            <span className="day:text-[#815f22] text-[#cfac6c]">*</span>
          </label>
          <input
            type="email"
            id="email"
            name="email"
            required
            value={formData.email}
            onChange={handleChange}
            placeholder="sarah@example.com"
            className="day:border-[#dcd5c9] day:bg-[#fbf9f5] day:text-[#1d1a17] day:focus:border-[#8a651f] day:placeholder:text-[#756c62] w-full rounded-sm border border-white/15 bg-white/5 p-3 text-base text-white transition-colors placeholder:text-white/60 focus:border-[#cfac6c] focus:ring-1 focus:ring-[#cfac6c] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="phone"
            className="day:text-[#5c544a] mb-1.5 block text-sm font-medium text-[#e2dacf]"
          >
            Phone number{' '}
            <span className="text-xs font-normal opacity-80">(optional)</span>
          </label>
          <input
            type="tel"
            id="phone"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            placeholder="(+1) 555 123 4567"
            className="day:border-[#dcd5c9] day:bg-[#fbf9f5] day:text-[#1d1a17] day:focus:border-[#8a651f] day:placeholder:text-[#756c62] w-full rounded-sm border border-white/15 bg-white/5 p-3 text-base text-white transition-colors placeholder:text-white/60 focus:border-[#cfac6c] focus:ring-1 focus:ring-[#cfac6c] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="memorialType"
            className="day:text-[#5c544a] mb-1.5 block text-sm font-medium text-[#e2dacf]"
          >
            What are you interested in?
          </label>
          <select
            id="memorialType"
            name="memorialType"
            value={formData.memorialType}
            onChange={handleChange}
            className="day:border-[#dcd5c9] day:bg-[#fbf9f5] day:text-[#1d1a17] day:focus:border-[#8a651f] w-full rounded-sm border border-white/15 bg-[#171614] p-3 text-base text-white transition-colors focus:border-[#cfac6c] focus:ring-1 focus:ring-[#cfac6c] focus:outline-none"
          >
            <option>Not sure yet</option>
            {MEMORIAL_TYPES.map((type) => (
              <option
                key={type}
                value={type}
                className="day:bg-white day:text-[#1d1a17] bg-[#141311] text-white"
              >
                {type}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label
          htmlFor="cemetery"
          className="day:text-[#5c544a] mb-1.5 block text-sm font-medium text-[#e2dacf]"
        >
          Cemetery name and location{' '}
          <span className="text-xs font-normal opacity-80">(optional)</span>
        </label>
        <input
          type="text"
          id="cemetery"
          name="cemetery"
          value={formData.cemetery}
          onChange={handleChange}
          placeholder="e.g. Karrakatta Cemetery, Perth"
          className="day:border-[#dcd5c9] day:bg-[#fbf9f5] day:text-[#1d1a17] day:focus:border-[#8a651f] day:placeholder:text-[#756c62] w-full rounded-sm border border-white/15 bg-white/5 p-3 text-base text-white transition-colors placeholder:text-white/60 focus:border-[#cfac6c] focus:ring-1 focus:ring-[#cfac6c] focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="message"
          className="day:text-[#5c544a] mb-1.5 block text-sm font-medium text-[#e2dacf]"
        >
          Your message{' '}
          <span className="day:text-[#815f22] text-[#cfac6c]">*</span>
        </label>
        <textarea
          id="message"
          name="message"
          required
          rows={4}
          value={formData.message}
          onChange={handleChange}
          placeholder="Ask about pricing, designs, inscriptions or cemetery requirements."
          className="day:border-[#dcd5c9] day:bg-[#fbf9f5] day:text-[#1d1a17] day:focus:border-[#8a651f] day:placeholder:text-[#756c62] w-full rounded-sm border border-white/15 bg-white/5 p-3 text-base text-white transition-colors placeholder:text-white/60 focus:border-[#cfac6c] focus:ring-1 focus:ring-[#cfac6c] focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="attachment" className="block text-sm font-medium">
          Photo, sketch or cemetery document (optional)
        </label>
        <p id="file-help" className="my-1 text-sm opacity-80">
          One JPG, PNG or PDF up to 3 MB.
        </p>
        <input
          id="attachment"
          onChange={(e) => setHasFile(Boolean(e.target.files?.length))}
          type="file"
          name="attachment"
          aria-describedby="file-help"
          accept="image/jpeg,image/png,application/pdf"
          className="w-full max-w-full min-w-0 text-sm file:mr-3 file:cursor-pointer file:rounded-sm file:border file:border-current file:px-3 file:py-2"
        />
        {hasFile && (
          <button
            type="button"
            className="mt-2 text-sm underline"
            onClick={(e) => {
              const field =
                e.currentTarget.form?.elements.namedItem('attachment');
              if (field instanceof HTMLInputElement) field.value = '';
              setHasFile(false);
              setStatus('idle');
            }}
          >
            Remove file
          </button>
        )}
      </div>
      {status === 'error' && (
        <div
          role="alert"
          className="day:text-red-900 day:bg-red-50 rounded-sm border border-red-500/30 bg-red-950/30 p-4 text-sm text-red-300"
        >
          {errorMessage ||
            'Failed to send your message. Please try again or call us directly.'}
        </div>
      )}
      <button
        type="submit"
        disabled={status === 'submitting'}
        className="day:bg-[#1d1a17] day:text-white day:hover:bg-[#3a332c] flex w-full items-center justify-center gap-2 rounded-sm bg-[#cfac6c] py-3.5 text-sm font-semibold text-[#17120a] shadow-sm transition-all hover:bg-[#e4c988] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {status === 'submitting' ? (
          <span>Sending…</span>
        ) : (
          <>
            <PaperAirplaneIcon className="size-4 -rotate-45" />
            <span>Send message</span>
          </>
        )}
      </button>

      <p className="day:text-[#756c62] text-center text-sm text-[#a89d8d]">
        We’ll use your contact details to respond to your enquiry.
      </p>
    </form>
  );
}
