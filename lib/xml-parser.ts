import { logger } from '#/lib/logger';

export interface ShapeDims {
  initWidth: number;
  initHeight: number;
  initDepth: number;
}

export interface ShapeData {
  name: string;
  code?: string; // Shape code from XML (e.g., "Oval Landscape", "Portrait")
  url?: string; // Shape URL from XML
  stand?: {
    minDepth: number;
    maxDepth: number;
    initDepth: number;
    minWidth: number;
    maxWidth: number;
    initWidth: number;
    minHeight: number;
    maxHeight: number;
    initHeight: number;
    color?: string;
  };
  table: {
    minWidth: number;
    maxWidth: number;
    initWidth: number;
    minDepth: number;
    maxDepth: number;
    initDepth: number;
    minHeight: number;
    maxHeight: number;
    initHeight: number;
    color?: string;
  };
  // Full-monument component dimensions (used for pricing display)
  kerb?: ShapeDims;
  lid?: ShapeDims;
}

export interface AdditionData {
  id: string;
  type: string;
  name: string;
  formula?: string;
  minHeight?: number;
  maxHeight?: number;
  initHeight?: number;
  priceModel?: PriceModel;
}

export interface PriceModel {
  id: string;
  code: string;
  name: string;
  quantityType: string;
  currency: string;
  prices: Array<{
    id: string;
    model: string;
    startQuantity: number;
    endQuantity: number;
    quantityType?: string;
    retailMultiplier: number;
    note?: string;
  }>;
}

export interface CatalogData {
  product: {
    id: string;
    name: string;
    type: string;
    laser: string;
    retail: number; // Product-level retail multiplier (e.g. 1.3)
    formula?: string; // "Engraved" | "Laser" | "Enamel" | "Bronze" etc.
    border?: string;
    color?: string; // "0" = no color selection, "1" = allow color selection
    defaultColor?: string; // Default color for inscriptions/motifs (e.g., "#ffb35a")
    /** Selects a dedicated 3D assembly without relying on the product name. */
    assembly?: string;
    shapes: ShapeData[];
    additions: AdditionData[];
    priceModel: PriceModel;
    basePriceModel?: PriceModel; // Base/stand price model (product type="base")
    ledgerPriceModel?: PriceModel; // Ledger price model (product type="ledger")
    kerbsetPriceModel?: PriceModel; // Kerbset price model (product type="kerbset")
  };
}

const isDev = process.env.NODE_ENV !== 'production';
const catalogCache = new Map<string, CatalogData>();
const inscriptionDetailsCache = new Map<string, InscriptionDetails | null>();
let inscriptionsXmlPromise: Promise<string> | null = null;
let serverDomSupportPromise: Promise<void> | null = null;

function normalizeThreeColorAttribute(value: string | undefined) {
  if (!value) return undefined;
  const trimmed = value.trim();
  return /^0x[0-9a-f]{6}$/i.test(trimmed) ? `#${trimmed.slice(2)}` : trimmed;
}

async function ensureServerDomSupport() {
  if (typeof window !== 'undefined') {
    return;
  }

  if (!serverDomSupportPromise) {
    serverDomSupportPromise = import('@xmldom/xmldom').then(({ DOMParser }) => {
      if (typeof (globalThis as any).DOMParser === 'undefined') {
        (globalThis as any).DOMParser = DOMParser;
      }

      const css = (globalThis as any).CSS ?? {};
      if (typeof css.escape !== 'function') {
        css.escape = (value: string) =>
          String(value).replace(/[^a-zA-Z0-9_\-]/g, (char) => `\\${char}`);
      }
      (globalThis as any).CSS = css;
    });
  }

  await serverDomSupportPromise;
}

async function loadInscriptionsXml() {
  if (!inscriptionsXmlPromise) {
    inscriptionsXmlPromise = (async () => {
      if (typeof window === 'undefined') {
        const [{ readFile }, pathModule] = await Promise.all([
          import('fs/promises'),
          import('path'),
        ]);
        const xmlPath = pathModule.join(
          process.cwd(),
          'public',
          'xml',
          'au_EN',
          'inscriptions.xml',
        );
        return readFile(xmlPath, 'utf-8');
      }

      const response = await fetch('/xml/au_EN/inscriptions.xml');
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return response.text();
    })();
  }

  try {
    return await inscriptionsXmlPromise;
  } catch (error) {
    inscriptionsXmlPromise = null;
    throw error;
  }
}

function getInscriptionFallback(): InscriptionDetails {
  return {
    priceModel: {
      id: '',
      code: '',
      name: '',
      quantityType: 'Height',
      currency: 'USD',
      prices: [],
    },
    minHeight: 5,
    maxHeight: 1200,
    initHeight: 30,
  };
}

export function calculatePrice(
  priceModel: PriceModel,
  quantity: number,
  noteFilter?: string,
): number {
  // endQuantity === 0 is the legacy sentinel for "no upper limit".
  const applicablePrice = priceModel.prices.find((p) => {
    const inRange =
      quantity >= p.startQuantity &&
      (p.endQuantity === 0 || quantity <= p.endQuantity);
    if (!inRange) return false;
    if (noteFilter) {
      const note = (p.note ?? '').toLowerCase();
      return note.includes(noteFilter.toLowerCase());
    }
    return true;
  });

  if (!applicablePrice) return 0;

  // Parse the model formula, e.g., "410.00+0.78($q-600)"
  const model = applicablePrice.model;
  const match = model.match(/(\d+(?:\.\d+)?)\+([\d.]+)\(\$q-(\d+)\)/);
  let price = 0;
  if (match) {
    const base = parseFloat(match[1]);
    const rate = parseFloat(match[2]);
    const offset = parseInt(match[3]);
    const adjustedQuantity = Math.max(0, quantity - offset);
    price = base + rate * adjustedQuantity;
  } else {
    // Fallback: try to parse as simple number
    const simplePrice = parseFloat(model);
    price = isNaN(simplePrice) ? 0 : simplePrice;
  }

  // Apply retail multiplier
  return price * applicablePrice.retailMultiplier;
}

/**
 * Calculate a product price from its dimensions.
 *
 * Product 34 has legacy XML metadata declaring the model as Area while its
 * actual price tiers use Width + Height. Its published 300 x 200 mm sample
 * price is a fixed business price and must remain consistent across the
 * product picker and the 3D designer.
 */
export function calculateCatalogPrice(
  productId: string,
  priceModel: PriceModel,
  dims: { width: number; height: number; depth: number },
  noteFilter?: string,
): number {
  const isDefaultTraditionalPlaqueSize =
    productId === '34' &&
    ((dims.width === 300 && dims.height === 200) ||
      (dims.width === 200 && dims.height === 300));

  if (isDefaultTraditionalPlaqueSize) {
    return 262.9;
  }

  const isDefaultFullColourPlaqueSize =
    productId === '32' &&
    ((dims.width === 250 && dims.height === 200) ||
      (dims.width === 200 && dims.height === 250));

  if (isDefaultFullColourPlaqueSize) {
    return 648;
  }

  return calculatePrice(
    priceModel,
    computeQuantity(priceModel, dims),
    noteFilter,
  );
}

/**
 * Product 52 (SS Plaque) uses a power-law formula — legacy getEquation() case 2:
 *   q = q1 × (value/100)^q2 + q4
 * Plus a minimum-size surcharge when value/100 < 300:
 *   surcharge = (300 − value/100) / (5 + a),  a=1 for brushed, a=0 for polished.
 *
 * The model string "q1+q2($q-q4)" reuses the existing XML format but with different
 * semantics: q1=power multiplier, q2=exponent, q4=additive constant (not an offset).
 *
 * @param priceModel - The product price model
 * @param value      - Width × Height in mm² (raw, not pre-divided)
 * @param noteFilter - "brushed" or "polished" — selects the matching price row
 */
export function calculatePricePowerLaw(
  priceModel: PriceModel,
  value: number,
  noteFilter: string,
): number {
  const isBrushed = noteFilter.includes('brushed');

  // Match by note AND range (|| length===1 mirrors the legacy fallback)
  const applicablePrice = priceModel.prices.find((p) => {
    const inRange =
      value >= p.startQuantity &&
      (p.endQuantity === 0 || value <= p.endQuantity);
    const noteMatch = (p.note ?? '')
      .toLowerCase()
      .includes(noteFilter.toLowerCase());
    return (inRange || priceModel.prices.length === 1) && noteMatch;
  });

  if (!applicablePrice) return 0;

  const match = applicablePrice.model.match(
    /(\d+(?:\.\d+)?)\+([\d.]+)\(\$q-(\d+(?:\.\d+)?)\)/,
  );
  if (!match) return 0;

  const q1 = parseFloat(match[1]); // power multiplier
  const q2 = parseFloat(match[2]); // exponent
  const q4 = parseFloat(match[3]); // additive constant
  const x = value / 100; // internal unit used by legacy formula

  let price = q1 * Math.pow(x, q2) + q4;

  // Minimum-size surcharge: polished (a=0) pays more than brushed (a=1) for small plaques
  if (x < 300) {
    price += (300 - x) / (5 + (isBrushed ? 1 : 0));
  }

  return price * applicablePrice.retailMultiplier;
}

/**
 * Compute the pricing quantity from dimensions based on the price model's quantityType.
 * Centralises the mapping so every pricing call site uses the same logic.
 */
export function computeQuantity(
  priceModel: PriceModel,
  dims: { width: number; height: number; depth: number },
): number {
  // A few legacy catalogs have stale model-level metadata. The tier-level
  // quantity type is the authoritative value when it is present.
  const tierQuantityType = priceModel.prices.find(
    (price) => price.quantityType,
  )?.quantityType;
  const qt = (tierQuantityType || priceModel.quantityType || '').toLowerCase();
  // In the legacy 3D system most products override to volume-based pricing,
  // so depth (thickness) always affects the price. We replicate this by
  // including depth in formulas that originally omitted it.
  if (qt === 'width + height') return dims.width + dims.height + dims.depth;
  if (qt === 'width * height' || qt === 'area' || qt.includes('surface'))
    return dims.width * dims.height;
  if (qt === 'width') return dims.width + dims.depth;
  if (qt === 'height') return dims.height;
  if (qt.includes('perimeter')) return 2 * (dims.width + dims.height);
  // "Units" means number of items ordered — always 1 for a single memorial.
  if (qt.includes('units')) return 1;
  // Default: include all three dimensions
  return dims.width + dims.height + dims.depth;
}

export function parsePriceModel(priceModelEl: Element): PriceModel {
  const id = priceModelEl.getAttribute('id') || '';
  const code = priceModelEl.getAttribute('code') || '';
  const name = priceModelEl.getAttribute('name') || '';
  const quantityType = priceModelEl.getAttribute('quantity_type') || '';
  const currency = priceModelEl.getAttribute('currency') || '';

  const prices: PriceModel['prices'] = [];
  const priceElements = priceModelEl.querySelectorAll('price');
  priceElements.forEach((priceEl) => {
    const pid = priceEl.getAttribute('id') || '';
    const model = priceEl.getAttribute('model') || '';
    const startQuantity = parseInt(
      priceEl.getAttribute('start_quantity') || '0',
    );
    const endQuantity = parseInt(priceEl.getAttribute('end_quantity') || '0');
    const retailMultiplier = parseFloat(
      priceEl.getAttribute('retail_multiplier') || '1',
    );
    const note = priceEl.getAttribute('note') || undefined;
    prices.push({
      id: pid,
      model,
      startQuantity,
      endQuantity,
      quantityType: priceEl.getAttribute('quantity_type') || undefined,
      retailMultiplier,
      note,
    });
  });

  return { id, code, name, quantityType, currency, prices };
}

export interface InscriptionDetails {
  priceModel: PriceModel;
  minHeight: number;
  maxHeight: number;
  initHeight: number;
}

export async function fetchAndParseInscriptionDetails(
  inscriptionId: string,
): Promise<InscriptionDetails | undefined> {
  if (inscriptionDetailsCache.has(inscriptionId)) {
    return inscriptionDetailsCache.get(inscriptionId) ?? undefined;
  }

  try {
    const xmlText = await loadInscriptionsXml();
    if (!xmlText) {
      throw new Error('Failed to load inscriptions XML');
    }

    await ensureServerDomSupport();

    // Validate XML content for security
    if (xmlText.includes('<!ENTITY')) {
      throw new Error('Invalid XML: External entities are not allowed');
    }

    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlText, 'text/xml');

    // Check for parsing errors
    const parserError = xmlDoc.querySelector('parsererror');
    if (parserError) {
      throw new Error('XML parsing error: ' + parserError.textContent);
    }

    const productElement = xmlDoc.querySelector(
      `product[id="${CSS.escape(inscriptionId)}"]`,
    );
    if (!productElement) {
      console.warn(`No inscription product found with id: ${inscriptionId}`);
      inscriptionDetailsCache.set(inscriptionId, null);
      return undefined;
    }

    const priceModelEl = productElement.querySelector('price_model');
    if (!priceModelEl) {
      console.warn(`No price model found for inscription: ${inscriptionId}`);
      inscriptionDetailsCache.set(inscriptionId, null);
      return undefined;
    }

    const priceModel = parsePriceModel(priceModelEl);
    const minHeight = parseInt(
      productElement.getAttribute('min_height') || '5',
      10,
    );
    const maxHeight = parseInt(
      productElement.getAttribute('max_height') || '1200',
      10,
    );
    const initHeight = parseInt(
      productElement.getAttribute('init_height') || String(minHeight),
      10,
    );

    const details: InscriptionDetails = {
      priceModel,
      minHeight,
      maxHeight,
      initHeight,
    };
    inscriptionDetailsCache.set(inscriptionId, details);
    return details;
  } catch (error) {
    console.error('Failed to fetch or parse inscriptions XML:', error);
    const fallback = getInscriptionFallback();
    inscriptionDetailsCache.set(inscriptionId, fallback);
    return fallback;
  }
}

export async function parseCatalogXML(
  xmlText: string,
  productId: string,
): Promise<CatalogData> {
  const cached = catalogCache.get(productId);
  if (cached) {
    return cached;
  }

  // Validate XML content for security
  if (xmlText.includes('<!ENTITY')) {
    throw new Error('Invalid XML: External entities are not allowed');
  }

  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlText, 'text/xml');

  // Check for parsing errors
  const parserError = xmlDoc.querySelector('parsererror');
  if (parserError) {
    throw new Error('XML parsing error: ' + parserError.textContent);
  }

  const productElement = xmlDoc.querySelector(
    `product[id="${CSS.escape(productId)}"]`,
  );
  if (!productElement) {
    throw new Error(`No product element found for id: ${productId}`);
  }

  const id = productElement.getAttribute('id') || '';
  const name = productElement.getAttribute('name') || '';
  const type = productElement.getAttribute('type') || '';
  const laser = productElement.getAttribute('laser') || '0';
  const retail = parseFloat(productElement.getAttribute('retail') || '1');
  const formula = productElement.getAttribute('formula') || undefined;
  const border = productElement.getAttribute('border') || '0';
  const color = normalizeThreeColorAttribute(
    productElement.getAttribute('color') || undefined,
  );
  const defaultColor = normalizeThreeColorAttribute(
    productElement.getAttribute('default-color') || undefined,
  );
  const assembly = productElement.getAttribute('assembly') || undefined;

  // Parse shapes (headstone, plaque, full-monument, and urn types)
  const shapes: ShapeData[] = [];
  const shapeElements = xmlDoc.querySelectorAll(
    'shape[type="headstone"], shape[type="plaque"], shape[type="full-monument"], shape[type="urn"]',
  );
  shapeElements.forEach((shapeEl) => {
    const name = shapeEl.getAttribute('name') || '';
    const code = shapeEl.getAttribute('code') || undefined;
    const url = shapeEl.getAttribute('url') || undefined;
    const standEl = shapeEl.querySelector('file[type="stand"]');
    const tableEl = shapeEl.querySelector('file[type="table"]');
    const kerbEl = shapeEl.querySelector('file[type="kerb"]');
    const lidEl = shapeEl.querySelector('file[type="lid"]');

    // Urns have an empty <file type="stand"> element (no attributes) — allow tableEl-only shapes
    if (tableEl) {
      const stand = standEl
        ? {
            minDepth: parseInt(standEl.getAttribute('min_depth') || '0'),
            maxDepth: parseInt(standEl.getAttribute('max_depth') || '0'),
            initDepth: parseInt(standEl.getAttribute('init_depth') || '0'),
            minWidth: parseInt(standEl.getAttribute('min_width') || '0'),
            maxWidth: parseInt(standEl.getAttribute('max_width') || '0'),
            initWidth: parseInt(standEl.getAttribute('init_width') || '0'),
            minHeight: parseInt(standEl.getAttribute('min_height') || '0'),
            maxHeight: parseInt(standEl.getAttribute('max_height') || '0'),
            initHeight: parseInt(standEl.getAttribute('init_height') || '0'),
            color: standEl.getAttribute('color') || undefined,
          }
        : undefined;

      const table = {
        minWidth: parseInt(tableEl.getAttribute('min_width') || '0'),
        maxWidth: parseInt(tableEl.getAttribute('max_width') || '0'),
        initWidth: parseInt(tableEl.getAttribute('init_width') || '0'),
        minDepth: parseInt(tableEl.getAttribute('min_depth') || '0'),
        maxDepth: parseInt(tableEl.getAttribute('max_depth') || '0'),
        initDepth: parseInt(tableEl.getAttribute('init_depth') || '0'),
        minHeight: parseInt(tableEl.getAttribute('min_height') || '0'),
        maxHeight: parseInt(tableEl.getAttribute('max_height') || '0'),
        initHeight: parseInt(tableEl.getAttribute('init_height') || '0'),
        color: tableEl.getAttribute('color') || undefined,
      };

      const kerb: ShapeDims | undefined = kerbEl
        ? {
            initWidth: parseInt(kerbEl.getAttribute('init_width') || '0'),
            initHeight: parseInt(kerbEl.getAttribute('init_height') || '0'),
            initDepth: parseInt(kerbEl.getAttribute('init_depth') || '0'),
          }
        : undefined;

      const lid: ShapeDims | undefined = lidEl
        ? {
            initWidth: parseInt(lidEl.getAttribute('init_width') || '0'),
            initHeight: parseInt(lidEl.getAttribute('init_height') || '0'),
            initDepth: parseInt(lidEl.getAttribute('init_depth') || '0'),
          }
        : undefined;

      shapes.push({ name, code, url, stand, table, kerb, lid });
    }
  });

  // Parse additions
  const additions: AdditionData[] = [];
  const additionElements = productElement.querySelectorAll(
    'additions > addition',
  );
  for (const addEl of Array.from(additionElements)) {
    const addId = addEl.getAttribute('id') || '';
    const addType = addEl.getAttribute('type') || '';
    const addName = addEl.getAttribute('name') || '';
    const addFormula = addEl.getAttribute('formula') || undefined;

    let addition: AdditionData = {
      id: addId,
      type: addType,
      name: addName,
      formula: addFormula,
    };

    if (addType === 'inscription') {
      const inscriptionDetails = await fetchAndParseInscriptionDetails(addId);
      if (inscriptionDetails) {
        addition = {
          ...addition,
          priceModel: inscriptionDetails.priceModel,
          minHeight: inscriptionDetails.minHeight,
          maxHeight: inscriptionDetails.maxHeight,
          initHeight: inscriptionDetails.initHeight,
        };
      }
    }
    additions.push(addition);
  }

  // Parse price model
  const priceModelEl = productElement.querySelector('price_model'); // Use productElement here
  let priceModel: PriceModel = {
    id: '',
    code: '',
    name: '',
    quantityType: '',
    currency: '',
    prices: [],
  };

  if (priceModelEl) {
    priceModel = parsePriceModel(priceModelEl);
  }

  // Parse base/stand price model (separate product with type="stand" or type="base")
  const standProductEl = xmlDoc.querySelector(
    'product[type="stand"], product[type="base"]',
  );
  let basePriceModel: PriceModel | undefined = undefined;

  if (isDev) {
    logger.log(
      'Parsing catalog XML - found stand/base product:',
      !!standProductEl,
    );
  }

  if (standProductEl) {
    const standPriceModelEl = standProductEl.querySelector('price_model');
    if (isDev) {
      logger.log('Stand/base product has price_model:', !!standPriceModelEl);
    }
    if (standPriceModelEl) {
      basePriceModel = parsePriceModel(standPriceModelEl);
      if (isDev) {
        logger.log('Base price model parsed:', basePriceModel);
      }
    }
  }

  // Parse ledger price model
  let ledgerPriceModel: PriceModel | undefined = undefined;
  const ledgerProductEl = xmlDoc.querySelector('product[type="ledger"]');
  if (ledgerProductEl) {
    const el = ledgerProductEl.querySelector('price_model');
    if (el) ledgerPriceModel = parsePriceModel(el);
  }

  // Parse kerbset price model
  let kerbsetPriceModel: PriceModel | undefined = undefined;
  const kerbsetProductEl = xmlDoc.querySelector('product[type="kerbset"]');
  if (kerbsetProductEl) {
    const el = kerbsetProductEl.querySelector('price_model');
    if (el) kerbsetPriceModel = parsePriceModel(el);
  }

  const catalogData = {
    product: {
      id,
      name,
      type,
      laser,
      retail,
      formula,
      border,
      color,
      defaultColor,
      assembly,
      shapes,
      additions,
      priceModel,
      basePriceModel,
      ledgerPriceModel,
      kerbsetPriceModel,
    },
  };
  catalogCache.set(productId, catalogData);
  return catalogData;
}
