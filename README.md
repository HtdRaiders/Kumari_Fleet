# Kumari Fleet

Open Kumari-Fleet.html in a modern browser for the self-contained website. It saves pilot records in that browser's local storage. Large photos may exhaust browser storage.

For a shared pilot, run `node server.js` with Node 22 or newer from the extracted directory. Open http://localhost:3000. No dependency installation is necessary. The server serves public/index.html, checks permissions and writes pilot.json after the first change. Stop the server and move pilot.json aside to start fresh. Run `python3 build.py` to regenerate the standalone website.

## Demo accounts

Choose a role and account, enter the shared pilot password supplied separately, and use Sign in. Ram can start the approved cash movement SM-100. Dil has an overdue gold transfer. End his trip before confirming handover. The admin can review approvals, alerts and fleet performance. Procurement can convert an approved request into an order, filter overdue deliveries, review supplier performance, export filtered orders as CSV and record delivery. Select a record to view its details and available actions.

## Scope

The shared demo password allows anyone who knows it to use any pilot account. The static site checks the password in the browser and cannot enforce access security. These modes show illustrative map pins and never request GPS. There are eleven fixed driver sign-ins. The expanded pilot adds six branches once to each existing dataset. Creating a driver profile does not provision credentials. The standalone version has no server-side isolation. Do not use real bank, personal or secure transport details. Photos are stored with the records. Historical sample records omit media. Dates and times follow Nepal Standard Time (UTC+05:45). New pilot data is dated relative to the day it is created. Existing records retain their dates. The dashboard groups records by creation or service date. Idle time is an estimate based on elapsed calendar hours minus driving and logged downtime. Incidents remain visible after handover for review.

Manrope and Lucide license terms are in LICENSES.txt.

## Private phone location pilot

Use a dedicated private host with Node 22 or newer. The GitHub Pages version runs independently and cannot receive live positions.

1. Extract the ZIP into a private directory outside the public web root. From there run `node access.js` once. This creates a restricted private-access.json file containing individual random access keys. Keep it out of Git and distribute each key only to its user. The Fleet Manager uses admin@kumari.example. The first driver Ram uses pilot0@kumari.example. Other pilot addresses follow the zero-based order in public/model.js, skipping indices 4 and 5 for drivers.
2. Run `node server.js` from that same directory. With the keys file present, sign-in requires an access key. Without it the server runs the shared-password simulation with GPS disabled. Sessions expire after eight hours. Restart the process to invalidate all sessions.
3. Serve the Node process through a private HTTPS reverse proxy with a trusted certificate. Restrict port 3000 to the proxy. Forward the Authorization header and disable request body logging. Do not serve the project directory or expose private-access.json. Use one server process because the shared locations live in memory.
4. On the phone, open the private HTTPS URL, sign in as a driver, start a regular trip and tap Share location. Grant browser permission and keep Home visible. The driver can tap Stop sharing. Hiding the page, signing out or ending the trip stops sharing. No location control is available for secure movements.
5. Sign in as Admin on another device and open Driver map. The overview uses a local Nepal outline with numbered positions, coordinates, accuracy and Nepal time. Position requests run about every 15 seconds, the map refreshes every 10 seconds, and positions are marked stale at 45 seconds. Only the most recent point per driver is held, never a route. A disconnected phone's last point expires after two minutes. Private GPS is a foreground pilot and cannot track a phone reliably in the background.

## Admin workflow

Choose KPI dashboard, filter by date, branch and vehicle, then select a comparison bar for individual expense records. Cost per km divides fuel, maintenance and fines by completed distance. Orders are excluded to avoid double counting. Use New on each record list to enter data. Trip backfill accepts completed regular journeys only. Status entries are automatic. Deleting a completed trip removes its related status entries and preserves the odometer. Linked records must be resolved before deletion. Settings can be edited in place.

Map outline derived from Natural Earth, 1:50m Admin 0 Countries, public domain. The map is for orientation only.

## Approvals and branch sign-ins

Driver → Bikash Yadav (Birgunj Branch) → Request secure movement or Request purchase. Sign out and choose Admin → Birgunj Branch → Priya Singh. Approvals opens first. Select Details to review the complete request or use Approve or Reject and confirm with an optional comment. Sign back in as the driver to see the result. An authorized driver can select their approved cash or valuables movement when starting a matching secure trip.

Branch managers review requests originating at their branch. Three Head Office logistics reviewers share a queue. One decision closes a request for everyone. Anita Shah retains all-branch access. Anita Shah is the sole Fleet Manager. Branch and Head Office reviewers can see only their own location’s records, dashboard and shared driver positions. They can decide requests but cannot edit fleet records or change permissions. Purchase requests must exceed the configured threshold.

On GitHub Pages, switch accounts in the same browser profile on one device. For shared approvals across devices, use the private server. Run node access.js again after upgrading to add missing keys, then restart the server. The Birgunj driver uses pilot12@kumari.example and the manager uses bm9@kumari.example. Head Office logistics reviewers use ho1, ho2 and ho3 at kumari.example.

## Notifications and messages

The bell opens account-specific updates. Open a notification to mark it read and inspect the record, or mark all current updates read. Reminders reflect the current state of each record. Pending approvals clear when a reviewer decides. Critical issues, overdue deliveries and due dates clear when the underlying record is updated.

Messages are one-to-one. Drivers can contact their own reviewers or the Fleet Manager. Procurement can contact managers, and the Fleet Manager can contact everyone. Each account sees its own conversations, including timestamps in Nepal time and read receipts. This is an in-website inbox, with no external email, SMS or background push delivery.

For a demonstration, sign in as Bikash Yadav and message Priya Singh. Sign out and switch to Priya in the same browser profile. Reply, then review the pending movement. Switch back to Bikash to see the decision under the bell. Use fictional data only. GitHub Pages stores this pilot locally. Use the shared private server for separate devices.

## Display preferences

Switch between English and नेपाली or toggle dark mode at sign-in. Settings lets each role choose light, dark or device appearance, larger text, reduced motion and a 12- or 24-hour Nepal clock. Choices are stored in this browser across demo accounts. Reset preferences restores the display defaults and leaves fleet rules untouched. Nepali covers the main interface. Some detailed messages and reports remain in English. The local font is bundled for offline use.

## Management demo

Sign in as the Fleet Manager and select Start demo tour, or replay Demo tour from the menu. Approvals remains the landing screen. Branch reviewers see management records for their own office only.

Executive dashboard compares monthly expenses and exports PDF and Excel reports directly in the browser. Reports use the current vehicle roster and branch assignments, fuel plus maintenance plus fines, distance from closed journeys by start month, and driving hours divided by elapsed calendar vehicle hours in Nepal. Purchase orders are excluded to prevent double counting. Fuel savings are hypothetical scenarios. The sample limits are illustrative only.

Budget management lets the Fleet Manager set or remove independent branch and vehicle limits. Warnings start at 90% and do not prevent expense logging. Audit trail records account names, event times, actions and changed field names for fleet transactions. Earlier events are derived from existing attributed requests and decisions. The demo is browser-local and editable and provides no tamper-proof audit guarantee. Do not use operational data.

The download libraries ExcelJS 4.4.0 and pdf-lib 1.17.1 are bundled locally. Run node rules.test.js for the business rule checks.
