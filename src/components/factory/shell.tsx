import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { ShieldCheck, LayoutGrid, Users, Truck, Boxes, History, HardDrive, Bell, Search, ChevronRight, Activity, Menu, X, CircleHelp, ArrowUpRight, LogOut, Server } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useFactory } from "./context";
import { Pill } from "./common";
import { supabase } from "@/integrations/supabase/client";
import { localTime } from "@/lib/factory/data";

const nav = [
  { to: "/", name: "Live Wall", icon: LayoutGrid },
  { to: "/people", name: "People & Attendance", icon: Users },
  { to: "/vehicles", name: "Vehicles & ANPR", icon: Truck },
  { to: "/materials", name: "Materials & Counting", icon: Boxes },
  { to: "/playback", name: "Search & Playback", icon: History },
  { to: "/settings", name: "NVR & System", icon: HardDrive },
] as const;
export function FactoryShell({ children }: { children: ReactNode }) {
  const pathname = useLocation({ select: (location) => location.pathname });
  const { mode, cameras, nvrs, events } = useFactory();
  const navigate = useNavigate();
  const [mobile, setMobile] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [help, setHelp] = useState(false);
  const [query, setQuery] = useState("");
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const onlineNvrs = nvrs.filter((nvr) => nvr.status === "Online").length;
  return <>
    <aside className={`app-sidebar ${mobile ? "mobile-open" : ""}`}>
      <div className="brand"><div className="brand-mark"><ShieldCheck size={23} /></div><div><div className="text-[17px] font-semibold">FactoryGuard <span className="text-primary">AI</span></div><div className="text-[9px] text-muted-foreground mt-0.5">INTELLIGENCE. IN EVERY ZONE.</div></div><Button size="icon" variant="ghost" className="mobile-menu" aria-label="Close navigation" onClick={() => setMobile(false)}><X /></Button></div>
      <div className="mx-4 mb-7 border border-border rounded-md px-3 py-3"><div className="text-xs font-medium leading-snug">David Associates</div><div className="text-[10px] text-muted-foreground mt-1 leading-snug">Architecture, Consultation and Construction</div></div>
      <div className="nav-caption">WORKSPACE</div>
      <nav>{nav.map((item) => <Link key={item.to} to={item.to} className={`nav-link ${pathname === item.to ? "active" : ""}`} onClick={() => setMobile(false)}><item.icon size={17} /><span>{item.name}</span>{item.to === "/" && <span className="ml-auto text-[9px] bg-primary/15 px-1.5 py-0.5 rounded text-primary">{cameras.length}</span>}</Link>)}</nav>
      <div className="mt-auto">
        <div className="mx-5 mb-5 border border-border rounded-md p-3">
          <div className="flex items-center gap-2 text-xs"><Activity size={14} className="text-primary" />Secure live workspace</div>
          <div className="mt-2 text-[10px] text-muted-foreground">NVR connections <span className="float-right text-primary">{onlineNvrs} / {nvrs.length} online</span></div>
          <div className="mt-2 text-[10px] text-muted-foreground">Lovable AI <span className="float-right text-primary">Built in</span></div>
        </div>
        <Button variant="ghost" className="mx-4 mb-3 text-muted-foreground text-xs" onClick={() => setHelp(true)}><CircleHelp size={15} />Help & documentation<ArrowUpRight size={13} /></Button>
        <div className="border-t border-border p-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5"><div className="rounded-full size-8 flex items-center justify-center bg-secondary text-xs font-medium">AD</div><div className="text-xs">Administrator<div className="text-[10px] text-muted-foreground mt-0.5">Full access</div></div></div>
          <Button variant="ghost" size="icon" title="Sign out" aria-label="Sign out" onClick={async () => { await supabase.auth.signOut(); await navigate({ to: "/auth" }); }}><LogOut size={15} /></Button>
        </div>
      </div>
    </aside>
    <div className="app-main">
      <header className="app-topbar">
        <div className="flex items-center gap-3"><Button variant="ghost" size="icon" className="mobile-menu" aria-label="Open navigation" onClick={() => setMobile(true)}><Menu /></Button><span className="text-xs text-muted-foreground hide-mobile">Workspace</span><ChevronRight size={13} className="text-muted-foreground hide-mobile" /><span className="text-xs font-medium">{nav.find((n) => n.to === pathname)?.name ?? "FactoryGuard AI"}</span></div>
        <div className="flex items-center gap-5">
          <form className="topbar-search flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); navigate({ to: "/playback", search: { q: query } }); }}><Search size={15} className="text-muted-foreground" /><input aria-label="Global person search" placeholder="Search people, tags..." value={query} onChange={(e) => setQuery(e.target.value)} className="bg-transparent outline-none text-xs w-36" /><span className="text-[9px] text-muted-foreground border border-border px-1.5 py-0.5 rounded">↵</span></form>
          <span className="h-5 border-l border-border hide-mobile" /><Pill tone="info">{mode} mode</Pill>
          <Button variant="ghost" size="icon" title="Notifications" aria-label="Notifications" onClick={() => setNotifications(true)} className="relative"><Bell size={17} />{events.length > 0 && <span className="status-dot absolute right-2 top-2" />}</Button>
          <div className="topbar-time text-right text-[11px] font-mono">{localTime(now.toISOString())}<div className="text-[9px] text-muted-foreground mt-1">{new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric" }).format(now)} · IST</div></div>
        </div>
      </header>
      <main className="page-content">{children}</main>
      <footer className="mx-[30px] border-t border-border py-4 flex items-center justify-between gap-4 text-[10px] text-muted-foreground">
        <span className="flex gap-2 items-center"><span className="status-dot" />Authenticated session<span className="hide-mobile"> · Server permissions enforced</span></span>
        <span>Powered by <a href="https://kvid.shop/" target="_blank" rel="noreferrer" className="text-primary font-medium hover:underline">Kvid NextGen Tech</a><span className="hide-mobile"> · FactoryGuard AI v2.0.0</span></span>
      </footer>
    </div>
    <Dialog open={notifications} onOpenChange={setNotifications}>
      <DialogContent><DialogTitle>Notifications</DialogTitle><DialogDescription>Real detection events stored by your backend</DialogDescription>
        <div className="space-y-4 max-h-[55vh] overflow-auto">{events.slice(0, 20).map((event) => <div className="border-b border-border pb-3" key={event.id}><Pill tone={event.type === "system" ? "warning" : "info"}>{event.type}</Pill><p className="mt-2 text-xs">{event.title}</p><p className="text-[10px] text-muted-foreground mt-1">{event.details}</p></div>)}{!events.length && <p className="text-xs text-muted-foreground">No detection events have been recorded.</p>}</div>
      </DialogContent>
    </Dialog>
    <Dialog open={help} onOpenChange={setHelp}>
      <DialogContent><DialogTitle>FactoryGuard AI connections</DialogTitle><DialogDescription>Real NVR and AI operation</DialogDescription>
        <div className="text-sm text-muted-foreground space-y-3 leading-6">
          <p>Add your Hikvision, HiFocus, CP Plus, Frigate, or go2rtc recorder under NVR & System. Connection checks contact the configured address directly.</p>
          <p>Browsers cannot play RTSP directly. Use your NVR bridge to provide an HTTPS HLS (.m3u8) stream and a reachable snapshot URL for each camera.</p>
          <p>Lovable AI is built in and requires no Gemini, Grok, or other API key. AI runs only when you request an analysis; results are stored as detection events.</p>
        </div>
        <Button asChild variant="outline"><a href="https://kvid.shop/" target="_blank" rel="noreferrer"><Server />Kvid NextGen Tech<ArrowUpRight /></a></Button>
      </DialogContent>
    </Dialog>
  </>;
}
