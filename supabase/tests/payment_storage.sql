-- Read-only regression checks against the actual connected database.
-- Every row must return passed = true. No customers or transactions are created.
WITH protected_tables AS (
  SELECT c.oid, c.relname, c.relrowsecurity
  FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relname IN ('payments', 'driver_payout_accounts')
), constraints AS (
  SELECT conname, pg_get_constraintdef(oid) AS definition
  FROM pg_constraint WHERE conrelid IN ('public.payments'::regclass, 'public.driver_payout_accounts'::regclass)
)
SELECT 'Both tables enforce row-level privacy' AS rule,
  (SELECT count(*) = 2 AND bool_and(relrowsecurity) FROM protected_tables) AS passed
UNION ALL SELECT 'Signed-out users cannot read either table',
  (SELECT count(*) = 2 AND bool_and(NOT has_table_privilege('anon', oid, 'SELECT')) FROM protected_tables)
UNION ALL SELECT 'Signed-in users cannot create or change payment/account records',
  (SELECT count(*) = 2 AND bool_and(NOT has_table_privilege('authenticated', oid, 'INSERT,UPDATE,DELETE,TRUNCATE')) FROM protected_tables)
UNION ALL SELECT 'Trusted processing can manage both tables',
  (SELECT count(*) = 2 AND bool_and(has_table_privilege('service_role', oid, 'SELECT') AND has_table_privilege('service_role', oid, 'INSERT') AND has_table_privilege('service_role', oid, 'UPDATE')) FROM protected_tables)
UNION ALL SELECT 'Payments use positive integer kobo',
  EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'payments' AND column_name = 'amount_kobo' AND data_type = 'bigint')
  AND EXISTS (SELECT 1 FROM constraints WHERE conname = 'payments_positive_amount' AND definition LIKE '%amount_kobo > 0%')
UNION ALL SELECT 'Payments accept only NGN',
  EXISTS (SELECT 1 FROM constraints WHERE conname = 'payments_ngn_only' AND definition = 'CHECK ((currency = ''NGN''::text))')
UNION ALL SELECT 'One payment per booking and unique Paystack reference',
  EXISTS (SELECT 1 FROM constraints WHERE conname = 'payments_booking_id_key' AND definition = 'UNIQUE (booking_id)')
  AND EXISTS (SELECT 1 FROM constraints WHERE conname = 'payments_paystack_reference_key' AND definition = 'UNIQUE (paystack_reference)')
UNION ALL SELECT 'Successful payments require verification time and provider transaction ID',
  EXISTS (SELECT 1 FROM constraints WHERE conname = 'payments_verified_success' AND definition LIKE '%success%' AND definition LIKE '%refunded%' AND definition LIKE '%verified_at IS NOT NULL%' AND definition LIKE '%paystack_transaction_id IS NOT NULL%')
UNION ALL SELECT 'Payment reads require the signed-in booking customer',
  (SELECT count(*) = 1 AND bool_and(cmd = 'SELECT' AND roles = ARRAY['authenticated']::name[] AND qual LIKE '%b.customer_id = ( SELECT auth.uid()%' AND qual LIKE '%b.id = payments.booking_id%')
   FROM pg_policies WHERE schemaname = 'public' AND tablename = 'payments')
UNION ALL SELECT 'Payout reads require the signed-in driver',
  (SELECT count(*) = 1 AND bool_and(cmd = 'SELECT' AND roles = ARRAY['authenticated']::name[] AND qual LIKE '%driver_id = ( SELECT auth.uid()%')
   FROM pg_policies WHERE schemaname = 'public' AND tablename = 'driver_payout_accounts')
UNION ALL SELECT 'Every payout code is unique',
  EXISTS (SELECT 1 FROM constraints WHERE conname = 'driver_payout_accounts_paystack_subaccount_code_key' AND definition = 'UNIQUE (paystack_subaccount_code)')
UNION ALL SELECT 'Existing bookings and profiles remain linked without cascading deletion',
  EXISTS (SELECT 1 FROM constraints WHERE conname = 'payments_booking_id_fkey' AND definition LIKE '%REFERENCES bookings(id) ON DELETE RESTRICT%')
  AND EXISTS (SELECT 1 FROM constraints WHERE conname = 'driver_payout_accounts_driver_id_fkey' AND definition LIKE '%REFERENCES profiles(id) ON DELETE RESTRICT%');