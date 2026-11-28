# Live Demonstration Script — GoBus LK (2–3 Minutes)

## Pre-Demo Checklist
- Start local server (`npm run dev`) or open the deployed Vercel URL.
- Open **Tab 1** at `/` (Homepage) and **Tab 2** at `/driver` (Driver Dashboard).
- Confirm internet connectivity for OpenStreetMap tiles (if offline, the `RouteTimeline` fallback remains active).

---

## Step-by-Step Live Sequence

1. **Open Homepage (`/`):** Show the GoBus LK branding, *Your Journey, Made Smarter.*, Demo Mode indicator, and explain the problem of unpredictable bus arrivals.
2. **Reset Demo Data (`/driver`):** Switch to Tab 2, click **Reset Demo Data**, and click **Confirm Reset** so all timestamps and delays start cleanly.
3. **Search Kalmunai → Oluvil (`/` → `/find-bus`):** In Tab 1, select **Kalmunai** as Starting Location and **Oluvil** as Destination, then click **Find My Bus**.
4. **Show Initial Recommendation:** Point out **Express Bus A** as the **Smart Journey Recommendation**: `5 min` wait + `25 min` travel = **30 min total**, `LKR 80`, `Low` crowd (ahead of **Local Bus B** at `35 min` total).
5. **Report 20-Minute Delay (`/driver`):** Switch to Tab 2, ensure **Express Bus A** is selected, click the **20 min** delay preset, and click **Update Bus Status**.
6. **Show Updated Recommendation (`/find-bus`):** Switch back to Tab 1 *without refreshing*. Point out:
   - The **DelayAlert** banner for Express Bus A (`+20 min`).
   - Express Bus A is now `50 min` total.
   - **Local Bus B** (`35 min` total) automatically becomes the **Recommended** bus (**Saves 15 min**).
7. **Demonstrate Tracking (`/track-bus`):** Click **Track Bus** on Express Bus A (or navigate to `/track-bus?bus=bus-demo-a`). Show the **Amber** delayed bus marker, popup details, route polyline, `RouteTimeline`, and the **Demo Tracking** transparency notice.
8. **Demonstrate GoBus AI Assistant (`/find-bus`):** Return to `/find-bus`, open **GoBus AI Assistant**, and click or type `"Are there any delayed buses?"` and `"Find the cheapest bus from Kalmunai to Oluvil"`.
9. **Conclude:** Briefly state prototype limitations (simulated data, `localStorage` same-browser sync, no live GPS) and future vision (verified schedules, real GPS, centralized backend, islandwide scale).

---

## Offline / Connectivity Fallback
- If the deployed Vercel URL is unreachable, run `npm run dev` locally at `http://localhost:5173/`.
- If OpenStreetMap tiles do not load, point out the `Map temporarily unavailable` / tile warning banner and demonstrate the live `RouteTimeline` on `/track-bus`.

