# Kumari Fleet

Open Kumari-Fleet.html in a modern browser for the self-contained website. It saves pilot records in that browser's local storage. Large photos may exhaust browser storage.

For a shared pilot, run `node server.js` with Node 22 or newer from the extracted directory. Open http://localhost:3000. No dependency installation is necessary. The server serves public/index.html, checks permissions and writes pilot.json after the first change. Stop the server and move pilot.json aside to start fresh. Run `python3 build.py` to regenerate the standalone website.

## Demo accounts

Choose a role and use Sign in. Ram can start the approved cash movement SM-100. Dil has an overdue gold transfer. End his trip before confirming handover. The admin can review approvals, alerts and fleet performance. Procurement can convert an approved request into an order, filter overdue deliveries, review supplier performance, export filtered orders as CSV and record delivery. Select a record to view its details and available actions.

## Scope

This is simulated data only. Anyone with the URL can choose any pilot profile. There are ten fixed driver sign-ins. The expanded pilot adds six branches once to each existing dataset. Creating a driver profile does not provision credentials. The standalone version has no server-side isolation. Do not use real bank, personal or secure transport details. Photos are stored with the records. Historical sample records omit media. Dates and times follow Nepal Standard Time (UTC+05:45). New pilot data is dated relative to the day it is created. Existing records retain their dates. The dashboard groups records by creation or service date. Idle time is an estimate based on elapsed calendar hours minus driving and logged downtime. Incidents remain visible after handover for review.

Manrope and Lucide license terms are in LICENSES.txt.
