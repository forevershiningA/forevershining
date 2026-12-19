export const cemeteryRequirementsPath = '/memorials/cemetery-requirements';
export const cemeteryReviewPath = '/contact#cemetery-review';

export type CemeteryDimensions = {
  // The designer stores whole millimetres. Round published maximums down.
  widthMm: number;
  heightMm: number;
  thicknessMm?: number;
  product: 'upright' | 'plaque' | 'bronze-plaque';
};

export type CemeterySize = {
  referenceCategory?: 'plaques' | 'headstones';
  label: string;
  value: string;
  dimensions?: CemeteryDimensions;
  presetId?: string;
  shortLabel?: string;
  rule?: 'maximum' | 'catalogue';
};

type Cemetery = {
  id: string;
  name: string;
  location: string;
  sizes: CemeterySize[];
  details: string;
  source: string;
  sourceLabel: string;
};

function portland(id: string, name: string): Cemetery {
  return {
    id,
    name,
    location: 'Portland, Oregon',
    sizes: [
      {
        referenceCategory: 'plaques',
        label: 'Single flat granite marker · total footprint, including border',
        value: '30″ × 18″ × 5″ maximum',
      },
    ],
    details:
      'For standard graves, allow a 3″ border and at least 4″ of granite. The full footprint is not the engraving area. Confirm the grave and obtain Metro approval before engraving.',
    source:
      'https://www.oregonmetro.gov/sites/default/files/2025/03/28/3-2025-Memorial-Marker-Installation-Requirements_0.pdf#page=1',
    sourceLabel: 'Metro marker installation requirements',
  };
}

function edmonton(id: string, name: string): Cemetery {
  return {
    id,
    name,
    location: 'Edmonton, Alberta',
    sizes: [
      {
        label: 'Full-size plot · single flat bronze marker maximum',
        presetId: 'full-bronze',
        shortLabel: 'Full plot',
        rule: 'maximum',
        value: '36″ × 18″',
        dimensions: { widthMm: 914, heightMm: 457, product: 'bronze-plaque' },
      },
      {
        label: 'Child plot · single flat bronze marker maximum',
        presetId: 'child-bronze',
        shortLabel: 'Child',
        rule: 'maximum',
        value: '24″ × 18″',
        dimensions: { widthMm: 609, heightMm: 457, product: 'bronze-plaque' },
      },
    ],
    details:
      'The limits cover the bronze marker face. Gussets are required. Confirm the foundation, plot type and section with the city before ordering.',
    source:
      'https://www.edmonton.ca/sites/default/files/public-files/Municipal_Cemeteries_Facility_Regulations.pdf?cb=1770439892#page=34',
    sourceLabel: 'Edmonton municipal cemetery regulations, §6.7.1',
  };
}

function mountPleasantGroup(id: string, name: string): Cemetery {
  return {
    id,
    name,
    location: 'Toronto, Ontario',
    sizes: [
      {
        label: 'Adult grave marker maximum',
        presetId: 'adult-marker',
        shortLabel: 'Adult',
        rule: 'maximum',
        value: '24″ × 18″ (609.6 × 457.2 mm)',
        dimensions: { widthMm: 609, heightMm: 457, product: 'plaque' },
      },
      {
        label: 'Child grave marker maximum',
        presetId: 'child-marker',
        shortLabel: 'Child',
        rule: 'maximum',
        value: '20″ × 12″ (508 × 304.8 mm)',
        dimensions: { widthMm: 508, heightMm: 304, product: 'plaque' },
      },
      {
        label: 'Infant grave marker maximum',
        presetId: 'infant-marker',
        shortLabel: 'Infant',
        rule: 'maximum',
        value: '16″ × 10″ (406.4 × 254 mm)',
        dimensions: { widthMm: 406, heightMm: 254, product: 'plaque' },
      },
    ],
    details:
      'These limits apply unless the interment rights contract specifies otherwise. Upright monuments have separate rules. Mount Pleasant Group requires approval of the marker layout and permission form before engraving, delivery or installation.',
    source:
      'https://www.mountpleasantgroup.com/sites/default/files/documents/cemetery-by-laws_0.pdf#page=20',
    sourceLabel: 'Mount Pleasant Group by-laws, sections 4.26–4.28',
  };
}

function adelaide(id: string, name: string): Cemetery {
  return {
    id,
    name,
    location: 'Adelaide, South Australia',
    sizes: [
      {
        referenceCategory: 'plaques',
        label: 'Lawn area tablet',
        value: '460 × 610 × 100 mm',
      },
    ],
    details:
      'Decorations must sit within the tablet surface. Confirm the orientation, thickness and current section requirements with Adelaide Cemeteries before choosing a design.',
    source:
      'https://aca.sa.gov.au/wp-content/uploads/2022/03/Monuments-Memorials.pdf#page=6',
    sourceLabel: 'Adelaide Cemeteries, Appendix A',
  };
}

export const cemeteryRegions: {
  id: string;
  name: string;
  cemeteries: Cemetery[];
}[] = [
  {
    id: 'usa',
    name: 'United States',
    cemeteries: [
      portland('lone-fir', 'Lone Fir Cemetery'),
      portland('multnomah-park', 'Multnomah Park Cemetery'),
      {
        id: 'forest-hill-madison',
        name: 'Forest Hill Cemetery',
        location: 'Madison, Wisconsin',
        sizes: [
          {
            label: 'Forest Rest · sections 4 and 9 only · flush marker maximum',
            presetId: 'forest-rest',
            shortLabel: 'Forest Rest',
            rule: 'maximum',
            value: '30″ × 12″',
            dimensions: { widthMm: 762, heightMm: 304, product: 'plaque' },
          },
        ],
        details:
          'Forest Rest allows one flush granite or bronze marker per four-foot-square lot. Other sections have different limits.',
        source:
          'https://www.cityofmadison.com/parks/documents/foresthillrulesregs.pdf#page=3',
        sourceLabel: 'City of Madison, Forest Rest rules',
      },
      {
        id: 'green-wood',
        name: 'The Green-Wood Cemetery',
        location: 'Brooklyn, New York',
        sizes: [
          {
            label: 'Lot 37830 · monolith maximum',
            presetId: 'lot-37830',
            shortLabel: 'Lot 37830',
            rule: 'maximum',
            value: '20″ wide × 24″ high × 10″ deep',
            dimensions: {
              widthMm: 508,
              heightMm: 609,
              thicknessMm: 254,
              product: 'upright',
            },
          },
          {
            referenceCategory: 'plaques',
            label: 'Lot 44806 · square flush marker on select graves',
            value: '24″ × 24″ × 6″',
          },
        ],
        details:
          'Article VII lists allowed memorials by lot. Single-grave requirements include a foundation and grey, pink or red granite. Etched photos and polished black granite are excluded in those areas. Cemetery management approves the proposed memorial.',
        source:
          'https://www.green-wood.com/wp-content/uploads/2025/03/G-W_RulesRegulations.pdf#page=17',
        sourceLabel: 'Green-Wood rules, Article VII',
      },
      {
        id: 'arlington',
        name: 'Arlington National Cemetery',
        location: 'Arlington, Virginia',
        sizes: [
          { label: 'New privately supplied markers', value: 'Unavailable' },
        ],
        details:
          'Arlington uses government-provided headstones and niche covers for new interments. The cemetery has separate instructions for additional inscriptions and care of existing private markers.',
        source:
          'https://www.arlingtoncemetery.mil/Funerals/Scheduling/Headstones-and-Niche-Covers/Private-Headstone-Markers',
        sourceLabel: 'Arlington private marker policy',
      },
      {
        id: 'austin-memorial-park',
        name: 'Austin Memorial Park Cemetery',
        location: 'Austin, Texas',
        sizes: [
          {
            referenceCategory: 'plaques',
            label: 'Flush granite, marble or bronze markers',
            value: 'Confirm by section',
          },
        ],
        details:
          'City of Austin municipal cemeteries require prior written approval from Cemetery Operations before setting any marker or monument. Rules and foundations vary by section.',
        source: 'https://www.austintexas.gov/department/cemeteries',
        sourceLabel: 'City of Austin Cemetery Operations',
      },
      {
        id: 'lake-view-cleveland',
        name: 'Lake View Cemetery',
        location: 'Cleveland, Ohio',
        sizes: [
          {
            referenceCategory: 'headstones',
            label: 'Upright monuments & flush markers',
            value: 'Confirm by lot',
          },
        ],
        details:
          'Monument height, width, material and foundation rules depend on the specific lot and section. Confirm lot regulations with Lake View Cemetery before manufacture.',
        source: 'https://www.lakeviewcemetery.com/',
        sourceLabel: 'Lake View Cemetery guidelines',
      },
      {
        id: 'mount-auburn',
        name: 'Mount Auburn Cemetery',
        location: 'Cambridge, Massachusetts',
        sizes: [
          {
            referenceCategory: 'headstones',
            label: 'Lot-specific monuments & flush markers',
            value: 'Confirm by deed',
          },
        ],
        details:
          'Mount Auburn regulates monument dimensions, stone type and placement per individual lot deed to preserve the historic landscape. Staff review and approval are required prior to installation.',
        source: 'https://www.mountauburn.org/',
        sourceLabel: 'Mount Auburn Cemetery',
      },
      {
        id: 'salt-lake-city',
        name: 'Salt Lake City Cemetery',
        location: 'Salt Lake City, Utah',
        sizes: [
          {
            referenceCategory: 'headstones',
            label: 'Upright monuments & flush markers',
            value: 'Confirm by section',
          },
        ],
        details:
          'Governed by Salt Lake City Municipal Code. Confirm the permitted marker type, mow strip and foundation requirements with the sexton’s office before ordering.',
        source: 'https://www.slc.gov/parks/cemetery/',
        sourceLabel: 'Salt Lake City Cemetery',
      },
    ],
  },
  {
    id: 'canada',
    name: 'Canada',
    cemeteries: [
      {
        id: 'beechwood-ottawa',
        name: 'Beechwood Cemetery',
        location: 'Ottawa, Ontario',
        sizes: [
          {
            label: 'Adult grave flat marker maximum',
            presetId: 'adult-marker',
            shortLabel: 'Adult',
            rule: 'maximum',
            value: '24″ × 18″ (609.6 × 457.2 mm)',
            dimensions: { widthMm: 609, heightMm: 457, product: 'plaque' },
          },
          {
            label: 'Child grave flat marker maximum',
            presetId: 'child-marker',
            shortLabel: 'Child',
            rule: 'maximum',
            value: '20″ × 12″ (508 × 304.8 mm)',
            dimensions: { widthMm: 508, heightMm: 304, product: 'plaque' },
          },
          {
            label: 'Infant grave flat marker maximum',
            presetId: 'infant-marker',
            shortLabel: 'Infant',
            rule: 'maximum',
            value: '16″ × 10″ (406.4 × 254 mm)',
            dimensions: { widthMm: 406, heightMm: 254, product: 'plaque' },
          },
        ],
        details:
          'Flat bronze markers must arrive mounted on a granite base before installation by Beechwood staff. Military and upright sections have separate by-law specifications.',
        source: 'https://beechwoodottawa.ca/en/about/by-laws-and-licenses',
        sourceLabel: 'Beechwood Cemetery by-laws & licenses',
      },
      {
        id: 'brookside-winnipeg',
        name: 'Brookside Cemetery',
        location: 'Winnipeg, Manitoba',
        sizes: [
          {
            label: 'Single flat marker maximum',
            presetId: 'single-marker',
            shortLabel: 'Single',
            rule: 'maximum',
            value: '28″ × 20″ (711 × 508 mm)',
            dimensions: { widthMm: 711, heightMm: 508, product: 'plaque' },
          },
        ],
        details:
          'Governed by City of Winnipeg Cemetery By-law No. 130/2007. Flat markers must be at least 20″ × 10″ and 4″ thick, and only City employees may install flat markers and foundations.',
        source: 'https://www.winnipeg.ca/services-programs/cemeteries',
        sourceLabel: 'City of Winnipeg Cemetery By-law No. 130/2007',
      },
      {
        id: 'queens-park-calgary',
        name: 'Queen’s Park Cemetery',
        location: 'Calgary, Alberta',
        sizes: [
          {
            referenceCategory: 'plaques',
            label: 'Flat marker sections',
            value: 'Confirm by plot',
          },
        ],
        details:
          'Some sections use markers set level with the ground. Ask Calgary Cemeteries which marker type and dimensions apply to your plot.',
        source:
          'https://www.calgary.ca/parks/cemeteries/queens-park-cemetery.html',
        sourceLabel: 'City of Calgary, Queen’s Park Cemetery',
      },
      edmonton('beechmount', 'Beechmount Cemetery'),
      edmonton('edmonton-cemetery', 'Edmonton Cemetery'),
      mountPleasantGroup('mount-pleasant', 'Mount Pleasant Cemetery'),
      mountPleasantGroup('york-toronto', 'York Cemetery'),
      {
        id: 'mountain-view',
        name: 'Mountain View Cemetery',
        location: 'Vancouver, British Columbia',
        sizes: [
          {
            referenceCategory: 'plaques',
            label: 'Flat marker options on the application form',
            value: '9″ × 12″, 12″ × 20″, 16″ × 28″ or 18″ × 30″',
          },
        ],
        details:
          'Vancouver assigns the permitted size and material by site. The listed sizes are options on the form. The cemetery approves the marker for the specific plot and requires fees to be paid before delivery and installation.',
        source:
          'https://vancouver.ca/files/cov/memorial-application-form-fillable.pdf',
        sourceLabel: 'City of Vancouver memorial application form',
      },
      {
        id: 'royal-oak-victoria',
        name: 'Royal Oak Burial Park',
        location: 'Victoria, British Columbia',
        sizes: [
          {
            referenceCategory: 'plaques',
            label: 'Flat, pillow & upright sections',
            value: 'Confirm by section',
          },
        ],
        details:
          'Permitted marker styles, dimensions and inscription areas depend on the burial zone. Confirm section rules and permit fees with Royal Oak Burial Park before ordering.',
        source: 'https://royaloakburialpark.ca/rules-regulations/',
        sourceLabel: 'Royal Oak Burial Park rules & regulations',
      },
    ],
  },
  {
    id: 'australia',
    name: 'Australia',
    cemeteries: [
      {
        id: 'centennial-park-adelaide',
        name: 'Centennial Park',
        location: 'Adelaide, South Australia',
        sizes: [
          {
            referenceCategory: 'plaques',
            label: 'Lawn tablets & garden plaques',
            value: 'Confirm by section',
          },
        ],
        details:
          'Plaque and headstone dimensions vary across lawn, garden and monumental areas. Confirm the approved size and material for your specific position with Centennial Park.',
        source: 'https://www.centennialpark.org/',
        sourceLabel: 'Centennial Park memorial options',
      },
      adelaide('enfield', 'Enfield Memorial Park'),
      adelaide('smithfield', 'Smithfield Memorial Park'),
      {
        id: 'fremantle',
        name: 'Fremantle Cemetery',
        location: 'Perth, Western Australia',
        sizes: [
          {
            label: 'Standard bronze burial plaque',
            presetId: 'small-bronze',
            shortLabel: 'Small',
            rule: 'catalogue',
            value: '380 × 280 mm',
            dimensions: {
              widthMm: 380,
              heightMm: 280,
              product: 'bronze-plaque',
            },
          },
          {
            label: 'Large bronze burial plaque',
            presetId: 'large-bronze',
            shortLabel: 'Large',
            rule: 'catalogue',
            value: '560 × 305 mm',
            dimensions: {
              widthMm: 560,
              heightMm: 305,
              product: 'bronze-plaque',
            },
          },
        ],
        details:
          'Managed by the Metropolitan Cemeteries Board. Lawn headstone sections have a 1,050 mm maximum height limit and require a permit through a licensed monumental mason.',
        source:
          'https://www.wa.gov.au/organisation/metropolitan-cemeteries-board/fremantle-cemetery',
        sourceLabel: 'Metropolitan Cemeteries Board, Fremantle Cemetery',
      },
      {
        id: 'karrakatta',
        name: 'Karrakatta Cemetery',
        location: 'Perth, Western Australia',
        sizes: [
          {
            referenceCategory: 'headstones',
            label: 'General non-denominational lawn areas · headstones only',
            value: '1,050 mm maximum height',
          },
        ],
        details:
          'The published height applies to the lawn areas. Check the section, base and overall dimensions before selecting a headstone.',
        source:
          'https://www.wa.gov.au/organisation/metropolitan-cemeteries-board/karrakatta-cemetery',
        sourceLabel: 'Metropolitan Cemeteries Board, Lawn Areas',
      },
      {
        id: 'mt-gravatt-brisbane',
        name: 'Mt Gravatt Cemetery',
        location: 'Brisbane, Queensland',
        sizes: [
          {
            referenceCategory: 'plaques',
            label: 'Lawn beam plaques & monumental sections',
            value: 'Confirm by section',
          },
        ],
        details:
          'Operated by Brisbane City Council. Confirm the lawn beam plaque size or monumental headstone specifications and mason permit requirements for your plot.',
        source:
          'https://www.brisbane.qld.gov.au/community-and-safety/community-support/cemeteries',
        sourceLabel: 'Brisbane City Council cemeteries',
      },
      {
        id: 'pinnaroo-valley',
        name: 'Pinnaroo Valley Memorial Park',
        location: 'Perth, Western Australia',
        sizes: [
          {
            label: 'Small bronze burial plaque',
            presetId: 'small-bronze',
            shortLabel: 'Small',
            rule: 'catalogue',
            value: '380 × 280 mm',
            dimensions: {
              widthMm: 380,
              heightMm: 280,
              product: 'bronze-plaque',
            },
          },
          {
            label: 'Large bronze burial plaque',
            presetId: 'large-bronze',
            shortLabel: 'Large',
            rule: 'catalogue',
            value: '560 × 305 mm',
            dimensions: {
              widthMm: 560,
              heightMm: 305,
              product: 'bronze-plaque',
            },
          },
        ],
        details:
          'Confirm the plaque design and ordering process with the Metropolitan Cemeteries Board. The board limits designs and requires approval before installation.',
        source:
          'https://www.wa.gov.au/system/files/2025-08/pinnaroo-burial-plaques-guide.pdf#page=3',
        sourceLabel: 'Pinnaroo burial plaques guide',
      },
      {
        id: 'rookwood',
        name: 'Rookwood General Cemetery',
        location: 'Sydney, New South Wales',
        sizes: [
          {
            referenceCategory: 'headstones',
            label: 'Heritage Lawn · included granite headstone',
            value: '450 × 600 × 75 mm',
          },
          {
            label: 'Heritage Lawn · included base',
            value: '915 × 250 × 100 mm',
          },
        ],
        details:
          'These are published sizes for the predesigned Heritage Lawn package. Other sections have their own specifications. Metropolitan Memorial Parks requires approved stonemasons for work on its sites.',
        source:
          'https://www.metropolitanmemorialparks.com.au/hubfs/CMS/Monumental%20Services/BE-FLY-FOR-Package_area-Heritage_Lawn.pdf',
        sourceLabel: 'Rookwood Heritage Lawn package specifications',
      },
      {
        id: 'springvale',
        name: 'Springvale Botanical Cemetery',
        location: 'Melbourne, Victoria',
        sizes: [
          {
            label: 'Standard bronze grave plaque catalogue size',
            presetId: 'standard-bronze',
            shortLabel: 'Standard',
            rule: 'catalogue',
            value: '380 × 280 mm',
            dimensions: {
              widthMm: 380,
              heightMm: 280,
              product: 'bronze-plaque',
            },
          },
          {
            label: 'Classic bronze design plaque catalogue size',
            presetId: 'classic-bronze',
            shortLabel: 'Classic',
            rule: 'catalogue',
            value: '560 × 305 mm',
            dimensions: {
              widthMm: 560,
              heightMm: 305,
              product: 'bronze-plaque',
            },
          },
        ],
        details:
          'These are catalogue options. Southern Metropolitan Cemeteries Trust requires a permit for permanent memorials and checks the design against the dimensions and safety requirements of the relevant area.',
        source:
          'https://assets.smct.org.au/assets/SMCT_FeesList_FY27_SBC_20102026.pdf#page=2',
        sourceLabel: 'Springvale FY27 plaque sizes',
      },
    ],
  },
];

export function cemeteryGuideHref(id?: string, preset?: string) {
  const region = cemeteryRegions.find(({ cemeteries }) =>
    cemeteries.some((cemetery) => cemetery.id === id),
  );
  if (!region) return cemeteryRequirementsPath;
  const query = preset ? '?size=' + encodeURIComponent(preset) : '';
  return `${cemeteryRequirementsPath}/${region.id}${query}#${id}`;
}
