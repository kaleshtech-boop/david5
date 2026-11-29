ALTER TABLE public.cameras ADD COLUMN brand text NOT NULL DEFAULT 'hikvision';
ALTER TABLE public.cameras ADD COLUMN ip_address text;
ALTER TABLE public.cameras ADD COLUMN username text;
ALTER TABLE public.cameras ADD COLUMN password text;
ALTER TABLE public.cameras ADD COLUMN channel integer;
ALTER TABLE public.nvrs ADD COLUMN channels integer NOT NULL DEFAULT 8;