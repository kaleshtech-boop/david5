import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { FactoryProvider } from "@/components/factory/context";
import { FactoryShell } from "@/components/factory/shell";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  component: AuthenticatedLayout,
});
function AuthenticatedLayout() {
  return (
    <FactoryProvider>
      <FactoryShell><Outlet /></FactoryShell>
    </FactoryProvider>
  );
}
