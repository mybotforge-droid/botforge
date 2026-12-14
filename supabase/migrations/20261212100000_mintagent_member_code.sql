-- MintAgent: new member codes use MAG prefix (legacy TVP codes remain valid).

CREATE OR REPLACE FUNCTION public.generate_member_code()
RETURNS text
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  code text;
BEGIN
  LOOP
    code := 'MAG' || lpad((floor(random() * 999999)::int)::text, 6, '0');
    EXIT WHEN NOT EXISTS (SELECT 1 FROM profiles WHERE member_code = code);
  END LOOP;
  RETURN code;
END;
$$;