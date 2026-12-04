CREATE TABLE public.payments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 booking_id uuid NOT NULL UNIQUE REFERENCES public.bookings(id) ON DELETE RESTRICT,
 amount_kobo bigint NOT NULL CONSTRAINT payments_positive_amount CHECK (amount_kobo > 0),
 currency text NOT NULL DEFAULT 'NGN' CONSTRAINT payments_ngn_only CHECK (currency = 'NGN'),
 paystack_reference text NOT NULL UNIQUE CONSTRAINT payments_reference_format CHECK (paystack_reference ~ '^[A-Za-z0-9.=-]+$'),
 status text NOT NULL DEFAULT 'pending' CONSTRAINT payments_valid_status CHECK (status IN ('pending','initialized','success','failed','refunded')),
 paystack_access_code text,
 paystack_authorization_url text,
 paystack_transaction_id bigint UNIQUE,
 mode text NOT NULL CONSTRAINT payments_valid_mode CHECK (mode IN ('test','live')),
 verified_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT payments_verified_success CHECK (status NOT IN ('success','refunded') OR (verified_at IS NOT NULL AND paystack_transaction_id IS NOT NULL))
);
GRANT SELECT ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
REVOKE ALL ON public.payments FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.payments FROM authenticated;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Riders read their own ride payments" ON public.payments FOR SELECT TO authenticated
 USING (EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = payments.booking_id AND b.customer_id = (SELECT auth.uid())));

CREATE TABLE public.driver_payout_accounts (
 driver_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE RESTRICT,
 paystack_subaccount_code text NOT NULL UNIQUE CONSTRAINT payout_subaccount_format CHECK (paystack_subaccount_code ~ '^ACCT_[A-Za-z0-9]+$'),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.driver_payout_accounts TO authenticated;
GRANT ALL ON public.driver_payout_accounts TO service_role;
REVOKE ALL ON public.driver_payout_accounts FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.driver_payout_accounts FROM authenticated;
ALTER TABLE public.driver_payout_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Drivers read their own payout code" ON public.driver_payout_accounts FOR SELECT TO authenticated
 USING (driver_id = (SELECT auth.uid()));

CREATE FUNCTION private.stamp_payment_storage() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
 IF TG_OP = 'UPDATE' THEN NEW.created_at := OLD.created_at; END IF;
 NEW.updated_at := now();
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.stamp_payment_storage() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.stamp_payment_storage() TO service_role;
CREATE TRIGGER payments_updated_at BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION private.stamp_payment_storage();
CREATE TRIGGER payout_accounts_updated_at BEFORE UPDATE ON public.driver_payout_accounts FOR EACH ROW EXECUTE FUNCTION private.stamp_payment_storage();