import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// --- 1. BETTER AUTH + 2FA + ADMIN RBAC (Rule 4) ---

export const user = pgTable('user', {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    email: text('email').notNull().unique(),
    emailVerified: boolean('email_verified').notNull().default(false),
    image: text('image'),
    role: text('role').notNull().default('user'), // 'user' | 'admin'
    twoFactorEnabled: boolean('two_factor_enabled').notNull().default(false),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const session = pgTable('session', {
    id: text('id').primaryKey(),
    expiresAt: timestamp('expires_at').notNull(),
    token: text('token').notNull().unique(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id')
        .notNull()
        .references(() => user.id, { onDelete: 'cascade' }),
});

export const account = pgTable('account', {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
        .notNull()
        .references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at'),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
    scope: text('scope'),
    password: text('password'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const verification = pgTable('verification', {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
});

export const twoFactor = pgTable('two_factor', {
    id: text('id').primaryKey(),
    secret: text('secret').notNull(),
    backupCodes: text('backup_codes').notNull(),
    userId: text('user_id')
        .notNull()
        .references(() => user.id, { onDelete: 'cascade' }),
});

// --- 2. ALLOWED OUTBOUND DOMAINS (Rule 1 Open-Redirect Prevention) ---

export const allowedDomains = pgTable(
    'allowed_domains',
    {
        id: uuid('id').defaultRandom().primaryKey(),
        domain: text('domain').notNull().unique(), // e.g. 'hdfcbank.com', 'amazon.in', 'inrdeals.com'
        partnerName: text('partner_name'),
        isActive: boolean('is_active').notNull().default(true),
        createdAt: timestamp('created_at').notNull().defaultNow(),
    },
    (table) => [uniqueIndex('allowed_domains_domain_idx').on(table.domain)]
);

// --- 3. PLATFORM VERTICALS & BRANDS (Banks, Airlines, Merchants) ---

export const categories = pgTable(
    'categories',
    {
        id: uuid('id').defaultRandom().primaryKey(),
        name: text('name').notNull(), // 'Credit Cards', 'Aviation', 'Banking', 'Affiliate Products', 'Deals & Coupons'
        slug: text('slug').notNull().unique(),
        description: text('description'),
        iconName: text('icon_name'),
        sortOrder: integer('sort_order').notNull().default(0),
        isActive: boolean('is_active').notNull().default(true),
        createdAt: timestamp('created_at').notNull().defaultNow(),
    },
    (table) => [uniqueIndex('categories_slug_idx').on(table.slug)]
);

export const brands = pgTable(
    'brands',
    {
        id: uuid('id').defaultRandom().primaryKey(),
        name: text('name').notNull(), // e.g. 'HDFC Bank', 'Air India', 'Amazon', 'Swiggy'
        slug: text('slug').notNull().unique(),
        brandType: text('brand_type').notNull().default('merchant'), // 'bank' | 'airline' | 'merchant' | 'issuer'
        domain: text('domain').notNull(),
        logoUrl: text('logo_url'), // Hosted on https://cdn.thelivetime.com/...
        description: text('description'),
        isFeatured: boolean('is_featured').notNull().default(false),
        isActive: boolean('is_active').notNull().default(true),
        createdAt: timestamp('created_at').notNull().defaultNow(),
        updatedAt: timestamp('updated_at').notNull().defaultNow(),
    },
    (table) => [uniqueIndex('brands_slug_idx').on(table.slug)]
);

// --- 4. OFFERS, DEALS, COUPONS & AFFILIATE PRODUCTS ---

export const offers = pgTable(
    'offers',
    {
        id: uuid('id').defaultRandom().primaryKey(),
        title: text('title').notNull(),
        slug: text('slug').notNull().unique(),
        description: text('description'),
        offerType: text('offer_type').notNull().default('deal'), // 'coupon' | 'deal' | 'credit_card' | 'banking' | 'product'
        couponCode: text('coupon_code'),
        highlightBadge: text('highlight_badge'), // e.g. 'Flat 20% Off', 'Zero Forex', 'LTF Card'
        destinationUrl: text('destination_url').notNull(),
        brandId: uuid('brand_id')
            .notNull()
            .references(() => brands.id, { onDelete: 'cascade' }),
        categoryId: uuid('category_id').references(() => categories.id, {
            onDelete: 'set null',
        }),
        sourceNetwork: text('source_network').notNull().default('manual'),
        externalOfferId: text('external_offer_id'), // For idempotent /api/sync-deals upserts
        expiresAt: timestamp('expires_at'),
        isVerified: boolean('is_verified').notNull().default(false),
        isFeatured: boolean('is_featured').notNull().default(false),
        isActive: boolean('is_active').notNull().default(true),
        firstSeenAt: timestamp('first_seen_at', { withTimezone: true }).defaultNow().notNull(),
        lastVerifiedAt: timestamp('last_verified_at', { withTimezone: true }).defaultNow().notNull(),
        clickCount: integer('click_count').default(0).notNull(),
        createdAt: timestamp('created_at').notNull().defaultNow(),
        updatedAt: timestamp('updated_at').notNull().defaultNow(),
    },
    (table) => [
        index('offers_brand_idx').on(table.brandId),
        index('offers_category_idx').on(table.categoryId),
        index('offers_type_idx').on(table.offerType),
        index('offers_active_idx').on(table.isActive),
    ]
);

// --- 5. EDITORIAL GUIDES & REVIEWS (Credit Cards, Aviation, Banking) ---

export const articles = pgTable(
    'articles',
    {
        id: uuid('id').defaultRandom().primaryKey(),
        title: text('title').notNull(),
        slug: text('slug').notNull().unique(),
        excerpt: text('excerpt'),
        content: text('content').notNull(),
        coverImageUrl: text('cover_image_url'),
        categoryId: uuid('category_id').references(() => categories.id, {
            onDelete: 'set null',
        }),
        brandId: uuid('brand_id').references(() => brands.id, {
            onDelete: 'set null',
        }),
        authorId: text('author_id').references(() => user.id, {
            onDelete: 'set null',
        }),
        isFeatured: boolean('is_featured').notNull().default(false),
        isPublished: boolean('is_published').notNull().default(false),
        publishedAt: timestamp('published_at'),
        createdAt: timestamp('created_at').notNull().defaultNow(),
        updatedAt: timestamp('updated_at').notNull().defaultNow(),
    },
    (table) => [
        index('articles_category_idx').on(table.categoryId),
        index('articles_published_idx').on(table.isPublished),
    ]
);

// --- 6. OUTBOUND CLICK AUDIT LOG ---

export const outboundClicks = pgTable(
    'outbound_clicks',
    {
        id: uuid('id').defaultRandom().primaryKey(),
        offerId: uuid('offer_id')
            .notNull()
            .references(() => offers.id, { onDelete: 'cascade' }),
        ipHash: text('ip_hash'),
        userAgent: text('user_agent'),
        referer: text('referer'),
        createdAt: timestamp('created_at').notNull().defaultNow(),
    },
    (table) => [index('outbound_clicks_offer_idx').on(table.offerId)]
);

// --- DRIZZLE RELATIONS ---

export const categoriesRelations = relations(categories, ({ many }) => ({
    offers: many(offers),
    articles: many(articles),
}));

export const brandsRelations = relations(brands, ({ many }) => ({
    offers: many(offers),
    articles: many(articles),
}));

export const offersRelations = relations(offers, ({ one, many }) => ({
    brand: one(brands, {
        fields: [offers.brandId],
        references: [brands.id],
    }),
    category: one(categories, {
        fields: [offers.categoryId],
        references: [categories.id],
    }),
    clicks: many(outboundClicks),
}));

export const articlesRelations = relations(articles, ({ one }) => ({
    category: one(categories, {
        fields: [articles.categoryId],
        references: [categories.id],
    }),
    brand: one(brands, {
        fields: [articles.brandId],
        references: [brands.id],
    }),
    author: one(user, {
        fields: [articles.authorId],
        references: [user.id],
    }),
}));

export const outboundClicksRelations = relations(outboundClicks, ({ one }) => ({
    offer: one(offers, {
        fields: [outboundClicks.offerId],
        references: [offers.id],
    }),
}));
// --- 7. GLOBAL ATTRACTIONS, MULTI-PARTNER DEALS & STACKABLE CARD OFFERS ---

export const attractions = pgTable(
    'attractions',
    {
        id: uuid('id').defaultRandom().primaryKey(),
        name: text('name').notNull(),
        slug: text('slug').notNull().unique(),
        attractionType: text('attraction_type').notNull().default('landmark'), // 'theme_park' | 'tour' | 'show' | 'landmark' | 'museum' | 'pass'
        city: text('city').notNull(),
        country: text('country').notNull(),
        continent: text('continent'),
        description: text('description'),
        imageUrl: text('image_url'),
        rating: text('rating'),
        reviewCount: integer('review_count').default(0),
        // Structured bullet list of ticket rules (e.g. ["Timed-entry slot required", "Passport/ID mandatory", "Free cancellation up to 24h"])
        ticketRequirements: text('ticket_requirements').array(),
        sourceProvider: text('source_provider').notNull().default('manual'), // 'viator' | 'klook' | 'tiqets' | 'manual'
        externalAttractionId: text('external_attraction_id'),
        isFeatured: boolean('is_featured').notNull().default(false),
        isActive: boolean('is_active').notNull().default(true),
        createdAt: timestamp('created_at').notNull().defaultNow(),
        updatedAt: timestamp('updated_at').notNull().defaultNow(),
    },
    (table) => [
        index('attractions_city_idx').on(table.city),
        index('attractions_country_idx').on(table.country),
        index('attractions_type_idx').on(table.attractionType),
    ]
);

export const attractionPartnerDeals = pgTable(
    'attraction_partner_deals',
    {
        id: uuid('id').defaultRandom().primaryKey(),
        attractionId: uuid('attraction_id')
            .notNull()
            .references(() => attractions.id, { onDelete: 'cascade' }),
        brandId: uuid('brand_id')
            .notNull()
            .references(() => brands.id, { onDelete: 'cascade' }),
        // Links to `offers` table so every outbound redirect goes through /go/[offerId] + allowed_domains (Rule 1)
        offerId: uuid('offer_id')
            .notNull()
            .references(() => offers.id, { onDelete: 'cascade' }),
        partnerType: text('partner_type').notNull().default('affiliate'), // 'direct' | 'affiliate'
        ticketTierName: text('ticket_tier_name').notNull().default('Standard Entry'),
        originalPrice: text('original_price'),
        dealPrice: text('deal_price').notNull(),
        currency: text('currency').notNull().default('USD'),
        couponCode: text('coupon_code'),
        dealSummary: text('deal_summary'), // e.g. 'Instant confirmation • 10% off with code'
        // If false, UI automatically shows stackable Credit/Debit Card offers for this partner
        isCardSpecific: boolean('is_card_specific').notNull().default(false),
        cardExclusiveNote: text('card_exclusive_note'), // Populated if isCardSpecific = true
        isActive: boolean('is_active').notNull().default(true),
        updatedAt: timestamp('updated_at').notNull().defaultNow(),
    },
    (table) => [
        index('partner_deals_attraction_idx').on(table.attractionId),
        index('partner_deals_brand_idx').on(table.brandId),
    ]
);

export const cardBankOffers = pgTable(
    'card_bank_offers',
    {
        id: uuid('id').defaultRandom().primaryKey(),
        // Optional: match a specific booking partner brand (e.g. Klook, Viator); null = universal travel/forex offer
        partnerBrandId: uuid('partner_brand_id').references(() => brands.id, {
            onDelete: 'cascade',
        }),
        bankOrNetwork: text('bank_or_network').notNull(), // e.g. 'HDFC Bank Credit Cards', 'ICICI Debit & Credit', 'Zero-Forex Cards'
        cardType: text('card_type').notNull().default('credit_or_debit'), // 'credit' | 'debit' | 'credit_or_debit'
        offerHeadline: text('offer_headline').notNull(), // e.g. 'Extra 10% Instant Discount up to ₹1,000'
        promoCode: text('promo_code'),
        minSpendNote: text('min_spend_note'), // e.g. 'Min. booking ₹5,000'
        firstSeenAt: timestamp('first_seen_at', { withTimezone: true }).defaultNow().notNull(),
        lastVerifiedAt: timestamp('last_verified_at', { withTimezone: true }).defaultNow().notNull(),
        expiresAt: timestamp('expires_at', { withTimezone: true }),
        isActive: boolean('is_active').notNull().default(true),
        createdAt: timestamp('created_at').notNull().defaultNow(),
    },
    (table) => [index('card_bank_offers_partner_idx').on(table.partnerBrandId)]
);