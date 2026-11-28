import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
  ShieldCheck,
  LayoutGrid,
  Users,
  Truck,
  Boxes,
  History,
  HardDrive,
  ChevronDown,
  Bell,
  Search,
  ChevronRight,
  Activity,
  Menu,
  X,
  CircleHelp,
  ArrowUpRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useFactory } from "./context";
import { Pill } from "./common";
const nav = [
  { to: "/", name: "Live Wall", icon: LayoutGrid },
  { to: "/people", name: "People & Attendance", icon: Users },
  { to: "/vehicles", name: "Vehicles & ANPR", icon: Truck },
  { to: "/materials", name: "Materials & Counting", icon: Boxes },
  { to: "/playback", name: "Search & Playback", icon: History },
  { to: "/settings", name: "Storage & System", icon: HardDrive },
] as const;
export function FactoryShell({ children }: { children: ReactNode }) {
  const pathname = useLocation({ select: (location) => location.pathname });
  const { mode } = useFactory();
  const navigate = useNavigate();
  const [mobile, setMobile] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [help, setHelp] = useState(false);
  const [query, setQuery] = useState("");
  return (
    <>
      <aside className={`app-sidebar ${mobile ? "mobile-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            <ShieldCheck size={23} />
          </div>
          <div>
            <div className="text-[17px] font-semibold">
              FactoryGuard <span className="text-primary">AI</span>
            </div>
            <div className="text-[9px] text-muted-foreground mt-0.5">
              INTELLIGENCE. IN EVERY ZONE.
            </div>
          </div>
          <Button
            size="icon"
            variant="ghost"
            className="mobile-menu"
            aria-label="Close navigation"
            onClick={() => setMobile(false)}
          >
            <X />
          </Button>
        </div>
        <div className="mx-4 mb-7 border border-border rounded-md px-3 py-3 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium leading-snug">David Associates</div>
            <div className="text-[10px] text-muted-foreground mt-1 leading-snug">
              Architecture, Consultation and Construction
            </div>
          </div>
          <span title="Current facility">
            <ChevronDown size={13} className="text-muted-foreground" />
          </span>
        </div>
        <div className="nav-caption">WORKSPACE</div>
        <nav>
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`nav-link ${pathname === item.to ? "active" : ""}`}
              onClick={() => setMobile(false)}
            >
              <item.icon size={17} />
              <span>{item.name}</span>
              {item.to === "/" && (
                <span className="ml-auto text-[9px] bg-primary/15 px-1.5 py-0.5 rounded text-primary">
                  6
                </span>
              )}
            </Link>
          ))}
        </nav>
        <div className="mt-auto">
          <div className="mx-5 mb-5 border border-border rounded-md p-3">
            <div className="flex items-center gap-2 text-xs">
              <Activity size={14} className="text-primary" />
              System operational
            </div>
            <div className="mt-2 text-[10px] text-muted-foreground">
              Edge bridge <span className="float-right text-warning">Not connected</span>
            </div>
            <div className="mt-2 text-[10px] text-muted-foreground">
              Running in {mode.toLowerCase()} mode
            </div>
          </div>
          <Button
            variant="ghost"
            className="mx-4 mb-5 text-muted-foreground text-xs"
            onClick={() => setHelp(true)}
          >
            <CircleHelp size={15} />
            Help & documentation
            <ArrowUpRight size={13} />
          </Button>
          <div className="border-t border-border p-4 flex items-center gap-10">
            <div className="flex items-center gap-2.5">
              <div className="rounded-full size-8 flex items-center justify-center bg-secondary text-xs font-medium">
                RK
              </div>
              <div className="text-xs">
                Raja Kalesh
                <div className="text-[10px] text-muted-foreground mt-0.5">Demo administrator</div>
              </div>
            </div>
          </div>
        </div>
      </aside>
      <div className="app-main">
        <header className="app-topbar">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="mobile-menu"
              aria-label="Open navigation"
              onClick={() => setMobile(true)}
            >
              <Menu />
            </Button>
            <span className="text-xs text-muted-foreground hide-mobile">Workspace</span>
            <ChevronRight size={13} className="text-muted-foreground hide-mobile" />
            <span className="text-xs font-medium">
              {nav.find((n) => n.to === pathname)?.name ?? "FactoryGuard AI"}
            </span>
          </div>
          <div className="flex items-center gap-5">
            <form
              className="topbar-search flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                navigate({ to: "/playback", search: { q: query } });
              }}
            >
              <Search size={15} className="text-muted-foreground" />
              <input
                aria-label="Global person search"
                placeholder="Search people, tags..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="bg-transparent outline-none text-xs w-36"
              />
              <span className="text-[9px] text-muted-foreground border border-border px-1.5 py-0.5 rounded">
                ↵
              </span>
            </form>
            <span className="h-5 border-l border-border hide-mobile" />
            <Pill tone="info">{mode} mode</Pill>
            <Button
              variant="ghost"
              size="icon"
              title="Notifications"
              aria-label="Notifications"
              onClick={() => setNotifications(true)}
              className="relative"
            >
              <Bell size={17} />
              <span className="status-dot absolute right-2 top-2" />
            </Button>
            <div className="topbar-time text-right text-[11px] font-mono">
              14:32:08<div className="text-[9px] text-muted-foreground mt-1">28 Nov 2026 · IST</div>
            </div>
          </div>
        </header>
        <main className="page-content">{children}</main>
        <footer className="mx-[30px] border-t border-border py-4 flex items-center justify-between gap-4 text-[10px] text-muted-foreground">
          <span className="flex gap-2 items-center">
            <span className="status-dot" />
            All systems monitored<span className="hide-mobile">· Last synced 2 seconds ago</span>
          </span>
          <span>
            FactoryGuard AI <span className="hide-mobile">· v1.0.0</span>
          </span>
        </footer>
      </div>
      <Dialog open={notifications} onOpenChange={setNotifications}>
        <DialogContent>
          <DialogTitle>Notifications</DialogTitle>
          <DialogDescription>Sample alerts · Today</DialogDescription>
          <div className="space-y-5">
            <div>
              <Pill tone="warning">Needs attention</Pill>
              <p className="mt-2">Dispatch Area camera is offline.</p>
              <p className="text-xs text-muted-foreground mt-1">Last signal received at 14:21:03</p>
            </div>
            <div>
              <Pill tone="warning">Unknown vehicle</Pill>
              <p className="mt-2 font-mono">TN 30 BK 7712</p>
              <Button
                className="mt-3"
                onClick={() => {
                  setNotifications(false);
                  navigate({ to: "/vehicles" });
                }}
              >
                Review vehicle
                <ArrowUpRight />
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={help} onOpenChange={setHelp}>
        <DialogContent>
          <DialogTitle>FactoryGuard AI support</DialogTitle>
          <DialogDescription>Factory surveillance & operations</DialogDescription>
          <p className="text-sm text-muted-foreground">
            This workspace uses sample detections and camera images. Live RTSP, face recognition,
            ANPR, and material counting require your external camera-processing service. Demo edits
            last for this session.
          </p>
          <Button asChild variant="outline">
            <a href="https://docs.lovable.dev/features/cloud" target="_blank" rel="noreferrer">
              Lovable Cloud documentation
              <ArrowUpRight />
            </a>
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
