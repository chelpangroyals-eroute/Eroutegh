import { useMemo, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertTriangle,
  ArrowUpRight,
  BadgeCheck,
  Bell,
  CarFront,
  ChevronRight,
  CircleHelp,
  Clock3,
  Compass,
  FileCheck2,
  Flag,
  Gauge,
  Gem,
  LocateFixed,
  MapPin,
  Menu,
  Navigation,
  Plus,
  Route as RouteIcon,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
  WalletCards,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { RouteMap, type RouteSignalMarker } from "@/components/RouteMap";
import { trpc } from "@/lib/trpc";
import { isSupportedEvidenceMime } from "@shared/safety";

const routes = [
  { id: "accra-kasoa", name: "Accra → Kasoa", meta: "22.6 km · 48 min", status: "steady", confidence: 92, color: "emerald" },
  { id: "tema-accra", name: "Tema → Accra CBD", meta: "27.4 km · 1h 06m", status: "slow", confidence: 87, color: "amber" },
  { id: "madina-37", name: "Madina → 37 Military", meta: "14.8 km · 38 min", status: "clear", confidence: 95, color: "sky" },
];

const reports = [
  { type: "Traffic", title: "Heavy merge near Mallam Junction", time: "12 min ago", tone: "amber", icon: Gauge },
  { type: "Road condition", title: "Potholes reported on George Walker Bush Hwy", time: "34 min ago", tone: "rose", icon: AlertTriangle },
  { type: "Verified route", title: "Community confirmed a calmer Kasoa corridor", time: "1 hr ago", tone: "emerald", icon: BadgeCheck },
];

function Logo() {
  return (
    <div className="flex items-center gap-3">
      <div className="brand-mark"><RouteIcon className="h-5 w-5" strokeWidth={2.5} /></div>
      <div>
        <div className="font-display text-[1.22rem] font-semibold tracking-tight text-slate-950">eroute<span className="text-[#e06b3c]">gh</span></div>
        <div className="text-[0.58rem] font-semibold uppercase tracking-[0.22em] text-slate-500">Move with confidence</div>
      </div>
    </div>
  );
}

function MapCanvas({ activeRoute, onSelectRoute }: { activeRoute: string; onSelectRoute: (id: string) => void }) {
  return (
    <div className="map-canvas relative min-h-[445px] overflow-hidden rounded-[1.6rem] border border-white/70 shadow-inner">
      <div className="map-grid absolute inset-0 opacity-70" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(255,255,255,.65),transparent_45%)]" />
      <div className="absolute left-[9%] top-[22%] text-[10px] font-bold uppercase tracking-[0.24em] text-slate-500/75">Greater Accra region</div>
      <div className="absolute right-[10%] top-[18%] rounded-full bg-white/80 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500 shadow-sm">Live community signals</div>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 800 450" preserveAspectRatio="none" aria-label="Illustrated route map of Greater Accra">
        <path d="M-20 360 C 100 330, 170 240, 290 270 S 470 410, 820 90" fill="none" stroke="#d4ddd6" strokeWidth="26" strokeLinecap="round" />
        <path d="M-20 360 C 100 330, 170 240, 290 270 S 470 410, 820 90" fill="none" stroke="#ffffff" strokeWidth="18" strokeLinecap="round" />
        <path d="M30 130 C 160 170, 230 230, 355 210 S 590 160, 825 260" fill="none" stroke="#d4ddd6" strokeWidth="20" strokeLinecap="round" />
        <path d="M30 130 C 160 170, 230 230, 355 210 S 590 160, 825 260" fill="none" stroke="#ffffff" strokeWidth="12" strokeLinecap="round" />
        <path d="M178 450 C 205 350, 310 290, 360 210 S 450 60, 520 -20" fill="none" stroke="#d4ddd6" strokeWidth="17" strokeLinecap="round" />
        <path d="M178 450 C 205 350, 310 290, 360 210 S 450 60, 520 -20" fill="none" stroke="#ffffff" strokeWidth="10" strokeLinecap="round" />
        <path d="M-20 360 C 100 330, 170 240, 290 270 S 470 410, 820 90" fill="none" stroke="#2d9171" strokeWidth="7" strokeLinecap="round" strokeDasharray="1 0" opacity=".92" />
        <path d="M30 130 C 160 170, 230 230, 355 210 S 590 160, 825 260" fill="none" stroke="#e3a53d" strokeWidth="6" strokeLinecap="round" opacity=".9" />
        <path d="M178 450 C 205 350, 310 290, 360 210 S 450 60, 520 -20" fill="none" stroke="#5294a8" strokeWidth="5" strokeLinecap="round" opacity=".8" />
      </svg>
      <button className="map-pin pin-accra" onClick={() => onSelectRoute("accra-kasoa")}><span /><strong>Accra CBD</strong></button>
      <button className="map-pin pin-kasoa" onClick={() => onSelectRoute("accra-kasoa")}><span /><strong>Kasoa</strong></button>
      <button className="map-pin pin-tema" onClick={() => onSelectRoute("tema-accra")}><span /><strong>Tema</strong></button>
      <button className="map-pin pin-madina" onClick={() => onSelectRoute("madina-37")}><span /><strong>Madina</strong></button>
      <div className="absolute bottom-5 left-5 flex flex-wrap gap-2 rounded-2xl border border-white/70 bg-white/80 p-2.5 shadow-lg backdrop-blur">
        <div className="map-legend"><span className="legend-dot bg-[#2d9171]" /> Clear</div>
        <div className="map-legend"><span className="legend-dot bg-[#e3a53d]" /> Slow</div>
        <div className="map-legend"><span className="legend-dot bg-[#d05c5c]" /> Caution</div>
      </div>
      <div className="absolute bottom-5 right-5 flex flex-col gap-2">
        <button className="map-control"><Plus className="h-4 w-4" /></button>
        <button className="map-control"><span className="h-4 w-4 text-lg leading-3">−</span></button>
        <button className="map-control"><LocateFixed className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

export default function Home() {
  const [activeRoute, setActiveRoute] = useState("accra-kasoa");
  const [mobileNav, setMobileNav] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportCategory, setReportCategory] = useState("traffic");
  const [reportText, setReportText] = useState("");
  const [locationConsent, setLocationConsent] = useState(false);
  const [coordinates, setCoordinates] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locationError, setLocationError] = useState("");
  const [reportSubmitted, setReportSubmitted] = useState(false);
  const [submissionError, setSubmissionError] = useState("");
  const [corroborationFeedback, setCorroborationFeedback] = useState("");
  const [rideOpen, setRideOpen] = useState(false);
  const [rideFeedback, setRideFeedback] = useState("");
  const [evidenceName, setEvidenceName] = useState("");
  const [evidenceData, setEvidenceData] = useState<{ name: string; mimeType: string; base64: string } | null>(null);
  const [evidenceVisibility, setEvidenceVisibility] = useState("review_only");
  const [operatorOpen, setOperatorOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const { isAuthenticated, user } = useAuth();
  const signalQuery = trpc.safety.visibleSignals.useQuery();
  const corroborateSignal = trpc.safety.corroborate.useMutation({ onSuccess: (result) => { void signalQuery.refetch(); setCorroborationFeedback(result.added ? "Verified. The original reporter earned +80 CED." : "You already verified this report."); }, onError: (error) => setCorroborationFeedback(error.message) });
  const profileQuery = trpc.members.me.useQuery(undefined, { enabled: isAuthenticated });
  const openRequestsQuery = trpc.rides.openRequests.useQuery(undefined, { enabled: operatorOpen });
  const rideActivityQuery = trpc.rides.myActivity.useQuery(undefined, { enabled: isAuthenticated && rideOpen });
  const notificationsQuery = trpc.notifications.list.useQuery(undefined, { enabled: isAuthenticated });
  const markNotificationRead = trpc.notifications.markRead.useMutation({ onSuccess: () => void notificationsQuery.refetch() });
  const rewardsQuery = trpc.rewards.history.useQuery(undefined, { enabled: isAuthenticated });
  const createRideRequestMutation = trpc.rides.request.useMutation({ onSuccess: () => void rideActivityQuery.refetch() });
  const createRideOfferMutation = trpc.rides.offer.useMutation({ onSuccess: () => void rideActivityQuery.refetch() });
  const updateRequestStatusMutation = trpc.rides.updateRequestStatus.useMutation({ onSuccess: () => void rideActivityQuery.refetch() });
  const updateOfferStatusMutation = trpc.rides.updateOfferStatus.useMutation({ onSuccess: () => void rideActivityQuery.refetch() });
  const completeOfferMutation = trpc.rides.completeOffer.useMutation({ onSuccess: () => void rideActivityQuery.refetch() });
  const uploadEvidenceMutation = trpc.safety.uploadEvidence.useMutation({ onSuccess: () => setReportSubmitted(true), onError: () => setSubmissionError("The report was saved, but the evidence upload could not be completed. Please try again with a smaller file.") });
  const submitSignal = trpc.safety.submitSignal.useMutation({ onSuccess: (result) => { if (evidenceData) uploadEvidenceMutation.mutate({ signalId: Number(result.id), filename: evidenceData.name, mimeType: evidenceData.mimeType, base64: evidenceData.base64, visibility: evidenceVisibility as "private" | "review_only" | "community_after_review" }); else setReportSubmitted(true); }, onError: () => setSubmissionError("We could not save this report. Please check your connection and try again.") });
  const liveSignals = useMemo<RouteSignalMarker[]>(() => (signalQuery.data ?? []).map((signal) => {
    const tone: RouteSignalMarker["tone"] = signal.category === "traffic" ? "amber" : signal.category === "danger_area" || signal.category === "checkpoint_concern" ? "rose" : "green";
    return { id: String(signal.id), title: signal.title, type: signal.category.replaceAll("_", " "), position: { lat: Number(signal.latitude), lng: Number(signal.longitude) }, tone, detail: `${signal.corroborationCount} corroborations · ${signal.reviewStatus}` };
  }), [signalQuery.data]);
  const requestLocationConsent = (checked: boolean) => {
    if (!checked) { setLocationConsent(false); setCoordinates(null); setLocationError(""); return; }
    if (!navigator.geolocation) { setLocationError("Location is not available in this browser."); return; }
    setLocationError("");
    navigator.geolocation.getCurrentPosition((position) => { setCoordinates({ latitude: position.coords.latitude, longitude: position.coords.longitude }); setLocationConsent(true); }, () => setLocationError("We could not verify your approximate location. Try again or use a trusted connection."), { enableHighAccuracy: false, maximumAge: 300000, timeout: 8000 });
  };
  const submitReport = () => {
    if (!coordinates) { setLocationError("Approximate location is required to help verify this report."); return; }
    submitSignal.mutate({ title: reportCategory === "checkpoint_concern" ? "Checkpoint concern" : "Community road signal", category: reportCategory === "evidence" ? "road_condition" : reportCategory as "traffic" | "danger_area" | "road_condition" | "checkpoint_concern" | "route_tip", latitude: coordinates.latitude.toFixed(6), longitude: coordinates.longitude.toFixed(6), routeName: "Greater Accra", description: reportText, consentToLocation: true, visibility: evidenceVisibility as "private" | "review_only" | "community_after_review" });
  };
  const handleEvidenceFile = async (file?: File) => {
    if (!file) return;
    if (!isSupportedEvidenceMime(file.type)) { setLocationError("Unsupported evidence type. Choose MP4, WebM, MOV, JPG, PNG, or WebP."); return; }
    if (file.size > 8 * 1024 * 1024) { setLocationError("Evidence files must be 8 MB or smaller."); return; }
    const base64 = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(",")[1] ?? ""); reader.onerror = () => reject(new Error("Unable to read evidence")); reader.readAsDataURL(file); });
    setEvidenceName(file.name); setEvidenceData({ name: file.name, mimeType: file.type || "application/octet-stream", base64 });
  };
  const openReport = () => { if (!isAuthenticated) startLogin(); else setReportOpen(true); };
  const requestRecurringRide = () => createRideRequestMutation.mutate({ origin: "Kasoa", destination: "Accra CBD", departureWindow: "07:00–08:00 weekdays", etaMinutes: 48 });
  const offerRecurringRide = () => { setRideFeedback(""); if (profileQuery.data?.verificationStatus !== "verified") { setRideFeedback("Complete identity verification before offering a ride."); return; } const request = openRequestsQuery.data?.find((item) => item.origin.toLowerCase().includes("kasoa") && item.destination.toLowerCase().includes("accra") && item.departureWindow.includes("07:00")); if (!request) { setRideFeedback("No compatible Kasoa → Accra request is open for this time window."); return; } createRideOfferMutation.mutate({ requestId: request.id, seatsAvailable: 1 }); };
  const openRide = () => { if (!isAuthenticated) startLogin(); else setRideOpen(true); };

  return (
    <div className="min-h-screen bg-[#f7f8f4] text-slate-900">
      <header className="border-b border-slate-200/75 bg-[#fbfcf9]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-5 lg:px-10">
          <Logo />
          <nav className="hidden items-center gap-1 rounded-full border border-slate-200 bg-white/70 p-1 md:flex">
            {["Explore", "Report", "Ride together", "Rewards"].map((item, index) => (
              <button key={item} onClick={() => { if (item === "Report") openReport(); if (item === "Ride together") openRide(); }} className={cn("rounded-full px-4 py-2 text-sm font-medium transition", index === 0 ? "bg-slate-950 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950")}>{item}</button>
            ))}
          </nav>
          <div className="hidden items-center gap-3 md:flex">
            <button onClick={() => { if (!isAuthenticated) startLogin(); else setNotificationsOpen(!notificationsOpen); }} className="relative rounded-full p-2.5 text-slate-500 transition hover:bg-white hover:text-slate-900"><Bell className="h-[18px] w-[18px]" />{(notificationsQuery.data?.filter((item) => !item.readAt).length ?? 0) > 0 && <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#e06b3c]" />}</button>
            <div className="flex items-center gap-2.5 rounded-full border border-slate-200 bg-white px-2 py-1.5 shadow-sm"><div className="avatar">SM</div><span className="pr-2 text-sm font-semibold">{user?.name?.split(" ")[0] || "Member"}</span></div>
          </div>
          <button className="rounded-full border border-slate-200 bg-white p-2.5 md:hidden" onClick={() => setMobileNav(!mobileNav)}>{mobileNav ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
          </div>
          {notificationsOpen && <div className="absolute right-5 top-[68px] z-40 w-[min(360px,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl"><div className="flex items-center justify-between px-2 py-1"><div className="text-sm font-bold text-slate-800">Notifications</div><span className="text-[10px] font-semibold uppercase tracking-[.12em] text-slate-400">{notificationsQuery.data?.filter((item) => !item.readAt).length ?? 0} unread</span></div>{notificationsQuery.isLoading ? <div className="p-3 text-xs text-slate-500">Loading notifications…</div> : notificationsQuery.isError ? <div className="p-3 text-xs text-[#9b4c46]">Notifications are temporarily unavailable.</div> : notificationsQuery.data?.length ? notificationsQuery.data.slice(0, 6).map((item) => <button key={item.id} onClick={() => { if (!item.readAt) markNotificationRead.mutate({ notificationId: item.id }); }} className={cn("mt-2 w-full rounded-xl p-3 text-left transition", item.readAt ? "bg-slate-50" : "bg-[#f0faf4]")}><div className="text-xs font-bold text-slate-800">{item.title}</div><div className="mt-1 text-xs leading-5 text-slate-500">{item.body}</div>{!item.readAt && <div className="mt-2 text-[10px] font-bold uppercase tracking-[.12em] text-[#287e63]">Tap to mark read</div>}</button>) : <div className="p-3 text-xs text-slate-500">You’re all caught up.</div>}</div>}
        {mobileNav && <div className="border-t border-slate-200 bg-white px-5 py-4 md:hidden"><div className="grid gap-2">{["Explore", "Report an incident", "Ride together", "Rewards wallet"].map((item) => <button key={item} onClick={() => { if (item === "Report an incident") openReport(); if (item === "Ride together") openRide(); setMobileNav(false); }} className="rounded-xl px-4 py-3 text-left text-sm font-semibold text-slate-700 hover:bg-slate-50">{item}</button>)}</div></div>}
      </header>

      <main className="mx-auto max-w-[1440px] px-5 py-8 lg:px-10 lg:py-10">
        <section className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div><div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#2d9171]"><span className="h-2 w-2 rounded-full bg-[#2d9171] shadow-[0_0_0_4px_rgba(45,145,113,.12)]" /> Community intelligence, Ghana</div><h1 className="font-display max-w-2xl text-4xl font-semibold leading-[1.05] tracking-[-0.045em] text-slate-950 md:text-5xl">Move through Ghana<br /><span className="text-[#2d9171]">with confidence.</span></h1><p className="mt-4 max-w-xl text-[15px] leading-7 text-slate-500">See what the road is saying right now. Compare conditions, choose calmer corridors, and contribute verified knowledge that keeps everyone moving.</p></div>
          <div className="flex items-center gap-2"><Button variant="outline" className="rounded-full border-slate-200 bg-white px-4 shadow-sm"><CircleHelp className="mr-2 h-4 w-4" /> How it works</Button><Button onClick={() => openReport()} className="rounded-full bg-[#e06b3c] px-5 text-white shadow-[0_8px_20px_rgba(224,107,60,.2)] hover:bg-[#c9572d]"><Flag className="mr-2 h-4 w-4" /> Report a road signal</Button></div>
        </section>

        <section className="grid gap-5 xl:grid-cols-[1fr_355px]">
          <div className="space-y-5">
            <Card className="overflow-hidden rounded-[1.65rem] border-0 bg-white shadow-[0_14px_45px_rgba(31,54,45,.07)]"><CardContent className="p-3 sm:p-4"><div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-2"><div><div className="flex items-center gap-2"><h2 className="font-display text-xl font-semibold tracking-tight">Route intelligence</h2><Badge className="border-0 bg-[#e9f5ef] text-[#287e63] hover:bg-[#e9f5ef]"><span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-[#2d9171]" /> Updating</Badge></div><p className="mt-1 text-sm text-slate-500">Greater Accra · Signals from the last 90 minutes</p></div><button className="flex items-center gap-1 text-sm font-semibold text-[#287e63] hover:text-[#1d5f4b]">Full map <ArrowUpRight className="h-4 w-4" /></button></div><RouteMap liveSignals={liveSignals} loading={signalQuery.isLoading} hasError={signalQuery.isError} onCorroborate={(signalId) => { setCorroborationFeedback(""); if (!isAuthenticated) startLogin(); else corroborateSignal.mutate({ signalId }); }} />{corroborationFeedback && <div className="mt-3 rounded-xl bg-[#f0faf4] px-3 py-2 text-xs font-semibold text-[#287e63]">{corroborationFeedback}</div>}</CardContent></Card>
            <div className="grid gap-5 md:grid-cols-3">{routes.map((item) => <button key={item.id} onClick={() => setActiveRoute(item.id)} className={cn("route-card text-left", activeRoute === item.id && "route-card-active")}><div className="mb-4 flex items-start justify-between"><div className={cn("route-icon", `route-${item.color}`)}><Navigation className="h-4 w-4" /></div><span className={cn("status-pill", item.status === "slow" ? "status-slow" : "status-clear")}>{item.status}</span></div><div className="font-display text-[17px] font-semibold tracking-tight">{item.name}</div><div className="mt-1 text-sm text-slate-500">{item.meta}</div><div className="mt-4 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[.12em] text-slate-400"><span>Confidence</span><span className="text-slate-700">{item.confidence}%</span></div><Progress value={item.confidence} className="mt-2 h-1.5 bg-slate-100 [&>div]:bg-[#2d9171]" /></button>)}</div>
          </div>

          <aside className="space-y-5">
            <Card className="overflow-hidden rounded-[1.65rem] border-0 bg-[#173c37] text-white shadow-[0_14px_45px_rgba(23,60,55,.18)]"><CardContent className="relative p-6"><div className="absolute -right-10 -top-16 h-40 w-40 rounded-full border-[22px] border-[#2d9171]/30" /><div className="relative"><div className="mb-8 flex items-center justify-between"><span className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-[#b5d9ca]"><WalletCards className="h-4 w-4" /> Your Cedicoin</span><Gem className="h-5 w-5 text-[#e3a53d]" /></div><div className="font-display text-4xl font-semibold tracking-tight">2,480 <span className="text-lg font-medium text-[#b5d9ca]">CED</span></div><p className="mt-2 text-sm text-[#b5d9ca]">+320 this month · Rank 14 in Accra</p><div className="mt-7 flex items-center justify-between rounded-2xl border border-white/10 bg-white/10 p-3"><div><div className="text-xs text-[#b5d9ca]">Next reward</div><div className="mt-1 text-sm font-semibold">Trusted mapper</div></div><div className="text-right"><div className="text-xs text-[#b5d9ca]">72%</div><Progress value={72} className="mt-1 h-1.5 w-20 bg-white/20 [&>div]:bg-[#e3a53d]" /></div></div><button className="mt-5 flex w-full items-center justify-center gap-1 text-sm font-semibold text-[#d2ece0] hover:text-white">View rewards history ({rewardsQuery.data?.length ?? 0}) <ChevronRight className="h-4 w-4" /></button>{rewardsQuery.data?.slice(0, 3).map((entry) => <div key={entry.id} className="mt-2 flex items-center justify-between rounded-xl bg-white/10 px-3 py-2 text-xs"><span className="text-[#d2ece0]">{entry.reason.replaceAll("_", " ")}</span><span className="font-bold text-[#e3a53d]">+{entry.amount} CED</span></div>)}</div></CardContent></Card>

            <Card className="rounded-[1.65rem] border-0 bg-white shadow-[0_14px_45px_rgba(31,54,45,.07)]"><CardHeader className="px-6 pb-3 pt-6"><div className="flex items-center justify-between"><CardTitle className="font-display text-xl tracking-tight">Community pulse</CardTitle><span className="text-xs font-semibold text-slate-400">Today</span></div></CardHeader><CardContent className="space-y-1 px-3 pb-4">{reports.map((report) => { const Icon = report.icon; return <div key={report.title} className="flex gap-3 rounded-2xl p-3 transition hover:bg-slate-50"><div className={cn("mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", report.tone === "amber" ? "bg-[#fff3da] text-[#c38b2b]" : report.tone === "rose" ? "bg-[#fce8e5] text-[#c75c53]" : "bg-[#e7f4ee] text-[#2d9171]")}><Icon className="h-4 w-4" /></div><div className="min-w-0"><div className="text-[11px] font-bold uppercase tracking-[.12em] text-slate-400">{report.type}</div><div className="mt-1 text-sm font-semibold leading-5 text-slate-800">{report.title}</div><div className="mt-1 text-xs text-slate-400">{report.time}</div></div></div> })}</CardContent></Card>

            <Card className="rounded-[1.65rem] border border-[#d8ebe0] bg-[#eef8f1] shadow-none"><CardContent className="p-5"><div className="flex items-start gap-3"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#2d9171] shadow-sm"><ShieldCheck className="h-5 w-5" /></div><div><div className="text-sm font-bold text-[#245d4b]">Safety-first by design</div><p className="mt-1.5 text-xs leading-5 text-[#4c7867]">Sensitive reports stay private until reviewed. Real-time enforcement locations are never shown publicly.</p></div></div></CardContent></Card>
          </aside>
        </section>

        <section className="mt-8 grid gap-5 lg:grid-cols-[1.2fr_.8fr]"><Card className="rounded-[1.65rem] border-0 bg-white shadow-[0_14px_45px_rgba(31,54,45,.07)]"><CardContent className="flex flex-col justify-between gap-6 p-6 sm:flex-row sm:items-center"><div className="flex items-start gap-4"><div className="feature-icon bg-[#fff0e9] text-[#e06b3c]"><CarFront className="h-5 w-5" /></div><div><div className="flex items-center gap-2"><h3 className="font-display text-xl font-semibold tracking-tight">Ride together, safely</h3><Badge variant="outline" className="border-[#e6cdbf] text-[10px] uppercase tracking-wider text-[#b55c39]">New</Badge></div><p className="mt-1.5 max-w-lg text-sm leading-6 text-slate-500">Find verified people travelling your route at your usual time. Share the journey, not your private details.</p></div></div><Button onClick={() => openRide()} className="shrink-0 rounded-full bg-slate-950 px-5 text-white hover:bg-slate-800">Find a ride <ArrowUpRight className="ml-2 h-4 w-4" /></Button></CardContent></Card><Card className="rounded-[1.65rem] border-0 bg-[#f2eee8] shadow-none"><CardContent className="flex items-center gap-4 p-6"><div className="feature-icon bg-white text-[#b26d45]"><Sparkles className="h-5 w-5" /></div><div><div className="font-display text-lg font-semibold tracking-tight text-slate-800">Your impact matters</div><p className="mt-1 text-sm text-slate-500">12 helpful signals this month</p></div><ChevronRight className="ml-auto h-5 w-5 text-slate-400" /></CardContent></Card></section>
        <section className="mt-5 grid gap-5 lg:grid-cols-[.9fr_1.1fr]"><Card className="rounded-[1.65rem] border-0 bg-white shadow-[0_14px_45px_rgba(31,54,45,.07)]"><CardContent className="p-6"><div className="flex items-start justify-between"><div><div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-[#2d9171]"><Users className="h-4 w-4" /> Member trust</div><h3 className="font-display text-xl font-semibold tracking-tight">{profileQuery.data?.name || "Member profile"}</h3><p className="mt-1 text-sm text-slate-500">{profileQuery.data ? `Contribution level ${profileQuery.data.contributionLevel} · ${profileQuery.data.routeHistoryCount} route signals` : "Trusted mapper · Greater Accra"}</p></div><Badge className="border-0 bg-[#e9f5ef] text-[#287e63] hover:bg-[#e9f5ef]"><BadgeCheck className="mr-1 h-3 w-3" /> {profileQuery.data?.verificationStatus === "verified" ? "Verified identity" : "Verification pending"}</Badge></div><div className="mt-6 grid grid-cols-3 gap-3"><div className="rounded-2xl bg-slate-50 p-3"><div className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">Signals</div><div className="mt-1 text-lg font-bold">24</div></div><div className="rounded-2xl bg-slate-50 p-3"><div className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">Corroborated</div><div className="mt-1 text-lg font-bold">18</div></div><div className="rounded-2xl bg-slate-50 p-3"><div className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">Route trust</div><div className="mt-1 text-lg font-bold">94%</div></div></div></CardContent></Card><Card className="rounded-[1.65rem] border-0 bg-[#173c37] text-white shadow-[0_14px_45px_rgba(23,60,55,.12)]"><CardContent className="flex flex-col justify-between gap-5 p-6 sm:flex-row sm:items-center"><div><div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-[#b5d9ca]"><RouteIcon className="h-4 w-4" /> For transport operators</div><h3 className="font-display text-xl font-semibold tracking-tight">See open passenger requests</h3><p className="mt-1.5 max-w-lg text-sm leading-6 text-[#b5d9ca]">Discover recurring route demand by destination and ETA without seeing private member details.</p></div><Button onClick={() => setOperatorOpen(true)} variant="outline" className="shrink-0 rounded-full border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white">Open operator view <ArrowUpRight className="ml-2 h-4 w-4" /></Button></CardContent></Card></section>
      </main>

      {operatorOpen && <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/35 p-4 backdrop-blur-sm sm:items-center"><div className="w-full max-w-2xl rounded-[1.7rem] bg-white p-6 shadow-2xl"><div className="flex items-start justify-between"><div><div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-[#2d9171]"><RouteIcon className="h-4 w-4" /> Operator view</div><h2 className="font-display text-2xl font-semibold tracking-tight">Route demand, without the noise</h2><p className="mt-2 text-sm leading-6 text-slate-500">See anonymous passenger demand and estimated timing for routes you already serve. Personal contact details remain hidden.</p></div><button className="rounded-full p-2 hover:bg-slate-100" onClick={() => setOperatorOpen(false)}><X className="h-5 w-5" /></button></div><div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">{openRequestsQuery.isLoading ? "Loading anonymized passenger requests…" : openRequestsQuery.isError ? "Passenger demand is temporarily unavailable." : openRequestsQuery.data?.length ? `${openRequestsQuery.data.length} open passenger requests are available for matching.` : "No open passenger requests yet. New demand will appear here after members publish recurring routes."}</div>{openRequestsQuery.data?.slice(0, 4).map((request) => <div key={request.id} className="mt-3 flex items-center justify-between rounded-2xl border border-[#cde6d8] bg-[#f0faf4] p-4 text-sm"><span className="font-semibold text-[#245d4b]">{request.origin} → {request.destination}</span><span className="text-xs text-slate-500">{request.departureWindow} · ETA {request.etaMinutes ?? "—"} min</span></div>)}<div className="mt-3 grid gap-3 sm:grid-cols-2"><div className="rounded-2xl border border-[#cde6d8] bg-[#f0faf4] p-4"><div className="flex items-center justify-between"><div className="text-sm font-bold text-[#245d4b]">Kasoa → Accra CBD</div><Badge className="border-0 bg-white text-[10px] text-[#287e63] hover:bg-white">High demand</Badge></div><div className="mt-3 flex items-center justify-between text-xs text-slate-500"><span>8 passenger requests</span><span>ETA 07:00–08:00</span></div><Button className="mt-4 w-full rounded-full bg-[#245d4b] text-white hover:bg-[#173c37]">View route demand</Button></div><div className="rounded-2xl border border-slate-200 p-4"><div className="flex items-center justify-between"><div className="text-sm font-bold text-slate-800">Tema → Accra CBD</div><Badge variant="outline" className="text-[10px] text-slate-500">Steady</Badge></div><div className="mt-3 flex items-center justify-between text-xs text-slate-500"><span>3 passenger requests</span><span>ETA 06:45–07:30</span></div><Button variant="outline" className="mt-4 w-full rounded-full border-slate-200">View route demand</Button></div></div><div className="mt-5 flex items-center gap-2 rounded-xl bg-[#fff8ed] p-3 text-xs leading-5 text-[#8c6a35]"><ShieldCheck className="h-4 w-4 shrink-0" /> Passenger identity and exact pickup points unlock only after a verified match.</div></div></div>}

      {rideOpen && <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/35 p-4 backdrop-blur-sm sm:items-center"><div className="w-full max-w-2xl rounded-[1.7rem] bg-white p-6 shadow-2xl"><div className="flex items-start justify-between"><div><div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-[#2d9171]"><Users className="h-4 w-4" /> Ride together</div><h2 className="font-display text-2xl font-semibold tracking-tight">Match your usual journey</h2><p className="mt-2 text-sm leading-6 text-slate-500">Choose a recurring route and time. Only verified members with compatible journeys appear in the first match list.</p></div><button className="rounded-full p-2 hover:bg-slate-100" onClick={() => setRideOpen(false)}><X className="h-5 w-5" /></button></div><div className="mt-6 grid gap-3 sm:grid-cols-3"><div className="rounded-2xl border border-slate-200 p-3"><div className="text-[10px] font-bold uppercase tracking-[.14em] text-slate-400">From</div><div className="mt-2 text-sm font-semibold">Kasoa</div></div><div className="rounded-2xl border border-slate-200 p-3"><div className="text-[10px] font-bold uppercase tracking-[.14em] text-slate-400">To</div><div className="mt-2 text-sm font-semibold">Accra CBD</div></div><div className="rounded-2xl border border-slate-200 p-3"><div className="text-[10px] font-bold uppercase tracking-[.14em] text-slate-400">Usual time</div><div className="mt-2 text-sm font-semibold">07:00 · weekdays</div></div></div>{rideActivityQuery.isLoading ? <div className="mt-5 rounded-2xl bg-slate-50 p-4 text-xs text-slate-500">Loading your carpool activity…</div> : rideActivityQuery.isError ? <div className="mt-5 rounded-2xl bg-[#fce8e5] p-4 text-xs text-[#9b4c46]">Your carpool activity is temporarily unavailable.</div> : (rideActivityQuery.data?.requests.length || rideActivityQuery.data?.offers.length) ? <div className="mt-5 rounded-2xl border border-[#cde6d8] bg-[#f0faf4] p-4 text-xs text-[#4c7867]">{rideActivityQuery.data.requests.length} request(s) · {rideActivityQuery.data.offers.length} offer(s) · status updates appear here after matching.</div> : null}<div className="mt-5 space-y-2">{rideActivityQuery.data?.requests.map((request) => <div key={`request-${request.id}`} className="flex items-center justify-between rounded-2xl border border-slate-200 p-3 text-xs"><div><div className="font-semibold text-slate-800">Your request · {request.origin} → {request.destination}</div><div className="mt-1 text-slate-500">{request.departureWindow} · {request.etaMinutes ?? "—"} min · {request.status}</div></div><div className="flex gap-2">{request.status === "open" && <button className="font-bold text-[#b55c39]" onClick={() => updateRequestStatusMutation.mutate({ requestId: request.id, status: "cancelled" })}>Cancel</button>}{request.status === "matched" && <button className="font-bold text-[#287e63]" onClick={() => updateRequestStatusMutation.mutate({ requestId: request.id, status: "completed" })}>Complete</button>}</div></div>)}{rideActivityQuery.data?.offers.map((offer) => <div key={`offer-${offer.id}`} className="flex items-center justify-between rounded-2xl border border-slate-200 p-3 text-xs"><div><div className="font-semibold text-slate-800">Your offer · {offer.seatsAvailable} seat(s)</div><div className="mt-1 text-slate-500">Request #{offer.requestId} · {offer.status}</div></div><div className="flex gap-2">{offer.status === "offered" && <button className="font-bold text-[#b55c39]" onClick={() => updateOfferStatusMutation.mutate({ offerId: offer.id, status: "declined" })}>Decline</button>}{offer.status === "accepted" && <button className="font-bold text-[#287e63]" onClick={() => completeOfferMutation.mutate({ offerId: offer.id })}>Complete</button>}</div></div>)}</div><div className="mt-6 divide-y divide-slate-100 rounded-2xl border border-slate-200"><div className="flex items-center gap-3 p-4"><div className="avatar">VM</div><div className="min-w-0 flex-1"><div className="flex items-center gap-2 text-sm font-bold">Verified member <Badge className="border-0 bg-[#e9f5ef] text-[10px] text-[#287e63] hover:bg-[#e9f5ef]"><BadgeCheck className="mr-1 h-3 w-3" /> Verified</Badge></div><div className="mt-1 text-xs text-slate-500">Kasoa → Accra CBD · arrives 07:52 · 4.9 route trust</div></div><Button onClick={offerRecurringRide} variant="outline" className="rounded-full border-slate-200 text-xs">{createRideOfferMutation.isPending ? "Saving…" : "Offer a seat"}</Button></div><div className="flex items-center gap-3 p-4"><div className="avatar bg-[#d8e8ef] text-[#356275]">RM</div><div className="min-w-0 flex-1"><div className="flex items-center gap-2 text-sm font-bold">Route member <Badge className="border-0 bg-[#fff3da] text-[10px] text-[#a87320] hover:bg-[#fff3da]"><Clock3 className="mr-1 h-3 w-3" /> Pending KYC</Badge></div><div className="mt-1 text-xs text-slate-500">Kasoa → Accra CBD · leaves 07:10 · 1 open seat</div></div><Button onClick={requestRecurringRide} variant="outline" className="rounded-full border-slate-200 text-xs">{createRideRequestMutation.isPending ? "Saving…" : "Request seat"}</Button></div></div>{rideFeedback && <div className="mt-3 rounded-xl bg-[#fff8ed] p-3 text-xs font-semibold text-[#8c6a35]">{rideFeedback}</div>}<div className="mt-5 flex items-center gap-2 rounded-xl bg-[#f0faf4] p-3 text-xs leading-5 text-[#4c7867]"><ShieldCheck className="h-4 w-4 shrink-0" /> Profiles and trip details remain limited until both people accept a match.</div></div></div>}

      {reportOpen && <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/35 p-4 backdrop-blur-sm sm:items-center"><div className="w-full max-w-lg rounded-[1.7rem] bg-white p-6 shadow-2xl"><div className="flex items-start justify-between"><div><div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-[#e06b3c]"><Flag className="h-4 w-4" /> New road signal</div><h2 className="font-display text-2xl font-semibold tracking-tight">Help someone travel safer</h2><p className="mt-2 text-sm leading-6 text-slate-500">Log a traffic hotspot or police checkpoint concern. Reports are reviewed before sensitive details can be shared, and video evidence is optional.</p></div><button className="rounded-full p-2 hover:bg-slate-100" onClick={() => setReportOpen(false)}><X className="h-5 w-5" /></button></div>{reportSubmitted ? <div className="mt-8 rounded-2xl border border-[#cde6d8] bg-[#f0faf4] p-5 text-center"><div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#2d9171] shadow-sm"><BadgeCheck className="h-6 w-6" /></div><h3 className="mt-3 font-display text-lg font-semibold text-[#245d4b]">Signal received for review</h3><p className="mt-1 text-sm leading-6 text-[#4c7867]">Thank you for helping another traveller. We’ll keep sensitive details private while the community team checks the report.</p><Button className="mt-4 rounded-full bg-[#245d4b] px-6 text-white hover:bg-[#173c37]" onClick={() => { setReportOpen(false); setReportSubmitted(false); }}>Done</Button></div> : <><div className="mt-6 grid grid-cols-2 gap-3">{[[AlertTriangle, "Traffic hotspot", "traffic"], [Video, "Video evidence", "evidence"], [MapPin, "Road condition", "road_condition"], [FileCheck2, "Police checkpoint", "checkpoint_concern"]].map(([Icon, label, value]) => <button key={label as string} onClick={() => setReportCategory(value as string)} className={cn("flex items-center gap-3 rounded-2xl border p-4 text-left text-sm font-semibold transition", reportCategory === value ? "border-[#2d9171] bg-[#f1f8f4] text-[#245d4b]" : "border-slate-200 text-slate-700 hover:border-[#2d9171] hover:bg-[#f1f8f4]")}><div className="rounded-xl bg-slate-100 p-2 text-slate-500"><Icon className="h-4 w-4" /></div>{label as string}</button>)}</div><Textarea value={reportText} onChange={(event) => setReportText(event.target.value)} className="mt-4 min-h-[92px] resize-none rounded-2xl border-slate-200" placeholder="What should other travellers know? Avoid names, faces, or details that could identify someone without consent." /><div className="mt-4 grid gap-3 sm:grid-cols-[1fr_170px]"><label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-3 text-sm font-semibold text-slate-700 transition hover:border-[#2d9171] hover:bg-[#f1f8f4]"><input className="sr-only" type="file" accept="image/*,video/*" onChange={(event) => { void handleEvidenceFile(event.target.files?.[0]); }} /><div className="rounded-xl bg-white p-2 text-[#e06b3c] shadow-sm"><Video className="h-4 w-4" /></div><span className="truncate">{evidenceName || "Add optional video evidence"}</span></label><select value={evidenceVisibility} onChange={(event) => setEvidenceVisibility(event.target.value)} className="rounded-2xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 outline-none focus:border-[#2d9171]"><option value="review_only">Review team only</option><option value="private">Only me</option><option value="community_after_review">Share after approval</option></select></div><label className="mt-4 flex items-start gap-3 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600"><Checkbox checked={locationConsent} onCheckedChange={(checked) => requestLocationConsent(checked === true)} className="mt-0.5" /><span>I consent to attaching my approximate location to help verify this signal. I understand precise enforcement locations are not published.</span></label><div className="mt-4 flex items-center gap-2 rounded-xl bg-[#fff8ed] p-3 text-xs leading-5 text-[#8c6a35]"><ShieldCheck className="h-4 w-4 shrink-0" /> {reportCategory === "checkpoint_concern" ? "Checkpoint concerns stay restricted until verified by the safety review team." : "Reports are reviewed before sensitive details can be shared publicly."}</div>{locationError && <div className="mt-3 rounded-xl bg-[#fce8e5] p-3 text-xs leading-5 text-[#9b4c46]">{locationError}</div>}{submissionError && <div className="mt-3 rounded-xl bg-[#fce8e5] p-3 text-xs leading-5 text-[#9b4c46]">{submissionError}</div>}<Button disabled={!reportText.trim() || !locationConsent || submitSignal.isPending} className="mt-5 w-full rounded-full bg-[#e06b3c] text-white hover:bg-[#c9572d] disabled:cursor-not-allowed disabled:opacity-50" onClick={submitReport}>Submit securely <ChevronRight className="ml-2 h-4 w-4" /></Button></>}</div></div>}
    </div>
  );
}
