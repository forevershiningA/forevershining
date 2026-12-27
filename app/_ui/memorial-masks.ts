// Silhouettes in a 400 × 300 viewBox, matching the original 4:3 studio shots.
// Keep the catalogue photos intact for their other uses.
const outlines: Record<string, string> = {
  'heart.webp':
    'M204 55C151 21 81 79 145 156Q143 167 122 169V212H117L91 227V253L298 268L306 249V223L289 220V170Q269 171 262 157C324 88 273 15 204 55Z',
  'bronze-plaque-doves.webp': 'M51 54L351 53L350 247L51 236Z',
  'serpentine-bronze.webp':
    'M110 62C150 62 160 42 198 42S250 59 293 60L292 217L310 218V248L305 268L84 253V225L110 209H112Z',
  'engraved-plaque-bronze.webp': 'M71 59L345 59L337 246L77 227Z',
  'butterfly.webp':
    'M209 93Q257 27 296 44Q301 47 294 70Q287 74 282 103Q281 116 272 118Q279 126 279 141L290 150L289 221L313 223V250L308 272L92 258V229L121 212H131V149L142 138Q142 123 151 118Q139 116 138 104L133 80L126 72L123 53C124 34 170 46 206 93Z',
  'laser-plaque.webp': 'M71 59L345 58L337 246L77 226Z',
  'pentagon.webp':
    'M198 35Q202 32 208 36L297 124L298 128L271 220L314 222L313 247L309 272L85 258V229L116 212L140 213L116 130Q116 126 120 123Z',
  'colour-plaque.webp': 'M42 48L363 47L351 265L49 242Z',
  'cross.webp':
    'M185 29L216 28L220 30V62H252V93H220Q220 123 255 132V219L266 220V238L280 239V255L272 275L116 265V245L135 231L142 232V219L150 214H152L151 132Q185 126 185 93H154V63H185Z',
  'heart-urn.webp':
    'M198 65C150 4 83 55 93 118Q100 163 158 221C122 224 87 229 90 243V251C96 281 303 284 309 252V246Q310 230 236 223Q311 152 304 93C299 40 245 14 198 65Z',
};

export function memorialMask(src: string) {
  const outline = outlines[src.slice(src.lastIndexOf('/') + 1)];
  if (!outline) return undefined;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" preserveAspectRatio="none"><path d="${outline}"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
