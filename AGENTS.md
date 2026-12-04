<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Fare maths lives only in `src/lib/fare.ts` (with tests in `fare.test.ts`); UI must call it, never recompute prices inline — keeps prices consistent across booking and dashboards.
- Dashboards read only real Supabase data through the browser client under RLS (no sample data); owner/driver/rider pages live under `src/routes/_authenticated/` and wrap in `RoleGate` — keeps each account type on its own records.
- Vehicle form rules and photo limits live in `src/lib/vehicles.ts`; per-trip earnings maths lives in `src/lib/trips.ts` — both tested, UI never recomputes them inline.
- Shared dashboard chrome (desktop sidebar + mobile bottom nav) is `src/components/dz/DashboardShell.tsx`; every dashboard route wraps in it.
- Brand colours are tokens in `src/styles.css` (`navy`, `orange`, gradients, shadows); never hardcode colours in components.
- Geographic maps use the shared Google Maps callback loader; Places and Routes calls use authenticated server functions through the connector so credentials stay off the browser.
- GPS sharing uses foreground browser geolocation and RLS-protected driver_locations; hide stale fixes and stop sharing on offline, page hide, or trip completion to prevent false live positions.
- Payment storage uses one `payments` row per booking and separate `driver_payout_accounts`, with own-record reads and service-only writes; browser users must never set verified payment states or payout destinations.
