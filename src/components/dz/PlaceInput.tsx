import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, MapPin, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { placeLocation, placeSuggestions } from "@/lib/geo/maps.functions";
import type { LatLng } from "@/lib/geo/polyline";
import type { MapPlace } from "./LiveMap";

export function PlaceInput({ label, value, text, onText, onSelect, near, disabled }: {
  label: string; value: MapPlace | null; text: string; onText: (t: string) => void;
  onSelect: (p: MapPlace | null) => void; near: LatLng | null; disabled?: boolean;
}) {
  const suggest = useServerFn(placeSuggestions);
  const detail = useServerFn(placeLocation);
  const token = useRef<string | null>(null);
  const generation = useRef(0);
  const [options, setOptions] = useState<{ placeId: string; text: string }[]>([]);
  const [focused, setFocused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    const n = ++generation.current;
    if (value || disabled || text.trim().length < 2) { setOptions([]); setBusy(false); return; }
    const timer = window.setTimeout(async () => {
      token.current ??= crypto.randomUUID(); setBusy(true); setProblem(null);
      try { const result = await suggest({ data: { input: text, sessionToken: token.current, near } }); if (generation.current === n) setOptions(result); }
      catch (e) { if (generation.current === n) setProblem(e instanceof Error ? e.message : "Address search unavailable"); }
      finally { if (generation.current === n) setBusy(false); }
    }, 350);
    return () => clearTimeout(timer);
  }, [text, value, disabled, near, suggest]);
  const choose = async (id: string) => {
    const t = token.current;
    if (!t) return;
    ++generation.current; setBusy(true); setOptions([]);
    try { const p = await detail({ data: { placeId: id, sessionToken: t } }); onSelect(p); onText(p.label); token.current = null; setFocused(false); }
    catch (e) { setProblem(e instanceof Error ? e.message : "Couldn't locate that address"); }
    finally { setBusy(false); }
  };
  return <div className="relative min-w-0">
    <MapPin className="pointer-events-none absolute left-3 top-4 size-4 text-orange" />
    <Input aria-label={label} placeholder={label} value={text} disabled={disabled} autoComplete="off"
      onFocus={() => setFocused(true)} onBlur={() => window.setTimeout(() => setFocused(false), 180)}
      onChange={(e) => { onSelect(null); onText(e.target.value); }} className="h-12 rounded-xl pl-10 pr-11" />
    {busy ? <Loader2 className="absolute right-3 top-4 size-4 animate-spin text-muted-foreground" /> : text && <Button type="button" variant="ghost" size="icon" aria-label={`Clear ${label.toLowerCase()}`} onClick={() => { onText(""); onSelect(null); }} className="absolute right-1 top-1 size-10"><X /></Button>}
    {focused && options.length > 0 && <ul className="absolute inset-x-0 top-full z-40 mt-1 max-h-64 overflow-y-auto rounded-xl border bg-popover p-1 shadow-elevated" aria-label={`${label} suggestions`}>
      {options.map((p) => <li key={p.placeId}><Button type="button" variant="ghost" className="h-auto w-full justify-start whitespace-normal py-3 text-left text-sm" onMouseDown={(e) => e.preventDefault()} onClick={() => void choose(p.placeId)}><MapPin className="shrink-0" /><span>{p.text}</span></Button></li>)}
    </ul>}
    {problem && <p role="alert" className="mt-1 text-xs text-destructive">{problem}</p>}
  </div>;
}
