-- PharmaL core schema. PostgreSQL 18 or later with PostGIS and citext.
-- Sized for a free host: photos, scans and uploaded files never reach the database.
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS citext;

-- 1. Tenants -------------------------------------------------------------
CREATE TYPE org_status    AS ENUM ('pending', 'verified', 'suspended');
CREATE TYPE member_role   AS ENUM ('owner', 'manager', 'staff');
CREATE TYPE branch_status AS ENUM ('draft', 'live', 'hidden');

CREATE TABLE organization (                    -- one pharmacy business, chain or independent
  id          uuid PRIMARY KEY DEFAULT uuidv7(),
  name        text NOT NULL,
  licence_no  text,
  status      org_status NOT NULL DEFAULT 'pending',
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE app_user (                        -- portal logins only; shoppers have no account
  id                uuid PRIMARY KEY DEFAULT uuidv7(),
  email             citext NOT NULL UNIQUE,
  email_verified    boolean NOT NULL DEFAULT false,
  full_name         text NOT NULL,
  image             text,
  is_platform_admin boolean NOT NULL DEFAULT false,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

-- The next three belong to Better Auth, the login library.
CREATE TABLE session (
  id         uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id    uuid NOT NULL REFERENCES app_user ON DELETE CASCADE,
  token      text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  ip_address text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX session_user_idx ON session (user_id);

CREATE TABLE account (                         -- how a user signs in, such as a Google account
  id                       uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id                  uuid NOT NULL REFERENCES app_user ON DELETE CASCADE,
  provider_id              text NOT NULL,
  account_id               text NOT NULL,
  access_token             text,
  refresh_token            text,
  id_token                 text,
  access_token_expires_at  timestamptz,
  refresh_token_expires_at timestamptz,
  scope                    text,
  password                 text,
  created_at               timestamptz NOT NULL DEFAULT now(),
  updated_at               timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider_id, account_id)
);
CREATE INDEX account_user_idx ON account (user_id);

CREATE TABLE verification (
  id         uuid PRIMARY KEY DEFAULT uuidv7(),
  identifier text NOT NULL,
  value      text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX verification_identifier_idx ON verification (identifier);

CREATE TABLE member (
  organization_id uuid NOT NULL REFERENCES organization ON DELETE CASCADE,
  user_id         uuid NOT NULL REFERENCES app_user ON DELETE CASCADE,
  role            member_role NOT NULL DEFAULT 'staff',
  PRIMARY KEY (organization_id, user_id)
);

CREATE TABLE branch (
  id               uuid PRIMARY KEY DEFAULT uuidv7(),
  organization_id  uuid NOT NULL REFERENCES organization ON DELETE CASCADE,
  name             text NOT NULL,
  address_line     text NOT NULL,
  city             text NOT NULL,
  country_code     char(2) NOT NULL,
  currency         char(3) NOT NULL,
  timezone         text NOT NULL,
  phone            text,
  opening_hours    jsonb NOT NULL DEFAULT '{}',
  location         geography(Point, 4326),
  pin_confirmed_at timestamptz,
  status           branch_status NOT NULL DEFAULT 'draft',
  UNIQUE (organization_id, id),
  CONSTRAINT live_branch_needs_confirmed_pin
    CHECK (status <> 'live' OR (location IS NOT NULL AND pin_confirmed_at IS NOT NULL))
);
CREATE INDEX branch_location_gix ON branch USING gist (location) WHERE status = 'live';
CREATE INDEX branch_city_idx     ON branch (country_code, city);

-- 2. Shared medicine catalogue ------------------------------------------
CREATE TYPE product_kind AS ENUM ('branded', 'generic');

CREATE TABLE medicine (                        -- same ingredient + strength + form
  id                 uuid PRIMARY KEY DEFAULT uuidv7(),
  generic_name       text NOT NULL,
  strength           text NOT NULL,
  form               text NOT NULL,
  needs_prescription boolean NOT NULL DEFAULT true,
  external_codes     jsonb NOT NULL DEFAULT '{}',
  UNIQUE (generic_name, strength, form)
);

CREATE TABLE product (                         -- what sits on the shelf
  id           uuid PRIMARY KEY DEFAULT uuidv7(),
  medicine_id  uuid NOT NULL REFERENCES medicine,
  kind         product_kind NOT NULL,
  brand_name   text,
  manufacturer text,
  pack_size    int NOT NULL CHECK (pack_size > 0),
  pack_unit    text NOT NULL,
  gtin         text UNIQUE,
  CONSTRAINT branded_needs_brand_name CHECK (kind = 'generic' OR brand_name IS NOT NULL)
);
CREATE INDEX product_medicine_idx ON product (medicine_id, kind);

-- Every spelling people and receipts use. Both apps download this list and match names on the device.
CREATE TABLE search_term (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  term        text NOT NULL,
  medicine_id uuid NOT NULL REFERENCES medicine ON DELETE CASCADE,
  product_id  uuid REFERENCES product ON DELETE CASCADE,
  source      text NOT NULL,
  UNIQUE NULLS NOT DISTINCT (term, medicine_id, product_id)
);

-- 3. Branch inventory ----------------------------------------------------
CREATE TYPE stock_status AS ENUM ('in_stock', 'low', 'out');

CREATE TABLE listing (                         -- one branch, one product, one price
  id              uuid PRIMARY KEY DEFAULT uuidv7(),
  organization_id uuid NOT NULL,
  branch_id       uuid NOT NULL,
  product_id      uuid NOT NULL REFERENCES product,
  price           numeric(12,2) NOT NULL CHECK (price > 0),
  units_per_price int NOT NULL CHECK (units_per_price > 0),
  unit_price      numeric(14,4) NOT NULL GENERATED ALWAYS AS (price / units_per_price) STORED,
  stock           stock_status NOT NULL DEFAULT 'in_stock',
  quantity        int CHECK (quantity >= 0),
  confirmed_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (branch_id, product_id, units_per_price),
  FOREIGN KEY (organization_id, branch_id)
    REFERENCES branch (organization_id, id) ON DELETE CASCADE
);
CREATE INDEX listing_product_idx ON listing (product_id, branch_id) WHERE stock <> 'out';

CREATE TABLE product_match (                   -- a pharmacy's own code or wording, remembered
  organization_id uuid NOT NULL REFERENCES organization ON DELETE CASCADE,
  their_key       text NOT NULL,
  product_id      uuid NOT NULL REFERENCES product,
  PRIMARY KEY (organization_id, their_key)
);

CREATE TABLE product_request (                 -- "not in the catalogue", decided by a platform admin
  id              uuid PRIMARY KEY DEFAULT uuidv7(),
  organization_id uuid NOT NULL REFERENCES organization ON DELETE CASCADE,
  requested_by    uuid NOT NULL REFERENCES app_user,
  details         jsonb NOT NULL,
  product_id      uuid REFERENCES product,     -- filled in when approved
  decided_at      timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- 4. Bulk imports --------------------------------------------------------
-- The portal reads, matches and checks the file in the browser. Only accepted rows arrive here,
-- in one request, and each keeps the old listing so the import can be undone.
CREATE TYPE import_mode AS ENUM ('update', 'replace');  -- replace: missing items arrive as quantity 0

CREATE TABLE import_job (
  id              uuid PRIMARY KEY DEFAULT uuidv7(),
  organization_id uuid NOT NULL REFERENCES organization ON DELETE CASCADE,
  uploaded_by     uuid NOT NULL REFERENCES app_user,
  file_name       text NOT NULL,
  mode            import_mode NOT NULL DEFAULT 'update',
  column_map      jsonb NOT NULL DEFAULT '{}',  -- reused for the next upload
  applied_at      timestamptz NOT NULL DEFAULT now(),
  undone_at       timestamptz
);

CREATE TABLE import_row (                      -- safe to delete once undo is no longer offered
  import_job_id   uuid NOT NULL REFERENCES import_job ON DELETE CASCADE,
  row_no          int NOT NULL,                -- the row number in their file
  branch_id       uuid NOT NULL REFERENCES branch ON DELETE CASCADE,
  product_id      uuid NOT NULL REFERENCES product,
  price           numeric(12,2) NOT NULL,
  units_per_price int NOT NULL,
  quantity        int,
  before          jsonb,                       -- the old listing; null when this row added it
  PRIMARY KEY (import_job_id, row_no)
);

-- 5. Tenant isolation ----------------------------------------------------
-- pharmal_portal: portal requests, always inside one organization.
-- pharmal_public: the shopper app. Reads the catalogue and the two public views, writes nothing.
-- pharmal_api:    what the API logs in as. Until it switches to one of the two, it can only sign
--                 people in and look up which pharmacies they belong to.
-- Never serve requests with the host's default user: it owns the tables and skips these rules.
-- Only pharmacy sign-up and platform admin code uses the owner's connection.
CREATE ROLE pharmal_portal NOLOGIN;
CREATE ROLE pharmal_public NOLOGIN;
CREATE ROLE pharmal_api    NOLOGIN NOINHERIT;  -- turn on with ALTER ROLE pharmal_api LOGIN PASSWORD '...'
GRANT pharmal_portal, pharmal_public TO pharmal_api;

CREATE FUNCTION app_org_id() RETURNS uuid LANGUAGE sql STABLE
  RETURN NULLIF(current_setting('app.org_id', true), '')::uuid;

ALTER TABLE organization  ENABLE ROW LEVEL SECURITY;
ALTER TABLE member        ENABLE ROW LEVEL SECURITY;
ALTER TABLE branch        ENABLE ROW LEVEL SECURITY;
ALTER TABLE listing       ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_match ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_request ENABLE ROW LEVEL SECURITY;
ALTER TABLE import_job    ENABLE ROW LEVEL SECURITY;
ALTER TABLE import_row    ENABLE ROW LEVEL SECURITY;

CREATE POLICY own_org ON organization  FOR SELECT TO pharmal_portal USING (id = app_org_id());
CREATE POLICY own_org ON member        TO pharmal_portal USING (organization_id = app_org_id());
CREATE POLICY own_org ON branch        TO pharmal_portal USING (organization_id = app_org_id());
CREATE POLICY own_org ON listing       TO pharmal_portal USING (organization_id = app_org_id());
CREATE POLICY own_org ON product_match TO pharmal_portal USING (organization_id = app_org_id());
CREATE POLICY own_org ON product_request TO pharmal_portal USING (organization_id = app_org_id());
CREATE POLICY own_org ON import_job    TO pharmal_portal USING (organization_id = app_org_id());
CREATE POLICY own_org ON import_row    TO pharmal_portal
  USING (EXISTS (SELECT 1 FROM import_job j WHERE j.id = import_job_id));

CREATE VIEW public_branch AS
SELECT b.id, b.organization_id, o.name AS pharmacy, b.name AS branch, b.address_line, b.city,
       b.country_code, b.currency, b.phone, b.opening_hours, b.timezone, b.location
FROM branch b
JOIN organization o ON o.id = b.organization_id
WHERE b.status = 'live' AND o.status = 'verified';

CREATE VIEW public_offer AS                    -- exact quantities stay private
SELECT l.id AS listing_id, b.id AS branch_id, b.organization_id, b.pharmacy, b.branch,
       b.address_line, b.city, b.location, b.currency,
       p.id AS product_id, p.medicine_id, p.kind, p.brand_name, p.manufacturer, p.pack_unit,
       l.price, l.units_per_price, l.unit_price, l.stock, l.confirmed_at
FROM listing l
JOIN public_branch b ON b.id = l.branch_id
JOIN product p       ON p.id = l.product_id
WHERE l.stock <> 'out';

GRANT SELECT ON medicine, product, search_term TO pharmal_portal, pharmal_public;
GRANT SELECT ON public_branch, public_offer TO pharmal_public;
GRANT SELECT ON organization TO pharmal_portal;
GRANT SELECT, INSERT, UPDATE, DELETE
  ON member, branch, listing, product_match, product_request, import_job, import_row TO pharmal_portal;

GRANT SELECT, INSERT, UPDATE, DELETE ON session, account, verification TO pharmal_api;
GRANT SELECT ON app_user, member, organization TO pharmal_api;
GRANT INSERT (id, email, email_verified, full_name, image, created_at, updated_at),
      UPDATE (email, email_verified, full_name, image, updated_at)
  ON app_user TO pharmal_api;                  -- not is_platform_admin: a login can never make itself admin
CREATE POLICY sign_in ON member       FOR SELECT TO pharmal_api USING (true);
CREATE POLICY sign_in ON organization FOR SELECT TO pharmal_api USING (true);
