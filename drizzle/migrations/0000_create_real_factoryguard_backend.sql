CREATE TYPE public.app_role AS ENUM ('admin', 'operator', 'viewer');

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  display_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;

CREATE OR REPLACE FUNCTION public.handle_new_factory_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, username, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)), NEW.raw_user_meta_data->>'display_name');
  IF NEW.email = 'admin@factoryguard.local' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_factory_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_factory_user();

CREATE TABLE public.nvrs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  kind text NOT NULL DEFAULT 'frigate' CHECK (kind IN ('frigate', 'go2rtc', 'generic')),
  base_url text NOT NULL,
  username text,
  password text,
  status text NOT NULL DEFAULT 'Untested' CHECK (status IN ('Online', 'Offline', 'Untested')),
  last_error text,
  last_checked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.nvrs TO authenticated;
GRANT ALL ON public.nvrs TO service_role;
ALTER TABLE public.nvrs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage NVRs" ON public.nvrs FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.cameras (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  name text NOT NULL,
  zone text NOT NULL,
  nvr_id uuid REFERENCES public.nvrs(id) ON DELETE SET NULL,
  stream_url text,
  snapshot_url text,
  ai_enabled boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'Offline' CHECK (status IN ('AI Active', 'Online', 'Offline')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cameras TO authenticated;
GRANT ALL ON public.cameras TO service_role;
ALTER TABLE public.cameras ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage cameras" ON public.cameras FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.workers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_code text UNIQUE NOT NULL,
  name text NOT NULL,
  role text NOT NULL,
  shift text NOT NULL DEFAULT 'Day · 08:00–17:00',
  reference_photo text,
  status text NOT NULL DEFAULT 'Absent' CHECK (status IN ('Present', 'Late', 'Absent', 'Overtime')),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workers TO authenticated;
GRANT ALL ON public.workers TO service_role;
ALTER TABLE public.workers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage workers" ON public.workers FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.vehicles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plate text UNIQUE NOT NULL,
  type text NOT NULL,
  vendor text NOT NULL,
  purpose text NOT NULL,
  status text NOT NULL DEFAULT 'Registered' CHECK (status IN ('Registered', 'On site', 'Loading', 'Unknown', 'Departed')),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vehicles TO authenticated;
GRANT ALL ON public.vehicles TO service_role;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage vehicles" ON public.vehicles FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.material_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_code text UNIQUE NOT NULL,
  material text NOT NULL,
  quantity numeric NOT NULL CHECK (quantity >= 0),
  unit text NOT NULL DEFAULT 'items',
  vehicle_id uuid REFERENCES public.vehicles(id) ON DELETE SET NULL,
  camera_id uuid REFERENCES public.cameras(id) ON DELETE SET NULL,
  activity text NOT NULL,
  shift text NOT NULL DEFAULT 'Day' CHECK (shift IN ('Day', 'Night')),
  occurred_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.material_events TO authenticated;
GRANT ALL ON public.material_events TO service_role;
ALTER TABLE public.material_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage material events" ON public.material_events FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.detection_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  camera_id uuid REFERENCES public.cameras(id) ON DELETE CASCADE,
  worker_id uuid REFERENCES public.workers(id) ON DELETE SET NULL,
  vehicle_id uuid REFERENCES public.vehicles(id) ON DELETE SET NULL,
  type text NOT NULL CHECK (type IN ('person', 'vehicle', 'material', 'system')),
  title text NOT NULL,
  details text,
  confidence numeric CHECK (confidence IS NULL OR (confidence >= 0 AND confidence <= 1)),
  snapshot_url text,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  occurred_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.detection_events TO authenticated;
GRANT ALL ON public.detection_events TO service_role;
ALTER TABLE public.detection_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage detection events" ON public.detection_events FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.system_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  recording_destination text NOT NULL DEFAULT 'Local / Internal',
  recording_path text NOT NULL DEFAULT '/factoryguard/recordings',
  retention_days integer NOT NULL DEFAULT 30 CHECK (retention_days IN (7, 14, 30, 60, 90)),
  save_snapshots boolean NOT NULL DEFAULT true,
  keep_logs boolean NOT NULL DEFAULT true,
  ai_model text NOT NULL DEFAULT 'openai/gpt-6-astra',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.system_settings TO authenticated;
GRANT ALL ON public.system_settings TO service_role;
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage system settings" ON public.system_settings FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
INSERT INTO public.system_settings (id) VALUES (1);