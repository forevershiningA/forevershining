import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  serial,
  jsonb,
  integer,
  numeric,
  inet,
  index,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { creatorReportFrequencies } from '#/lib/creator-report-schedule';
import type { CreatorPublicationArtworkData } from '#/lib/creator-publication-preview';

// Core accounts
export const accounts = pgTable('accounts', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: text('role').notNull().default('client'),
  status: text('status').notNull().default('active'),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const profiles = pgTable('profiles', {
  accountId: uuid('account_id')
    .primaryKey()
    .references(() => accounts.id, { onDelete: 'cascade' }),
  firstName: text('first_name'),
  lastName: text('last_name'),
  phone: text('phone'),
  organization: text('organization'),
  locale: text('locale').notNull().default('en-AU'),
  timezone: text('timezone').notNull().default('Australia/Perth'),
  notifyEmail: boolean('notify_email').notNull().default(true),
  notifySms: boolean('notify_sms').notNull().default(false),
  // Business/Invoice details
  tradingName: text('trading_name'),
  businessName: text('business_name'),
  taxId: text('tax_id'),
  website: text('website'),
  address: text('address'),
  city: text('city'),
  state: text('state'),
  postcode: text('postcode'),
  country: text('country').default('Australia'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const creatorProfiles = pgTable('creator_profiles', {
  accountId: uuid('account_id')
    .primaryKey()
    .references(() => accounts.id, { onDelete: 'cascade' }),
  slug: text('slug').notNull().unique(),
  displayName: text('display_name').notNull(),
  country: text('country').notNull().default(''),
  languages: text('languages').notNull().default(''),
  specialties: text('specialties').notNull().default(''),
  bio: text('bio').notNull().default(''),
  avatar: text('avatar'),
  published: boolean('published').notNull().default(false),
  reportFrequency: text('report_frequency', { enum: creatorReportFrequencies })
    .notNull()
    .default('off'),
  reportNextAt: timestamp('report_next_at', { withTimezone: true }),
  reportLeaseUntil: timestamp('report_lease_until', { withTimezone: true }),
});

export const accountSessions = pgTable(
  'account_sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    refreshTokenHash: text('refresh_token_hash').notNull(),
    userAgent: text('user_agent'),
    ipAddress: inet('ip_address'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    accountIdIdx: index('account_sessions_account_id_idx').on(t.accountId),
  }),
);

export const passwordResets = pgTable('password_resets', {
  id: uuid('id').primaryKey().defaultRandom(),
  accountId: uuid('account_id')
    .notNull()
    .references(() => accounts.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  consumedAt: timestamp('consumed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// Catalog reference data
export const materials = pgTable('materials', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  finish: text('finish'),
  thumbnailUrl: text('thumbnail_url'),
  attributes: jsonb('attributes').notNull().default({}),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const shapes = pgTable('shapes', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  section: text('section').notNull(),
  maskKey: text('mask_key').notNull(),
  previewUrl: text('preview_url'),
  attributes: jsonb('attributes').notNull().default({}),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const borders = pgTable('borders', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  svgUrl: text('svg_url'),
  attributes: jsonb('attributes').notNull().default({}),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const motifs = pgTable('motifs', {
  id: serial('id').primaryKey(),
  sku: text('sku').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  tags: text('tags')
    .array()
    .notNull()
    .default(sql`'{}'`),
  priceCents: integer('price_cents').notNull().default(0),
  previewUrl: text('preview_url'),
  svgUrl: text('svg_url'),
  attributes: jsonb('attributes').notNull().default({}),
  isActive: boolean('is_active').notNull().default(true),
  sortOrder: integer('sort_order'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// Additions (3D bronze applications, statues, vases, etc.)
export const additions = pgTable('additions', {
  id: text('id').primaryKey(), // e.g., "B2225", "K0320"
  name: text('name').notNull(),
  type: text('type').notNull(), // 'application' or 'vase'
  categoryId: text('category_id').notNull(), // '3001', '3002', etc.
  categoryName: text('category_name').notNull(),
  thumbnailUrl: text('thumbnail_url'),
  model3dUrl: text('model_3d_url'),
  sizes: jsonb('sizes').notNull().default('[]'), // Array of size variants with dimensions and prices
  isActive: boolean('is_active').notNull().default(true),
  sortOrder: integer('sort_order'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// Fixed sizes for products with discrete size options (e.g., Full Colour Plaque)
export const sizes = pgTable('sizes', {
  id: serial('id').primaryKey(),
  productCode: text('product_code').notNull(), // e.g. 'full-colour-plaque'
  sortOrder: integer('sort_order').notNull(),
  widthMm: integer('width_mm').notNull(),
  heightMm: integer('height_mm').notNull(),
  depthMm: integer('depth_mm').notNull().default(0),
  priceCents: integer('price_cents').notNull().default(0),
  attributes: jsonb('attributes').notNull().default({}),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// Photographic backgrounds (e.g., Full Colour Plaque backgrounds)
export const backgrounds = pgTable('backgrounds', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull().default('background'),
  sortOrder: integer('sort_order').notNull().default(0),
  textureUrl: text('texture_url'),
  thumbnailUrl: text('thumbnail_url'),
  attributes: jsonb('attributes').notNull().default({}),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// Projects / designs
export const projects = pgTable(
  'projects',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    status: text('status').notNull().default('draft'),
    materialId: integer('material_id').references(() => materials.id),
    shapeId: integer('shape_id').references(() => shapes.id),
    borderId: integer('border_id').references(() => borders.id),
    totalPriceCents: integer('total_price_cents'),
    currency: text('currency').notNull().default('AUD'),
    screenshotPath: text('screenshot_path'),
    thumbnailPath: text('thumbnail_path'),
    jsonPath: text('json_path'),
    designState: jsonb('design_state').notNull().default({}),
    pricingBreakdown: jsonb('pricing_breakdown').notNull().default({}),
    submittedAt: timestamp('submitted_at', { withTimezone: true }),
    approvedAt: timestamp('approved_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({ accountIdIdx: index('projects_account_id_idx').on(t.accountId) }),
);

export const creatorPublications = pgTable('creator_publications', {
  projectId: uuid('project_id')
    .primaryKey()
    .references(() => projects.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  preview: jsonb('preview').$type<CreatorPublicationArtworkData>().notNull(),
  publishedAt: timestamp('published_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const projectAssets = pgTable(
  'project_assets',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    label: text('label'),
    storageKey: text('storage_key').notNull(),
    widthMm: numeric('width_mm', { precision: 8, scale: 2 }),
    heightMm: numeric('height_mm', { precision: 8, scale: 2 }),
    metadata: jsonb('metadata').notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    projectIdIdx: index('project_assets_project_id_idx').on(t.projectId),
  }),
);

export const projectEvents = pgTable(
  'project_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    actorId: uuid('actor_id').references(() => accounts.id),
    eventType: text('event_type').notNull(),
    payload: jsonb('payload').notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    projectIdIdx: index('project_events_project_id_idx').on(t.projectId),
    actorIdIdx: index('project_events_actor_id_idx').on(t.actorId),
  }),
);

export const creatorDesignEvents = pgTable(
  'creator_design_events',
  {
    id: uuid('id').primaryKey(),
    creatorSlug: text('creator_slug').notNull(),
    designId: text('design_id').notNull(),
    kind: text('kind', { enum: ['view', 'configurator_use'] }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    creatorKindIdx: index('creator_design_events_creator_kind_idx').on(
      t.creatorSlug,
      t.kind,
    ),
  }),
);

// Commerce
export const orders = pgTable(
  'orders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'restrict' }),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    status: text('status').notNull().default('quote'),
    subtotalCents: integer('subtotal_cents').notNull().default(0),
    taxCents: integer('tax_cents').notNull().default(0),
    totalCents: integer('total_cents').notNull().default(0),
    currency: text('currency').notNull().default('AUD'),
    invoiceNumber: text('invoice_number').unique(),
    notes: text('notes'),
    customerEmail: text('customer_email'),
    shippingDetails: jsonb('shipping_details').notNull().default({}),
    designSnapshot: jsonb('design_snapshot').notNull().default({}),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    factoryOrderAt: timestamp('factory_order_at', { withTimezone: true }),
    factoryFinishAt: timestamp('factory_finish_at', { withTimezone: true }),
    shippedAt: timestamp('shipped_at', { withTimezone: true }),
    processedAt: timestamp('processed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    projectIdIdx: index('orders_project_id_idx').on(t.projectId),
    accountIdIdx: index('orders_account_id_idx').on(t.accountId),
  }),
);

export const orderItems = pgTable(
  'order_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    description: text('description').notNull(),
    quantity: integer('quantity').notNull().default(1),
    unitPriceCents: integer('unit_price_cents').notNull().default(0),
    metadata: jsonb('metadata').notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({ orderIdIdx: index('order_items_order_id_idx').on(t.orderId) }),
);

export const payments = pgTable(
  'payments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    provider: text('provider').notNull(),
    providerRef: text('provider_ref'),
    amountCents: integer('amount_cents').notNull(),
    currency: text('currency').notNull().default('AUD'),
    status: text('status').notNull().default('pending'),
    receivedAt: timestamp('received_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({ orderIdIdx: index('payments_order_id_idx').on(t.orderId) }),
);

// Audit log
export const auditLog = pgTable(
  'audit_log',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id').references(() => accounts.id, {
      onDelete: 'set null',
    }),
    action: text('action').notNull(),
    targetType: text('target_type').notNull(),
    targetId: text('target_id'),
    metadata: jsonb('metadata').notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({ accountIdIdx: index('audit_log_account_id_idx').on(t.accountId) }),
);

// Shared designs (for social sharing)
export const sharedDesigns = pgTable('shared_designs', {
  id: uuid('id').primaryKey().defaultRandom(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  shareToken: text('share_token').notNull().unique(),
  accessCodeHash: text('access_code_hash'),
  failedAccessAttempts: integer('failed_access_attempts').notNull().default(0),
  lockedUntil: timestamp('locked_until', { withTimezone: true }),
  expiresAt: timestamp('expires_at', { withTimezone: true }),
  viewCount: integer('view_count').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// Customer enquiries
export const enquiries = pgTable(
  'enquiries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    projectId: uuid('project_id').references(() => projects.id, {
      onDelete: 'set null',
    }),
    accountId: uuid('account_id').references(() => accounts.id, {
      onDelete: 'set null',
    }),
    email: text('email').notNull(),
    phone: text('phone'),
    message: text('message').notNull(),
    status: text('status').notNull().default('new'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    respondedAt: timestamp('responded_at', { withTimezone: true }),
  },
  (t) => ({
    projectIdIdx: index('enquiries_project_id_idx').on(t.projectId),
    accountIdIdx: index('enquiries_account_id_idx').on(t.accountId),
  }),
);
