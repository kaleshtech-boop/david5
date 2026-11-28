ALTER TABLE public.nvrs DROP CONSTRAINT nvrs_kind_check;
ALTER TABLE public.nvrs ADD CONSTRAINT nvrs_kind_check CHECK (kind IN ('hikvision', 'hifocus', 'cpplus', 'frigate', 'go2rtc', 'generic'));