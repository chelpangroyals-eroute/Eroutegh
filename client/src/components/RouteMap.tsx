import { useEffect, useState } from "react";
import { LocateFixed, Plus, ShieldAlert, X } from "lucide-react";
import { MapView } from "@/components/Map";
import { cn } from "@/lib/utils";

export type RouteSignalMarker = { id: string; title: string; type: string; category?: string; position: { lat: number; lng: number }; tone: "amber" | "green" | "rose"; detail: string };

const signals: RouteSignalMarker[] = [
  { id: "mallam", title: "Heavy merge", type: "Traffic", position: { lat: 5.566, lng: -0.271 }, tone: "amber", detail: "Community signal · 12 min ago" },
  { id: "kasoa", title: "Calmer corridor", type: "Safer route", position: { lat: 5.534, lng: -0.413 }, tone: "green", detail: "92% confidence · 48 min" },
  { id: "tema", title: "Road caution", type: "Road condition", position: { lat: 5.669, lng: 0.017 }, tone: "rose", detail: "Review in progress · 34 min ago" },
];

function TrafficSync({ map, enabled }: { map: google.maps.Map; enabled: boolean }) {
  useEffect(() => {
    const layer = new google.maps.TrafficLayer();
    layer.setMap(enabled ? map : null);
    return () => layer.setMap(null);
  }, [enabled, map]);
  return null;
}

export function RouteMap({ liveSignals, loading = false, hasError = false, onCorroborate }: { liveSignals?: RouteSignalMarker[]; loading?: boolean; hasError?: boolean; onCorroborate?: (signalId: number) => void }) {
  const [selected, setSelected] = useState<(typeof signals)[number] | null>(null);
  const [trafficOn, setTrafficOn] = useState(true);
  const [mapReady, setMapReady] = useState(false);
  const [mapInstance, setMapInstance] = useState<google.maps.Map | null>(null);
  const activeSignals = liveSignals && liveSignals.length > 0 ? liveSignals : signals;

  return <div className="relative min-h-[445px] overflow-hidden rounded-[1.6rem] border border-white/70 bg-[#e6eee8] shadow-inner">
    <div className="absolute inset-0 bg-[#e6eee8]"><div className="map-grid absolute inset-0 opacity-70" /><svg className="absolute inset-0 h-full w-full" viewBox="0 0 800 450" preserveAspectRatio="none" aria-hidden="true"><path d="M-20 360 C 100 330, 170 240, 290 270 S 470 410, 820 90" fill="none" stroke="#d4ddd6" strokeWidth="26" strokeLinecap="round" /><path d="M-20 360 C 100 330, 170 240, 290 270 S 470 410, 820 90" fill="none" stroke="#fff" strokeWidth="18" strokeLinecap="round" /><path d="M30 130 C 160 170, 230 230, 355 210 S 590 160, 825 260" fill="none" stroke="#d4ddd6" strokeWidth="20" strokeLinecap="round" /><path d="M30 130 C 160 170, 230 230, 355 210 S 590 160, 825 260" fill="none" stroke="#fff" strokeWidth="12" strokeLinecap="round" /><path d="M-20 360 C 100 330, 170 240, 290 270 S 470 410, 820 90" fill="none" stroke="#2d9171" strokeWidth="7" strokeLinecap="round" /><path d="M30 130 C 160 170, 230 230, 355 210 S 590 160, 825 260" fill="none" stroke="#e3a53d" strokeWidth="6" strokeLinecap="round" /></svg><div className="absolute left-[22%] top-[64%] text-[11px] font-bold text-slate-600">Kasoa</div><div className="absolute left-[42%] top-[48%] text-[11px] font-bold text-slate-600">Accra CBD</div><div className="absolute right-[21%] top-[30%] text-[11px] font-bold text-slate-600">Tema</div></div><MapView initialCenter={{ lat: 5.61, lng: -0.19 }} initialZoom={11} className="relative z-[1] h-[445px] bg-transparent" onMapReady={(map) => {
      setMapReady(true);
      setMapInstance(map);
      const dangerZone = new google.maps.Circle({ map, center: { lat: 5.596, lng: -0.235 }, radius: 1100, fillColor: "#d05c5c", fillOpacity: 0.12, strokeColor: "#d05c5c", strokeOpacity: 0.42, strokeWeight: 2 });
      const saferCorridor = new google.maps.Polyline({ map, path: [{ lat: 5.534, lng: -0.413 }, { lat: 5.57, lng: -0.31 }, { lat: 5.604, lng: -0.187 }], strokeColor: "#2d9171", strokeOpacity: 0.85, strokeWeight: 6 });
      dangerZone.setMap(map);
      saferCorridor.setMap(map);
      const traffic = new google.maps.TrafficLayer();
      traffic.setMap(trafficOn ? map : null);
      for (const signal of activeSignals) {
        const marker = new google.maps.marker.AdvancedMarkerElement({ map, position: signal.position, title: signal.title });
        marker.addListener("click", () => setSelected(signal));
      }
    }} />
    {mapInstance && <TrafficSync map={mapInstance} enabled={trafficOn} />}
    {(loading || hasError || (!loading && !hasError && (!liveSignals || liveSignals.length === 0))) && <div className="absolute left-4 top-16 max-w-[245px] rounded-xl border border-white/80 bg-white/90 px-3 py-2 text-[10px] font-semibold leading-4 text-slate-500 shadow-lg backdrop-blur">{loading ? "Refreshing verified community signals…" : hasError ? "Live signals are temporarily unavailable. Use caution and check again soon." : "No verified live signals yet. The orientation layer is shown while the community builds coverage."}</div>}
    <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-slate-900/5" />
    {!mapReady && <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full border border-white/80 bg-white/90 px-4 py-2 text-[10px] font-bold uppercase tracking-[.13em] text-slate-500 shadow-lg backdrop-blur">Preparing live map layers…</div>}
    <div className="absolute left-4 top-4 rounded-xl border border-white/80 bg-white/90 px-3 py-2 text-[10px] font-bold uppercase tracking-[.2em] text-slate-500 shadow-lg backdrop-blur">Greater Accra · live signals</div>
    <div className="absolute right-4 top-4 flex gap-2"><button onClick={() => setTrafficOn(!trafficOn)} className={cn("pointer-events-auto rounded-xl border px-3 py-2 text-[10px] font-bold uppercase tracking-[.12em] shadow-lg backdrop-blur transition", trafficOn ? "border-[#b7d7c7] bg-[#eff9f3] text-[#287e63]" : "border-white/80 bg-white/90 text-slate-500")}>Traffic {trafficOn ? "on" : "off"}</button><button className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-xl border border-white/80 bg-white/90 text-slate-500 shadow-lg backdrop-blur"><LocateFixed className="h-4 w-4" /></button></div>
    <div className="absolute bottom-4 left-4 flex flex-wrap gap-2 rounded-2xl border border-white/80 bg-white/90 p-2 shadow-lg backdrop-blur"><span className="map-legend"><span className="legend-dot bg-[#2d9171]" /> Safer route</span><span className="map-legend"><span className="legend-dot bg-[#e3a53d]" /> Slow</span><span className="map-legend"><span className="legend-dot bg-[#d05c5c]" /> Caution zone</span><span className="map-legend"><span className="legend-dot bg-[#5294a8]" /> 92% trust</span></div>
    <div className="absolute bottom-4 right-4 flex flex-col gap-2"><button className="map-control"><Plus className="h-4 w-4" /></button><button className="map-control"><span className="text-lg leading-3">−</span></button></div>
    {selected && <div className="absolute bottom-20 left-4 w-[250px] rounded-2xl border border-white/80 bg-white/95 p-4 shadow-2xl backdrop-blur"><button onClick={() => setSelected(null)} className="absolute right-3 top-3 text-slate-400"><X className="h-4 w-4" /></button><div className="flex items-center gap-2"><div className={cn("rounded-xl p-2", selected.tone === "rose" ? "bg-[#fce8e5] text-[#c75c53]" : selected.tone === "amber" ? "bg-[#fff3da] text-[#bd8427]" : "bg-[#e7f4ee] text-[#2d9171]")}><ShieldAlert className="h-4 w-4" /></div><div><div className="text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">{selected.type}</div><div className="text-sm font-bold text-slate-800">{selected.title}</div></div></div><p className="mt-3 text-xs leading-5 text-slate-500">{selected.detail}. Exact enforcement locations are intentionally withheld.</p>{onCorroborate && Number.isFinite(Number(selected.id)) && <button onClick={() => onCorroborate(Number(selected.id))} className="mt-3 rounded-full bg-[#173c37] px-3 py-2 text-[10px] font-bold uppercase tracking-[.12em] text-white">I saw this too</button>}</div>}
  </div>;
}
