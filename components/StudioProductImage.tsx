import Image from 'next/image';
import { getProductCardImage } from '#/lib/product-card-image';
// Product silhouettes in a 400 × 300 viewBox.
const silhouettes: Record<string, string> = {
  'pediment-single':
    'M165.5 40.5 L171 36.5 219.5 23 268.5 38.5 268.5 46 264.5 50.5 262.5 50.5 262.5 154.5 267.5 155 267.5 196 277 196 277 206 241.5 272.5 112.5 268 112.5 256.5 123.5 243 123.5 219 166 169 166 158.5 171.5 152 171.5 48.5 165.5 48.5Z',
  '1': 'M87 52 L91 45 308 33 310 40 311 207 333 207 333 246 312 268 68 257 68 220 99 203 99 171Z M115 173 V203 L297 207 V175Z',
  '8': 'M151 40 C174 36 183 15 218 15 Q238 15 270 31 L259 195 278 198 278 233 247 276 114 258 114 219 136 202Z',
  '9': 'M68 43 L81 38 339 41 336 232 329 242 69 231Z',
  '22': 'M142 36 C163 33 178 14 210 14 S258 32 278 34 L283 38 280 211 294 213 294 250 275 273 116 263 116 223 137 211Z',
  '23': 'M96 60 Q96 54 103 54 C155 46 167 26 195 26 S244 47 294 55 L300 60 300 212 321 212 321 246 311 267 67 262 67 228 91 209 96 209Z',
  '34': 'M54 62 H346 V235 H54Z',
  '52': 'M78 50 H330 Q336 50 336 56 V235 Q336 242 329 242 L78 240 Q72 240 72 234 V56 Q72 50 78 50Z',
  '101':
    'M207 38 C227 40 225 16 265 16 S297 40 322 37 V121 L330 122 330 166 257 277 50 258 50 219 64 211 64 201 196 130 196 122 207 117Z',
  '135':
    'M199 49 C133 -9 64 60 66 105 C66 163 133 224 191 271 Q196 275 202 271 C258 228 333 155 333 100 C333 40 260 -10 199 49Z',
  '4': 'M97 77 C140 77 161 49 201 49 S264 76 305 77 L300 160 294 229 316 229 329 248 328 282 73 282 73 248 85 229 107 229 100 155Z',
  '124': 'M104 58 H296 L294 209 H320 L338 235 V269 H63 V235 L80 209 H105Z',
  '5': 'M46 56 H354 L355 238 H45Z',
  '32': 'M74 59 H331 L361 228 358 238 H42 L38 228Z',
  '100':
    'M115 49 C135 49 134 36 160 36 S176 47 198 48 V84 Q225 86 216 110 L208 109 V117 L325 201 323 246 162 278 101 153 V124 L109 123 107 114 96 114 Q90 88 116 87Z',
  '2350':
    'M161 236 C141 216 127 182 127 145 C127 87 160 39 200 39 S273 87 273 145 C273 182 259 216 239 236 Q278 240 277 253 V263 C264 283 137 283 123 263 V253 Q122 240 163 236Z',
};

function productMask(id: string) {
  const outline = silhouettes[id];
  if (!outline) return;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><path fill-rule="evenodd" d="${outline}"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") center / contain no-repeat`;
}

export default function StudioProductImage({
  id,
  fallback,
  alt,
  sizes,
  priority,
}: {
  id: string;
  fallback: string;
  alt: string;
  sizes: string;
  priority?: boolean;
}) {
  const src = getProductCardImage(id);
  const mask = productMask(id);
  const motion =
    'transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100';
  const transparent = id === 'twin-chapel';
  if (!mask && !transparent)
    return (
      <Image
        src={src ?? fallback}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className={`${src || fallback.startsWith('/images/template-previews/') || fallback.startsWith('/visuals/') ? 'object-cover' : 'object-contain p-4'} ${motion}`}
      />
    );
  return (
    <div className="[container-type:size] absolute inset-0 flex items-center justify-center">
      <div
        className={`relative aspect-[4/3] w-[min(100%,133.333cqh)] overflow-hidden ${motion}`}
        style={{
          background:
            'url(/visuals/designer-studio-cyclorama-warm-stone.webp) center / 125% 104%',
        }}
      >
        <div className="absolute inset-0 drop-shadow-[3px_5px_4px_rgba(47,30,14,0.36)]">
          <Image
            src={src ?? fallback}
            alt={alt}
            fill
            sizes={sizes}
            priority={priority}
            className={transparent ? 'object-contain p-4' : 'object-contain'}
            style={{ mask }}
          />
        </div>
      </div>
    </div>
  );
}
