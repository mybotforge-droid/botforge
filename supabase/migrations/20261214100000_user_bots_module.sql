-- User-owned bots: catalog, avatars, purchases, earnings ledger

CREATE TABLE public.bot_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  skills jsonb NOT NULL DEFAULT '[]'::jsonb,
  icon text NOT NULL DEFAULT 'bot',
  price numeric(14, 2) NOT NULL CHECK (price >= 0),
  daily_earnings numeric(14, 2) NOT NULL CHECK (daily_earnings >= 0),
  duration_days integer NOT NULL DEFAULT 90 CHECK (duration_days > 0),
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.bot_avatars (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  image_url text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TYPE public.user_bot_status AS ENUM ('active', 'paused', 'completed', 'inactive');

CREATE TABLE public.user_bots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  bot_type_id uuid NOT NULL REFERENCES public.bot_types (id),
  bot_name text NOT NULL,
  normalized_bot_name text NOT NULL,
  avatar_id uuid NOT NULL REFERENCES public.bot_avatars (id),
  purchase_price numeric(14, 2) NOT NULL,
  daily_earnings_snapshot numeric(14, 2) NOT NULL,
  duration_days_snapshot integer NOT NULL,
  status public.user_bot_status NOT NULL DEFAULT 'active',
  ends_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, normalized_bot_name)
);

CREATE INDEX user_bots_user_created ON public.user_bots (user_id, created_at DESC);
CREATE INDEX user_bots_user_status ON public.user_bots (user_id, status);

CREATE TABLE public.earnings_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  bot_id uuid NOT NULL REFERENCES public.user_bots (id) ON DELETE CASCADE,
  transaction_type text NOT NULL,
  amount numeric(14, 2) NOT NULL,
  description text,
  reference text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX earnings_transactions_bot ON public.earnings_transactions (bot_id, created_at DESC);

-- Keep normalized_bot_name in sync
CREATE OR REPLACE FUNCTION public.user_bots_normalize_name()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.normalized_bot_name := lower(trim(NEW.bot_name));
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER user_bots_normalize_name_trg
  BEFORE INSERT OR UPDATE OF bot_name ON public.user_bots
  FOR EACH ROW
  EXECUTE FUNCTION public.user_bots_normalize_name();

-- Atomic purchase: wallet debit + insert user_bot (service role only)
CREATE OR REPLACE FUNCTION public.purchase_user_bot(
  p_user_id uuid,
  p_bot_id uuid,
  p_bot_name text,
  p_bot_type_id uuid,
  p_avatar_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing uuid;
  v_type public.bot_types%ROWTYPE;
  v_avatar public.bot_avatars%ROWTYPE;
  v_norm text;
  v_ends timestamptz;
BEGIN
  SELECT id INTO v_existing
  FROM user_bots
  WHERE id = p_bot_id AND user_id = p_user_id;

  IF FOUND THEN
    RETURN v_existing;
  END IF;

  v_norm := lower(trim(p_bot_name));

  IF length(v_norm) < 3 OR length(trim(p_bot_name)) > 40 THEN
    RAISE EXCEPTION 'invalid_bot_name';
  END IF;

  IF EXISTS (
    SELECT 1 FROM user_bots
    WHERE user_id = p_user_id AND normalized_bot_name = v_norm
  ) THEN
    RAISE EXCEPTION 'duplicate_name';
  END IF;

  SELECT * INTO v_type
  FROM bot_types
  WHERE id = p_bot_type_id AND is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'invalid_bot_type';
  END IF;

  SELECT * INTO v_avatar
  FROM bot_avatars
  WHERE id = p_avatar_id AND is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'invalid_avatar';
  END IF;

  IF EXISTS (
    SELECT 1 FROM wallet_ledger
    WHERE user_id = p_user_id
      AND entry_type = 'user_bot_purchase'
      AND reference_id = p_bot_id::text
  ) THEN
    RAISE EXCEPTION 'purchase_inconsistent';
  END IF;

  PERFORM public.wallet_apply(
    p_user_id,
    'deposit'::public.wallet_bucket,
    -v_type.price,
    'user_bot_purchase',
    p_bot_id::text,
    jsonb_build_object(
      'bot_type_id', p_bot_type_id,
      'bot_type_slug', v_type.slug,
      'bot_name', trim(p_bot_name)
    )
  );

  v_ends := now() + (v_type.duration_days || ' days')::interval;

  INSERT INTO user_bots (
    id,
    user_id,
    bot_type_id,
    bot_name,
    normalized_bot_name,
    avatar_id,
    purchase_price,
    daily_earnings_snapshot,
    duration_days_snapshot,
    status,
    ends_at
  )
  VALUES (
    p_bot_id,
    p_user_id,
    p_bot_type_id,
    trim(p_bot_name),
    v_norm,
    p_avatar_id,
    v_type.price,
    v_type.daily_earnings,
    v_type.duration_days,
    'active',
    v_ends
  );

  RETURN p_bot_id;
EXCEPTION
  WHEN unique_violation THEN
    RAISE EXCEPTION 'duplicate_name';
END;
$$;

REVOKE ALL ON FUNCTION public.purchase_user_bot(uuid, uuid, text, uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.purchase_user_bot(uuid, uuid, text, uuid, uuid) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.purchase_user_bot(uuid, uuid, text, uuid, uuid) TO service_role;

-- Seed bot types (exact catalog)
INSERT INTO public.bot_types (name, slug, description, skills, icon, price, daily_earnings, duration_days, sort_order)
VALUES
  (
    'Data Entry Bot',
    'data-entry',
    'Automates data encoding, processing, and form management tasks.',
    '["Data encoding","Data processing","Form management","Data cleaning"]'::jsonb,
    'keyboard',
    300,
    50,
    90,
    1
  ),
  (
    'Marketing Bot',
    'marketing',
    'Runs social campaigns, schedules content, and generates leads automatically.',
    '["Social media automation","Campaign management","Lead generation","Content scheduling"]'::jsonb,
    'megaphone',
    700,
    120,
    90,
    2
  ),
  (
    'Web Designer Bot',
    'web-designer',
    'Designs landing pages and maintains websites with consistent UI quality.',
    '["Website design","Landing pages","UI/UX design","Website maintenance"]'::jsonb,
    'layout',
    1500,
    250,
    90,
    3
  ),
  (
    'Architect Bot',
    'architect',
    'Supports project planning, blueprint prep, and architectural visualization.',
    '["Project planning","Architectural design","Blueprint preparation","3D visualization"]'::jsonb,
    'blueprint',
    3000,
    500,
    90,
    4
  ),
  (
    'Crypto Trader Bot',
    'crypto-trader',
    'Analyzes market data and executes trading strategies automatically.',
    '["Market analysis","Trading signals","Automated execution","Risk monitoring"]'::jsonb,
    'candlestick',
    5000,
    833.33,
    90,
    5
  ),
  (
    'AI Content Creator Bot',
    'ai-content-creator',
    'Creates articles, scripts, and social content optimized for reach.',
    '["Article writing","Video script generation","Social media content","SEO optimization"]'::jsonb,
    'sparkles',
    10000,
    1670,
    90,
    6
  ),
  (
    'E-Commerce Bot',
    'e-commerce',
    'Manages listings, inventory, orders, and customer support workflows.',
    '["Product listing management","Inventory monitoring","Order processing","Customer support automation"]'::jsonb,
    'shopping-cart',
    20000,
    3350,
    90,
    7
  ),
  (
    'Business Automation Bot',
    'business-automation',
    'Connects platforms and automates CRM, email, and reporting workflows.',
    '["Workflow automation","CRM management","Email automation","Platform integrations","Business reporting"]'::jsonb,
    'workflow',
    40000,
    6670,
    90,
    8
  ),
  (
    'AI Developer Bot',
    'ai-developer',
    'Generates code, integrates APIs, and assists with deployment pipelines.',
    '["Code generation","API integrations","Database development","Debugging","Deployment"]'::jsonb,
    'code',
    60000,
    10000,
    90,
    9
  );

INSERT INTO public.bot_avatars (name, image_url, sort_order)
VALUES
  ('Smiling', '/avatars/Neon%20Smiling%20Robot%20Avatar.png', 1),
  ('Cyber', '/avatars/Neon%20Cyber%20Robot%20Avatar.png', 2),
  ('Cyber Cat', '/avatars/Neon%20Cyber%20Cat%20Robot%20Avatar.png', 3),
  ('Glossy', '/avatars/Glossy%20Neon%20Robot%20Avatar.png', 4),
  ('Winking', '/avatars/Neon%20Winking%20Robot%20Avatar.png', 5);

-- RLS
ALTER TABLE public.bot_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bot_avatars ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_bots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.earnings_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY bot_types_select_authenticated
  ON public.bot_types FOR SELECT TO authenticated USING (true);

CREATE POLICY bot_avatars_select_authenticated
  ON public.bot_avatars FOR SELECT TO authenticated USING (true);

CREATE POLICY user_bots_select_own
  ON public.user_bots FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY earnings_transactions_select_own
  ON public.earnings_transactions FOR SELECT TO authenticated
  USING (auth.uid() = user_id);