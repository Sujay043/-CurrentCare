CREATE TABLE IF NOT EXISTS public.service_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key uuid NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  request_type text NOT NULL CHECK (request_type IN ('service', 'quote')),
  full_name varchar(120) NOT NULL CHECK (char_length(btrim(full_name)) >= 5),
  phone varchar(10) NOT NULL CHECK (phone ~ '^[0-9]{10}$'),
  email varchar(254) NOT NULL CHECK (
    char_length(btrim(email)) >= 3
    AND btrim(email) ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  ),
  service_category text NOT NULL CHECK (
    service_category IN ('electrical', 'plumbing', 'maintenance')
  ),
  description varchar(3000) NOT NULL CHECK (char_length(btrim(description)) >= 20),
  street_address varchar(250) NOT NULL CHECK (char_length(btrim(street_address)) >= 1),
  city text NOT NULL CHECK (
    city IN (
      'Dallas',
      'Fort Worth',
      'Arlington',
      'Plano',
      'Irving',
      'Frisco',
      'Richardson'
    )
  ),
  zip_code varchar(5) NOT NULL CHECK (zip_code ~ '^[0-9]{5}$'),
  preferred_date date NOT NULL,
  preferred_time_window text NOT NULL CHECK (
    preferred_time_window IN ('flexible', 'morning', 'afternoon', 'late_afternoon')
  ),
  notification_status text NOT NULL DEFAULT 'pending' CHECK (
    notification_status IN ('pending', 'sent', 'failed')
  ),
  notification_sent_at timestamptz,
  notification_error_code varchar(60)
);

ALTER TABLE public.service_requests ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.service_requests FROM anon, authenticated;
