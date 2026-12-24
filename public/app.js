const $ = (s) => document.querySelector(s),
  main = $("main"),
  modal = $("dialog"),
  icon = (n) => '<i data-lucide="' + n + '"></i>',
  draw = () => {
    lucide.createIcons();
    localizeUI();
  },
  esc = (s) =>
    String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;")
      .replaceAll(">", "&gt;"),
  fmt = (n) => Number(n.toFixed(2)).toLocaleString("en-US"),
  cash = (n) => "NPR " + fmt(n),
  dateLabel = (s) =>
    new Date(time(s.slice(0, 10))).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
let db,
  u,
  page,
  selected = 0,
  roleIndex = 0,
  branch = "",
  from = "",
  to = "",
  filter = "",
  timer;
const labels = {
  employeeId: "Employee ID",
  plate: "Plate number",
  model: "Make / model",
  safe: "Safe to drive?",
  authorized: "Secure transport authorized",
  serviceDate: "Next service date",
  serviceKm: "Next service km",
  nextKm: "Next due km",
  threshold: "Approval threshold (NPR)",
  warningDays: "Expiry warning days",
  overdueMinutes: "Secure overdue margin (minutes)",
  ticketDays: "Unpaid ticket alert days",
  estimate: "Estimated amount (NPR)",
  fine: "Fine amount (NPR)",
  unitPrice: "Unit price (NPR)",
  cost: "Cost (NPR)",
  pricePerLiter: "Price per liter (NPR)",
  to: "To",
  endOdometer: "End odometer (km)",
  movement: "Approved movement",
  seal: "Seal number",
  receivedBy: "Received by",
  request: "Approved request",
  escorts: "Security guard names",
  escortPresent: "Security guard present",
  onTime: "Delivered on time",
  license: "License number",
  branch: "Branch / department",
};
const title = (k) =>
    labels[k] ||
    k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()),
  button = (s, fn, i = "", cls = "primary") =>
    `<button class="${cls}" onclick="${fn}">${i ? icon(i) : ""}${s}</button>`,
  brand = `<div class="brand"><svg viewBox="0 0 44 44"><rect width="44" height="44" rx="13" fill="#4DBCD8"/><path fill="#002561" d="M10 10h7v24h-7zm9 11L28 10h8l-11 12 11 12h-9l-8-10z"/></svg>Kumari Fleet</div>`;
function toast(s) {
  $("output").textContent = translateUI(s);
  clearTimeout(timer);
  timer = setTimeout(() => ($("output").textContent = ""), 3400);
}
const privateFleet =
  typeof gps !== "undefined" &&
  !!document.querySelector('meta[name="private-fleet"]');
let positions = [],
  pointLoad = 0;
function sharing(t) {
  if (t?.category !== "Regular" || !privateFleet) return "";
  return `<section class="card"><b>Trip location</b><p id="gps-status">${gps.active ? gps.status() : "Optional · Your branch reviewers and the Fleet Manager can see your latest position. Sharing stops when this page is hidden."}</p>${gps.active ? button("Stop sharing", "gps.stop()", "map-pin-off", "wide soft") : button("Share location", "gps.start()", "map-pin", "wide primary")}</section>`;
}
function locationPanel() {
  const sample = [
    ["Ram Bahadur Thapa", 27.74, 85.33, "Kathmandu"],
    ["Kiran Karki", 26.46, 87.28, "Biratnagar"],
    ["Puja Gurung", 27.7, 83.46, "Butwal"],
    ["Ramesh Lama", 27.68, 84.43, "Bharatpur"],
    ["Sunita Limbu", 26.64, 87.99, "Birtamod"],
    ["Bikash Yadav", 27.02, 84.87, "Birgunj"],
    ["Suman Shrestha", 27.69, 85.28, "Head Office"],
  ].map(([driver, lat, lng, city]) => ({ driver, lat, lng, city }));
  const points = (privateFleet ? positions : sample).filter((p) => {
    const d = db.Drivers.find((x) => x.name === p.driver);
    return (
      d &&
      (!privateFleet || p.age + Date.now() - pointLoad < 120000) &&
      match(d) &&
      !db.Trips.some(
        (x) => x.driver === p.driver && x.category === "Secure" && !x.end,
      )
    );
  });
  const markers = points
    .map((p, i) => {
      const left = ((p.lng - 79.8) / 8.7) * 100,
        top = ((30.65 - p.lat) / 4.6) * 100;
      if (left < 0 || left > 100 || top < 0 || top > 100) return "";
      return `<button class="map-dot" title="${esc(p.driver)}" style="left:${left}%;top:${top}%" onclick="document.getElementById('point${i}').focus()">${i + 1}</button>`;
    })
    .join("");
  return `<section class="card map-panel"><div class="bar"><h3>${privateFleet ? "Driver locations" : "Simulated locations"}</h3>${privateFleet ? button("Refresh", "refreshMap()", "refresh-cw", "soft") : pill("Demo map")}</div>
  <p>${privateFleet ? "Regular trips only · Positions expire after two minutes." : "Illustrative positions only. This demo does not use phone GPS or reflect live trip status."}</p>
  <div class="map-layout"><div class="map-area"><svg viewBox="0 0 870 520" preserveAspectRatio="none" aria-hidden="true"><path d="M831.0,314.2 835.0,317.3 835.4,322.3 834.7,327.9 830.6,340.0 826.8,348.5 822.4,366.4 818.4,397.5 819.3,402.9 831.1,420.7 835.7,434.4 836.2,443.7 831.2,459.4 825.5,477.0 822.7,481.0 819.5,482.4 804.9,476.3 794.9,477.1 783.3,480.5 771.3,479.9 761.4,477.8 748.7,484.9 736.7,481.1 729.0,476.7 723.8,464.4 721.6,462.9 696.3,475.7 690.1,476.5 674.4,469.6 661.4,462.8 656.6,460.7 644.2,458.1 632.9,456.5 620.7,452.2 605.6,457.8 599.5,457.4 593.7,453.3 590.7,445.1 590.0,437.3 584.8,431.9 576.8,430.7 565.6,435.5 549.3,441.9 544.0,440.8 539.2,439.0 537.4,437.3 535.2,429.9 532.5,428.3 528.7,428.1 522.0,426.3 513.7,420.9 488.5,408.0 485.4,402.2 485.5,389.6 484.1,384.4 481.0,378.8 468.1,373.2 443.0,364.2 429.1,357.1 422.5,360.4 409.7,363.4 402.9,369.9 394.7,367.8 375.2,361.0 364.7,360.0 358.4,362.3 356.9,366.2 349.0,370.7 341.4,367.1 326.4,362.4 313.3,359.7 293.3,353.9 291.1,345.2 287.7,336.5 283.0,334.9 265.1,336.7 248.8,327.1 231.2,314.8 223.7,310.8 218.8,309.3 214.5,311.0 209.7,313.8 205.3,314.6 195.7,309.3 183.6,301.8 168.6,292.5 151.1,279.6 143.9,272.3 140.6,266.8 136.9,261.7 121.7,253.3 109.6,246.6 95.1,238.6 92.6,236.9 87.1,232.2 78.7,226.1 71.8,224.4 69.6,227.7 67.9,231.2 61.9,230.4 52.5,224.2 42.7,217.8 35.0,211.8 27.1,205.7 25.2,201.2 28.5,187.2 33.0,175.2 37.0,172.5 43.3,164.5 45.6,150.6 45.5,138.7 51.7,121.9 60.2,104.0 74.9,84.8 81.3,78.5 88.4,74.1 102.0,60.0 104.8,57.7 110.8,54.0 116.6,53.1 121.0,54.9 125.6,62.3 131.0,69.3 137.7,69.0 145.5,62.9 161.7,35.3 184.2,29.7 205.5,32.5 224.3,36.5 229.9,45.8 233.5,55.5 235.9,60.5 242.1,66.3 268.7,80.1 284.1,92.6 305.4,109.3 321.4,116.7 335.5,117.3 343.5,123.8 355.5,136.9 365.7,151.9 378.3,165.8 387.1,165.3 399.0,160.8 413.6,154.9 422.2,157.8 430.1,161.7 432.8,168.9 437.6,182.4 442.9,196.5 451.2,201.4 461.1,208.7 466.5,214.5 485.1,225.0 487.7,229.3 491.4,232.2 495.9,234.1 499.7,236.2 505.5,237.0 526.9,230.6 532.6,231.4 535.9,232.6 536.0,234.9 532.1,244.8 528.9,257.5 532.2,263.8 541.2,266.5 561.1,268.4 587.8,268.2 595.9,274.6 604.0,284.3 612.2,300.7 615.4,307.7 619.5,309.7 626.4,306.9 627.5,300.2 627.9,290.1 633.7,286.6 637.4,289.2 641.8,297.1 652.9,304.1 660.9,307.6 668.5,306.4 671.7,303.7 675.4,289.9 681.4,287.9 689.1,288.8 692.0,291.6 695.0,297.1 704.2,299.7 713.4,303.1 722.0,307.6 734.1,317.8 749.1,319.7 766.4,319.5 775.5,319.7 782.3,320.5 788.3,319.8 806.1,312.4 813.3,311.9 822.3,312.7 831.0,314.2Z"/></svg>${markers}<strong>Nepal</strong></div>
  <div class="point-list">${
    points
      .map((p, i) => {
        const age = Math.floor((p.age + Date.now() - pointLoad) / 1000);
        const vehicle =
          db.Trips.find((x) => x.id === p.trip)?.vehicle ||
          db.Drivers.find((d) => d.name === p.driver).defaultVehicle;
        return `<div tabindex="0" id="point${i}"><b>${i + 1} · ${esc(p.driver)}</b><small>${esc(vehicle)} · ${privateFleet ? (age >= 45 ? "Stale · " : "") + iso(p.at + 345 * 60000).slice(11) + " NPT · ±" + Math.round(p.accuracy) + " m" : p.city}</small>${privateFleet ? `<small>${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}</small>` : ""}</div>`;
      })
      .join("") || "<p>No shared locations for this branch.</p>"
  }</div></div></section>`;
}
async function refreshMap() {
  try {
    await api();
    if (u && page === "Locations") refreshContent();
  } catch {
    positions = [];
    if (page === "Locations") refreshContent();
    toast("Unable to refresh positions");
  }
}

async function api(q = {}) {
  if (location.protocol === "file:") {
    if (q.login != null && !(await demoPasswordMatches(q.access)))
      throw Error("Incorrect demo password.");
    const stored = JSON.parse(localStorage.pilot || "null");
    const migrated = !stored?.approvalPilot || !stored?.Budgets;
    let all = expandPilot(stored || seed());
    if (q.logout) {
      sessionStorage.removeItem("uid");
      u = null;
      return;
    }
    if (q.login != null) {
      if (
        users[q.login].role === "Driver" &&
        !all.Drivers.some((a) => a.name === users[q.login].name)
      )
        throw Error("Driver profile removed. Choose another account.");
      u = users[q.login];
    }

    if (!u) return login();
    if (q.key) save(all, u, q);
    if (q.key || migrated) localStorage.pilot = JSON.stringify(all);
    db = view(all, u);
    return;
  }
  const previousToken = sessionStorage.token;
  let a = await fetch("/api", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: sessionStorage.token || "",
      },
      body: JSON.stringify(q),
    }),
    b = await a.json();
  if (q.login == null && !q.logout && sessionStorage.token !== previousToken)
    return;
  if (a.status === 401 || q.logout) {
    positions = [];
    if (privateFleet) gps.stop("");
    sessionStorage.removeItem("token");
    u = null;
    return login();
  }
  if (b.error) throw Error(b.error);
  sessionStorage.token = b.token;
  u = b.u;
  db = b.db;
  positions = b.points || [];
  pointLoad = Date.now();
  if (privateFleet && gps.active && context(db, u).t?.category !== "Regular")
    gps.stop("");
}
function nepalClock() {
  return '<time class="nepal-clock" title="Nepal Standard Time (UTC+05:45)"><span></span><b></b></time>';
}
function updateClock() {
  const clock = $(".nepal-clock");
  if (!clock) return;
  const stamp = now(db);
  const date = stamp.slice(0, 10);
  if (clock.dateTime.slice(0, 10) !== date)
    clock.firstElementChild.textContent = dateLabel(date);
  clock.dateTime = stamp + "+05:45";
  clock.lastElementChild.textContent = appearance.clock(stamp);
}
function login() {
  management.reset();
  u = null;
  page = "";
  thread = "";
  modal.close();
  modal.innerHTML = "";
  breakdown = [];
  positions = [];
  db = null;
  main.innerHTML = `<div class="login"><section class="art">${brand}<h1>Every journey,<br><em>accounted for.</em></h1><div class="hero-note">A clearer view of every vehicle, trip and handover.</div></section><section class="signin"><div class="box">${appearance.toolbar()}<small class="pilot"><b></b>Pilot demo</small><h2>Welcome back</h2><p>Choose your role to explore daily fleet operations.</p>
${[0, 4, 5].map((n, i) => `<button class="role ${roleIndex === i ? "chosen" : ""}" onclick="roleIndex=${i};selected=${n};login()"><span class="tile">${icon(["steering-wheel", "shield-check", "shopping-bag"][i].replace("steering-wheel", "car-front"))}</span><span>${users[n].role}<small>${["Log trips, fuel and issues", "Manage fleet and approvals", "Manage suppliers and orders"][i]}</small></span><b></b></button>`).join("")}
<label>${privateFleet ? "Account" : "Demo account"}<select onchange="selected=+this.value">${users.map((a, i) => (a.role === users[selected].role ? `<option value="${i}" ${selected === i ? "selected" : ""}>${a.branch} · ${a.position ? a.position + " · " : ""}${a.name}</option>` : "")).join("")}</select></label>
<form id="signin-form" onsubmit="event.preventDefault();enter()">
<label for="access">${privateFleet ? "Private access key" : "Password"}</label>
<div class="password-wrap"><input id="access" type="password" required autocomplete="current-password" placeholder="${privateFleet ? "Enter your access key" : "Enter demo password"}"><button type="button" onclick="togglePassword(this)">Show</button></div>
<p id="login-error" role="alert"></p>
<button class="primary wide" type="submit">Sign in ${icon("arrow-right")}</button></form><footer>${icon("info")} ${privateFleet ? "Private pilot · Optional live GPS" : "Simulated data only"}</footer>${nepalClock()}</div></section></div>`;
  updateClock();
  draw();
}
function togglePassword(btn) {
  const input = $("#access");
  input.type = input.type === "password" ? "text" : "password";
  btn.textContent = translateUI(input.type === "password" ? "Show" : "Hide");
}
async function enter() {
  const form = $("#signin-form"),
    submit = form.querySelector('[type="submit"]');
  if (submit.disabled) return;
  submit.disabled = true;
  $("#login-error").textContent = "";
  try {
    await api({ login: selected, access: $("#access").value });
    go("Home");
  } catch (e) {
    if (form.isConnected) {
      $("#login-error").textContent = translateUI(e.message);
      $("#access").select();
    } else toast(e.message);
  } finally {
    submit.disabled = false;
  }
}
async function logout() {
  if (privateFleet) gps.stop("");
  await api({ logout: true });
  u = null;
  login();
}
const nav = {
  Home: "house",
  Live: "radio",
  Locations: "map-pin",
  Dashboard: "chart-column",
  Alerts: "triangle-alert",
  Approvals: "list-checks",
  Movements: "shield-check",
  Vehicles: "car",
  Drivers: "users",
  Trips: "route",
  Fuel: "fuel",
  Issues: "triangle-alert",
  Maintenance: "wrench",
  Tickets: "ticket",
  Requests: "clipboard-list",
  Orders: "package",
  Suppliers: "store",
  StatusLog: "history",
  Settings: "settings",
  Approvers: "user-check",
};
const headings = {
  Executive: "Executive dashboard",
  Budgets: "Budget management",
  Audit: "Audit trail",
  Tour: "Demo tour",
  Home: "Home",
  Live: "Live status",
  Locations: "Driver map",
  Dashboard: "KPI dashboard",
  Movements: "Secure movements",
  Fuel: "Fuel logs",
  Issues: "Issue reports",
  Tickets: "Traffic tickets",
  Requests: "Purchase requests",
  Orders: "Purchase orders",
  StatusLog: "Status log",
};
const pageDescriptions = {
  Executive:
    "Compare operating expenses and download monthly management reports.",
  Budgets: "Track monthly branch and vehicle limits in NPR.",
  Audit: "Review account activity in Nepal time.",
  Notifications:
    "Review decisions, deadlines and fleet alerts. Select an update to open its record.",
  Messages:
    location.protocol === "file:"
      ? "Demo conversations are shared between accounts in this browser only."
      : "Send a direct message to a fleet contact.",
  Locations: "View locations across branches in Nepal.",
  Live: "See vehicle availability and driver assignments at a glance.",
  Dashboard: "Track distance, cost, utilization and delivery performance.",
  Alerts: "Prioritize the items that need attention across your fleet.",
  Approvals: "Review requests and movements waiting for a decision.",
  Movements: "Monitor protected transfers from approval through handover.",
  Vehicles: "Keep vehicle details, documents and service dates current.",
  Drivers: "Manage driver profiles, assignments and license status.",
  Trips: "Review trip activity, distance and open journeys.",
  Fuel: "Follow fuel usage and receipt records by vehicle.",
  Issues: "Track reported vehicle issues and their resolution.",
  Maintenance: "Plan service work and review fleet maintenance spend.",
  Tickets: "Keep traffic tickets and payment status in view.",
  Requests: "Review purchase requests and approval progress.",
  Orders: "Manage supplier orders and delivery follow-up.",
  Suppliers: "Maintain approved suppliers and contact details.",
  StatusLog: "Review the history of vehicle and driver status changes.",
  Settings: "Choose how this website looks and reads.",
  Approvers: "Manage who can approve requests and secure movements.",
};
const heading = (k) => headings[k] || k,
  driver = () => u.role === "Driver",
  admin = () => u.role === "Admin";
let thread = "",
  unreadOnly = false,
  sending = false;
const mailUnread = (m) => m.recipient === u.email && !m.read;
const peerMessages = (email) =>
  db.messages.filter((m) => m.sender === email || m.recipient === email);
const shortStamp = (value) =>
  String(value || "")
    .replace("T", " ")
    .slice(0, 16);
function counters() {
  if (!u || !db) return;
  for (const [key, count] of [
    ["Notifications", db.notices.filter((n) => !n.read).length],
    ["Messages", db.messages.filter(mailUnread).length],
  ]) {
    const el = $("#count" + key);
    if (!el) continue;
    el.hidden = !count;
    el.textContent = count > 99 ? "99+" : count;
    el.parentElement.setAttribute(
      "aria-label",
      translateUI(key + " · " + count + " unread"),
    );
  }
}
function communicationsBar() {
  return (
    '<div class="comms">' +
    ["Notifications", "Messages"]
      .map(
        (k, i) =>
          `<button class="${page === k ? "current" : ""}" onclick="go('${k}')" title="${k}">${icon(i ? "message-circle" : "bell")}<span hidden id="count${k}"></span></button>`,
      )
      .join("") +
    "</div>"
  );
}
function notificationCenter() {
  const count = db.notices.filter((n) => !n.read).length;
  const notices = db.notices
    .map((n, i) => ({ ...n, i }))
    .filter((n) => !unreadOnly || !n.read)
    .sort((a, b) => Number(a.read) - Number(b.read));
  return (
    `<div class="bar"><div class="tabs">${button("All", "unreadOnly=false;refreshContent()", "", !unreadOnly ? "primary" : "soft")}${button("Unread (" + count + ")", "unreadOnly=true;refreshContent()", "", unreadOnly ? "primary" : "soft")}</div>${count ? button("Mark all as read", "readNotice()", "check-check", "soft") : ""}</div>` +
    (notices
      .map(
        (n) =>
          `<button class="card notice-row ${n.read ? "" : "unread"}" onclick="readNotice(${n.i})"><span class="tile ${n.priority === 0 ? "danger" : ""}">${icon(n.priority === 0 ? "triangle-alert" : nav[n.key])}</span><span><b>${esc(n.label)}</b><small>${esc(n.summary)}</small><small>${esc(shortStamp(n.when))}</small></span>${icon("chevron-right")}</button>`,
      )
      .join("") || '<div class="card">You’re all caught up.</div>')
  );
}
async function readNotice(i) {
  const n = db.notices[i];
  try {
    await api({
      key: "ReadNotices",
      values: { ids: n ? [n.id] : db.notices.map((a) => a.id) },
    });
    if (!u || page !== "Notifications") return;
    refreshContent();
    if (n) {
      if (db[n.key]?.some((x) => x.id === n.record)) detail(n.key, n.record);
      else toast("This record is no longer available.");
    }
  } catch (e) {
    toast(e.message);
  }
}
function contactName(a) {
  return a.name + " · " + (a.position || a.role) + " · " + a.branch;
}
function contactButton(x) {
  const name =
    x.requestedBy === u.name ? x.approvedBy : x.requestedBy || x.driver;
  const i = db.contacts.findIndex((a) => a.name === name);
  return i < 0
    ? ""
    : button(
        "Message " + esc(name),
        "openChat('" + db.contacts[i].email + "')",
        "message-circle",
        "wide soft",
      );
}
function messageCenter() {
  const contact = db.contacts.find((a) => a.email === thread);
  if (contact)
    return `<section class="card conversation">
  <div class="chat-head">${button("Back", "go('Messages')", "arrow-left", "soft")}<div><b>${esc(contact.name)}</b><small>${esc(contact.position || contact.role)} · ${esc(contact.branch)}</small></div></div>
  <div id="thread-log" role="log"></div>
  <form id="chat-form" onsubmit="event.preventDefault();sendMessage()">
  <label for="compose">Message</label><textarea id="compose" rows="2" required maxlength="1000" placeholder="Write a message…"></textarea>
  <div class="chat-head"><small>Keep secure amounts and route details out of messages.</small><button class="primary" type="submit">${icon("send")} Send</button></div></form></section>`;
  const contacts = db.contacts
    .map((a, i) => {
      const rows = peerMessages(a.email);
      return { a, i, last: rows.at(-1), count: rows.filter(mailUnread).length };
    })
    .sort((a, b) => (b.last?.id || 0) - (a.last?.id || 0));
  return (
    `<label>New conversation<select onchange="if(this.value)openChat(this.value)"><option value="">Choose a contact…</option>${contacts.map(({ a, i }) => `<option value="${a.email}">${esc(contactName(a))}</option>`).join("")}</select></label>
  <h3>${db.messages.length ? "Conversations" : "Available contacts"}</h3>` +
    (contacts
      .filter((c) => c.last || !db.messages.length)
      .map(
        ({ a, i, last, count }) =>
          `<button class="card notice-row ${count ? "unread" : ""}" onclick="openChat('${a.email}')"><span class="tile">${esc(
            a.name
              .split(" ")
              .map((w) => w[0])
              .slice(0, 2)
              .join(""),
          )}</span><span><b>${esc(a.name)}</b><small>${esc(a.position || a.role)} · ${esc(a.branch)}</small>${last ? `<small class="excerpt">${last.sender === u.email ? "You · " : ""}${esc(last.body)}</small><small>${shortStamp(last.sent)}</small>` : ""}</span>${count ? pill(count + " new") : icon("chevron-right")}</button>`,
      )
      .join("") || empty)
  );
}
function openChat(index) {
  const peer = db.contacts.find((a) => a.email === index);
  if (!peer) return toast("This contact is unavailable.");
  modal.close();
  thread = peer.email;
  page = "Messages";
  render();
  scrollTo(0, 0);
}
let readingThread = false;
async function showThread() {
  const el = $("#thread-log");
  if (!el || !u || page !== "Messages" || !thread) return;
  const rows = peerMessages(thread);
  const previous = el.scrollHeight - el.scrollTop - el.clientHeight;
  const html =
    rows
      .map(
        (m) =>
          `<div class="bubble ${m.sender === u.email ? "mine" : ""}"><div>${esc(m.body)}</div><small>${shortStamp(m.sent)} NPT${m.sender === u.email ? (m.read ? " · Read" : " · Sent") : ""}</small></div>`,
      )
      .join("") || "<p>No messages yet. Start the conversation below.</p>";
  if (
    el.dataset.version !==
    rows.length + "-" + rows.filter((m) => m.read).length
  ) {
    el.dataset.version = rows.length + "-" + rows.filter((m) => m.read).length;
    el.innerHTML = html;
    localizeUI(el);
    if (previous < 60 || rows.at(-1)?.sender === u.email)
      el.scrollTop = el.scrollHeight;
  }
  if (
    !readingThread &&
    !document.hidden &&
    rows.some(mailUnread) &&
    el.scrollHeight - el.scrollTop - el.clientHeight < 60
  ) {
    readingThread = true;
    try {
      await api({
        key: "ReadThread",
        values: { contact: thread, through: rows.at(-1).id },
      });
      counters();
    } catch (e) {
      toast(e.message);
    } finally {
      readingThread = false;
    }
  }
}
async function sendMessage() {
  const input = $("#compose"),
    body = input.value.trim(),
    btn = $("#chat-form button");
  if (!body) return toast("Enter a message.");
  if (sending) return;
  sending = true;
  btn.disabled = true;
  const before = input.value;
  try {
    await api({ key: "SendMessage", values: { contact: thread, body } });
    if (input.value === before) input.value = "";
    counters();
    showThread();
  } catch (e) {
    toast(e.message);
  } finally {
    sending = false;
    btn.disabled = false;
  }
}

function go(k) {
  if (k === "Tour") return management.tour(0);
  management.stop();
  thread = "";
  unreadOnly = false;
  if (!u) return;
  page = k === "Home" && !driver() ? (admin() ? "Approvals" : "Orders") : k;
  branch = filter = from = to = supplierFilter = focusVehicle = "";
  render();
  scrollTo(0, 0);
}
function render() {
  let list = driver()
    ? ["Home", "Movements", "Requests", "Trips", "Fuel", "Issues", "Tickets"]
    : admin()
      ? u.reviewOnly
        ? [
            "Approvals",
            "Live",
            "Locations",
            "Dashboard",
            "Alerts",
            "Movements",
            "Vehicles",
            "Drivers",
            "Trips",
            "Fuel",
            "Issues",
            "Maintenance",
            "Tickets",
            "Requests",
            "Orders",
            "StatusLog",
          ]
        : [
            "Approvals",
            ...Object.keys(nav)
              .slice(1)
              .filter((k) => k !== "Approvals"),
          ]
      : ["Orders", "Requests", "Suppliers"];
  list = list.filter((k) => k !== "Settings");
  list.splice(1, 0, "Notifications", "Messages", "Settings", "Tour");
  if (admin()) list.splice(1, 0, "Executive", "Budgets", "Audit");
  main.innerHTML = `<div class="layout"><aside>${brand}<div class="workspace-label">${esc(u.name)} · ${esc(u.position || u.role)}<br>${esc(u.branch)}</div><nav>${list.map((k) => button(heading(k), "go('" + k + "')", k === "Notifications" ? "bell" : k === "Messages" ? "message-circle" : { Executive: "chart-pie", Audit: "scroll-text", Budgets: "wallet", Tour: "compass" }[k] || nav[k], page === k ? "active" : "")).join("")}</nav><div class="side-note"><span class="pulse"></span><span><b>Pilot workspace</b><small>${privateFleet ? "Private access" : "Simulated operational data"}</small></span></div></aside><div class="shade" onclick="$('aside').classList.remove('show')"></div><article><header><button class="menu" onclick="$('aside').classList.toggle('show')" aria-label="Menu">${icon("menu")}</button><div class="top-date">${icon("calendar-days")} ${nepalClock()}<span class="top-chip">Pilot demo</span></div>${communicationsBar()}<div class="user"><b>${esc(u.name)}</b><small>${u.position || u.role} · ${u.branch}</small></div>${button("", "logout()", "log-out", "exit")}</header><section id="body"></section><footer class="site-footer">Kumari Fleet <span>·</span> ${privateFleet ? "Private pilot workspace" : "Simulated pilot workspace"} <span>·</span> For demonstration</footer></article></div>`;
  updateClock();
  $(".exit").title = "Sign out";
  refreshContent();
}
const pill = (s) =>
  `<span class="pill ${["Incident", "Overdue", "Critical", "Rejected", "Expired", "Unpaid"].includes(s) ? "red" : ["Driving", "In Transit", "Ordered"].includes(s) ? "blue" : ["Idle", "Delivered", "Approved", "Paid", "Resolved", "Closed"].includes(s) ? "green" : "amber"}">${esc(s)}</span>`;
function requestTools(d) {
  const mine = [...db.Movements, ...db.Requests].filter(
    (x) => x.requestedBy === u.name,
  );
  const count = mine.filter((x) => x.approval === "Pending").length;
  return `<section class="card driver-requests"><div class="bar"><h3>My requests</h3>${pill(count + " pending")}</div>
  <div class="request-tools">${d.authorized === "Yes" ? button("Request secure movement", "openForm('Movements')", "shield-check", "soft") : ""}${button("Request purchase", "openForm('Requests')", "clipboard-list", "soft")}</div>
  ${["Movements", "Requests"]
    .map(
      (k) =>
        `<button class="history-link" onclick="go('${k}')">${heading(k)} ${icon("chevron-right")}</button>` +
        db[k]
          .filter((x) => x.requestedBy === u.name)
          .slice(-2)
          .reverse()
          .map((x) => cards(k, [x]))
          .join(""),
    )
    .join("")}</section>`;
}
function approvalControls(k, x) {
  if (!admin() || x.approval !== "Pending") return "";
  if (!allowed(db, u, x, k))
    return "<p>No active approval authority for this item.</p>";
  return `<label>Comment (optional)<textarea id="comment" rows="2"></textarea></label><div class="row">${["Approved", "Rejected"].map((action, i) => button(i ? "Reject" : "Approve", `submitData({key:'Decision',id:${x.id},target:'${k}',action:'${action}',values:{comment:$('#comment').value}})`, i ? "x" : "check", i ? "danger" : "primary")).join("")}</div>`;
}
function reviewDecision(k, id, action) {
  const x = db[k].find((a) => a.id === id);
  const approve = action === "Approved";
  popup(`<h3>${approve ? "Approve" : "Reject"} ${k === "Requests" ? "purchase" : "secure movement"}?</h3><b>${esc(x.item || x.reference)}</b><p>${esc(x.requestedBy)} · ${esc(x.branch)}</p>
  <label>Comment (optional)<textarea id="comment" rows="3"></textarea></label>
  ${button(approve ? "Confirm approval" : "Confirm rejection", `submitData({key:'Decision',id:${id},target:'${k}',action:'${action}',values:{comment:$('#comment').value}})`, approve ? "check" : "x", approve ? "primary wide" : "danger wide")}
  ${button("Cancel", "modal.close()", "", "soft wide")}<strong class="error"></strong>`);
}
function inbox() {
  const groups = ["Movements", "Requests"];
  const all = groups.flatMap((k) => db[k].filter(match).map((x) => ({ x, k })));
  const pending = all
    .filter(({ x }) => x.approval === "Pending")
    .sort(
      (a, b) =>
        Number(b.x.urgency === "Urgent") - Number(a.x.urgency === "Urgent") ||
        b.x.date.localeCompare(a.x.date),
    );
  const recent = all
    .filter(({ x }) => x.approval !== "Pending")
    .sort((a, b) =>
      (b.x.approvalDate || "").localeCompare(a.x.approvalDate || ""),
    )
    .slice(0, 8);
  return `<section class="inbox-summary"><div><strong>${pending.length}</strong> pending · ${esc(branch || (u.reviewOnly ? u.branch : "All branches"))}</div><span>${pending.filter((a) => a.k === "Movements").length} secure movements · ${pending.filter((a) => a.k === "Requests").length} purchases</span></section>
  ${
    pending
      .map(
        ({
          x,
          k,
        }) => `<section class="card approval-item"><div><small>${k === "Requests" ? "Purchase request #" + x.id : "Secure movement"} · ${esc(x.branch)}</small><h3>${esc(x.item || x.reference)}</h3>
  <b>${k === "Requests" ? esc(x.urgency) + " · " + cash(x.estimate) + " · Qty " + x.quantity : esc(x.type) + " · " + esc(x.valueBand) + " band · To " + esc(x.to)}</b>
  <p>${k === "Requests" ? esc(x.reason) : "Planned departure · " + esc(x.plannedDeparture.replace("T", " ")) + " NPT"}</p><p>Requested by ${esc(x.requestedBy)} · ${esc(x.date.replace("T", " ").slice(0, 16))}</p></div>
  <div class="decision-actions">${button("Details", `detail('${k}',${x.id})`, "", "soft")}${allowed(db, u, x, k) ? button("Approve", `reviewDecision('${k}',${x.id},'Approved')`, "check") + button("Reject", `reviewDecision('${k}',${x.id},'Rejected')`, "x", "danger") : "<small>Outside your approval scope</small>"}</div></section>`,
      )
      .join("") || '<div class="card">No decisions pending.</div>'
  }
  <h3>Recent decisions</h3>${recent.map(({ x, k }) => cards(k, [x])).join("") || empty}`;
}

function home() {
  let { d, v, t, m } = context(db, u);
  return `<h2>Hello, ${esc(d.name.split(" ")[0])}</h2><p>${d.branch} · Employee ID ${esc(d.employeeId)}</p><div class="vehicle"><div>${pill(d.status)}<h2>${esc(v.model)}</h2><b>${esc(v.plate)}</b><p>${fmt(v.odometer)} km · ${v.fuel}</p></div></div>
${sharing(t)}
${t ? `<div class="card"><b>${esc(t.from)} → ${esc(t.to)}</b><p>${t.purpose} · Started ${t.start.slice(11, 16)} · ${fmt(t.startOdometer)} km</p></div>` : ""}
${m ? `<div class="card">${pill(state(db, m))} ${esc(m.reference)} <div class="row">${!t ? button("Confirm handover", "openForm('Confirm')", "check") : ""}${button("Incident", "openForm('Incident')", "siren", "soft")}</div></div>` : ""}
<div class="actions">${[t ? "End" : "Start", "Fuel", "Problem", "Ticket"].map((k, i) => button([t ? "End trip" : "Start trip", "Add fuel", "Report a problem", "Add traffic ticket"][i], "openForm('" + k + "')", ["route", "fuel", "triangle-alert", "ticket"][i], i ? "action" : "action primary")).join("")}</div>${requestTools(d)}<h3>Recent trips</h3>${cards("Trips", db.Trips.slice(-3).reverse())}`;
}
function choose(arr, value) {
  return arr
    .map(
      (x) =>
        `<option ${x === value ? "selected" : ""} value="${esc(x)}">${esc(x)}</option>`,
    )
    .join("");
}
function refreshContent() {
  let k = page,
    branchable =
      !driver() &&
      !u.reviewOnly &&
      [
        "Approvals",
        "Live",
        "Locations",
        "Alerts",
        "Dashboard",
        "Movements",
        "Orders",
        "Requests",
        "Drivers",
        "Vehicles",
      ].includes(k),
    create = driver()
      ? k === "Requests" ||
        (k === "Movements" && db.Drivers[0].authorized === "Yes")
      : !u.reviewOnly &&
        ((admin() && adminEntry[k]) ||
          (schema[k] && !["Issues", "Tickets", "Settings"].includes(k)));
  $("#body").innerHTML =
    k === "Home"
      ? home()
      : `<div class="bar page-head"><div class="page-title"><span class="eyebrow">FLEET OPERATIONS</span><h2>${heading(k)}</h2><p>${pageDescriptions[k] || "Manage this area of the fleet workspace."}</p></div>${create ? button("New " + singular(k), "openForm('" + k + "')", "plus") : ""}</div>
<div class="filters">${branchable ? `<select aria-label="Branch" onchange="branch=this.value;focusVehicle='';refreshContent()"><option value="">All branches</option>${choose(branches, branch)}</select>` : ""}
${
  k === "Orders"
    ? `<select aria-label="Supplier" onchange="supplierFilter=this.value;refreshContent()"><option value="">All suppliers</option>${choose(
        db.Suppliers.map((x) => x.name),
        supplierFilter,
      )}</select><select aria-label="Order status" onchange="filter=this.value;refreshContent()"><option value="">All statuses</option>${choose(["Ordered", "Overdue", "Delivered", "Cancelled"], filter)}</select>`
    : ""
}
${k === "Requests" ? `<select aria-label="Approval" onchange="filter=this.value;refreshContent()"><option value="">All approvals</option>${choose(["Pending", "Approved", "Rejected"], filter)}</select>` : ""}
${
  k === "Dashboard"
    ? `<select aria-label="Vehicle" onchange="selectVehicle(this.value)"><option value="">All vehicles</option>${db.Vehicles.filter(
        match,
      )
        .map(
          (v) =>
            `<option value="${v.id}" ${String(v.id) === focusVehicle ? "selected" : ""}>${esc(v.model)} · ${esc(v.plate)}</option>`,
        )
        .join(
          "",
        )}</select><label>${document.documentElement.lang === "ne" ? "सुरु मिति" : "From"}<input type="date" value="${from || dt(7)}" onchange="from=this.value;refreshContent()"></label><label>${document.documentElement.lang === "ne" ? "अन्तिम मिति" : "To"}<input type="date" value="${to || today(db)}" onchange="to=this.value;refreshContent()"></label><button class="soft" onclick="go('Dashboard')">Reset filters</button>`
    : ""
}
${k === "Movements" && !driver() ? `<select onchange="filter=this.value;refreshContent()"><option value="">Today & outstanding</option>${choose(["All dates", "Scheduled", "In Transit", "Delivered", "Overdue", "Incident"], filter)}</select>` : ""}</div>
${content(k)}`;
  management.guide();
  draw();
  counters();
  if ($("#thread-log")) {
    $("#thread-log").onscroll = showThread;
    showThread();
  }
}
const single = {
    Trips: "completed trip",
    Fuel: "fuel log",
    Tickets: "ticket",
    Issues: "issue",
    Vehicles: "vehicle",
    Drivers: "driver",
    Suppliers: "supplier",
    Maintenance: "service",
    Movements: "movement",
    Orders: "order",
    Requests: "request",
    Approvers: "approver",
  },
  singular = (k) => single[k] || k;
function scope(x) {
  return x.branch || db.Vehicles.find((v) => v.plate === x.vehicle)?.branch;
}
const match = (x) => !branch || scope(x) === branch;
let chartMetric = "Total";
function fleetSummary() {
  const vehicles = db.Vehicles.filter(match);
  return (
    '<div class="stats totals">' +
    ["All vehicles", "Idle", "Driving", "In Maintenance"]
      .map((status, i) => {
        const count = vehicles.filter((v) => !i || v.status === status).length;
        return `<button class="card count ${filter === (i ? status : "") ? "selected" : ""}" onclick="filter='${i ? status : ""}';refreshContent()"><span>${icon(["car", "circle-parking", "navigation", "wrench"][i])} ${status}</span><strong>${count}</strong></button>`;
      })
      .join("") +
    '</div><div class="refresh"><b></b> Live · Refreshes every 30 seconds</div>'
  );
}
let focusVehicle = "",
  breakdown = [];
const expenseKeys = ["Fuel", "Maintenance", "Fines"];
function selectVehicle(id) {
  focusVehicle = String(id);
  refreshContent();
  $("#body").scrollIntoView({ block: "start" });
}
function expenseCharts(vehicles, trips, fuel, rep, fine, lo, hi) {
  const entries = [fuel, rep, fine].flatMap((rows, i) =>
    rows.map((x) => ({
      key: ["Fuel", "Maintenance", "Tickets"][i],
      kind: expenseKeys[i],
      amount: Number(x[["total", "cost", "fine"][i]]) || 0,
      x,
    })),
  );
  function totals(records) {
    const values = { Fuel: 0, Maintenance: 0, Fines: 0, Total: 0 };
    for (const a of records) {
      values[a.kind] += a.amount;
      values.Total += a.amount;
    }
    return values;
  }
  breakdown = vehicles
    .map((v) => {
      const records = entries.filter((a) => a.x.vehicle === v.plate);
      const values = totals(records);
      values.Distance = trips
        .filter((x) => x.vehicle === v.plate && x.end)
        .reduce((n, x) => n + Number(x.distance || 0), 0);
      values["Cost / km"] = values.Distance
        ? values.Total / values.Distance
        : null;
      return { v, records, values };
    })
    .sort(
      (a, b) => (b.values[chartMetric] ?? -1) - (a.values[chartMetric] ?? -1),
    );
  const peak = Math.max(1, ...breakdown.map((a) => a.values[chartMetric] || 0));
  const all = totals(entries);
  const pct = (n) => (all.Total ? (100 * n) / all.Total : 0);
  const legend = expenseKeys
    .map(
      (key, i) =>
        `<div class="legend-line"><i class="shade${i}"></i>${key}<b>${cash(all[key])}</b><small>${Math.round(pct(all[key]))}%</small></div>`,
    )
    .join("");
  const stack = (values, max) =>
    expenseKeys
      .map(
        (k, i) =>
          `<i class="shade${i}" style="--part:${(100 * values[k]) / max}%;width:${(100 * values[k]) / max}%"></i>`,
      )
      .join("");
  const bars = breakdown
    .map(({ v, values }) => {
      const n = values[chartMetric];
      return `<button class="cost-bar" onclick="expenseDetail(${v.id})"><span>${esc(v.model)}<small>${esc(v.plate)}</small></span><span class="rail">${chartMetric === "Total" ? stack(values, peak) : `<i class="shade${Math.max(0, expenseKeys.indexOf(chartMetric))}" style="width:${(100 * n) / peak}%"></i>`}</span><strong>${n === null ? "—" : chartMetric === "Distance" ? fmt(n) + " km" : cash(n)}</strong></button>`;
    })
    .join("");
  const days = Math.round((time(hi) - time(lo)) / day) + 1;
  const width = Math.ceil(days / 12);
  const buckets = Array.from({ length: Math.ceil(days / width) }, (_, i) => {
    const left = time(lo) + i * width * day;
    const right = Math.min(time(hi), left + (width - 1) * day);
    const values = totals(
      entries.filter((a) => {
        const t = time(a.x.date.slice(0, 10));
        return t >= left && t <= right;
      }),
    );
    const label =
      dateLabel(iso(left)).slice(0, -5) +
      (left === right ? "" : " – " + dateLabel(iso(right)).slice(0, -5));
    return { values, label };
  });
  const high = Math.max(1, ...buckets.map((a) => a.values.Total));
  return `<div class="analysis-grid"><section class="card spend"><h3>Expense mix</h3><div class="ring" style="background:${all.Total ? `conic-gradient(var(--blue) ${pct(all.Fuel)}%,var(--teal) 0 ${pct(all.Fuel + all.Maintenance)}%,var(--yellow) 0)` : "var(--line)"}"><div><small>Total expenses</small><strong>${cash(all.Total)}</strong></div></div>${legend}</section>
  <section class="card spend"><h3>Expense trend</h3><small>${width === 1 ? "Daily cost" : "Cost by " + width + "-day period"} · NPR</small>
  <div class="trend">${buckets.map(({ values, label }) => `<div><strong>${fmt(values.Total)}</strong><span style="height:${(values.Total * 150) / high}px">${stack(values, Math.max(1, values.Total))}</span><small>${label}</small></div>`).join("")}</div>
  <p>Fuel receipts, maintenance and fines are counted once. Purchase orders are tracked separately.</p></section></div>
  <section class="card graph spend"><div class="bar"><h3>Compare vehicles</h3><select aria-label="Rank vehicles by" onchange="chartMetric=this.value;refreshContent()">${choose(["Total", "Cost / km", ...expenseKeys, "Distance"], chartMetric)}</select></div><p>Select a vehicle to see each expense. Cost per km uses completed trips.</p>${bars || empty}</section>`;
}
function expenseDetail(id) {
  const { v, records, values } = breakdown.find((a) => a.v.id === id);
  popup(`<h3>${esc(v.model)}</h3><p>${esc(v.plate)} · ${esc(v.branch)}</p><p>${dateLabel(from || dt(7))} – ${dateLabel(to || today(db))}</p>
  ${[...expenseKeys, "Total", "Distance", "Cost / km"].map((k) => `<div class="pair">${k}<b>${values[k] === null ? "—" : k === "Distance" ? fmt(values[k]) + " km" : cash(values[k])}</b></div>`).join("")}
  ${button("Filter dashboard", "modal.close();selectVehicle(" + id + ")", "filter", "primary wide")}
  <h3>Expense records</h3>${
    records
      .sort((a, b) => b.x.date.localeCompare(a.x.date))
      .map(
        ({ key, kind, amount, x }) =>
          `<button class="card record" onclick="detail('${key}',${x.id})"><div>${kind}<small>${dateLabel(x.date)} · ${esc(x.supplier || x.type)}</small></div>${cash(amount)}</button>`,
      )
      .join("") || empty
  }`);
}
let supplierFilter = "";
const lateOrder = (x) => x.status === "Ordered" && x.expectedDate < today(db);
function purchaseRows() {
  return db.Orders.filter(match)
    .filter((x) => !supplierFilter || x.supplier === supplierFilter)
    .filter(
      (x) =>
        !filter || (filter === "Overdue" ? lateOrder(x) : x.status === filter),
    )
    .sort((a, b) => Number(lateOrder(b)) - Number(lateOrder(a)) || b.id - a.id);
}
function purchasing() {
  const orders = purchaseRows(),
    pending = orders.filter((x) => x.status === "Ordered");
  const delivered = orders.filter((x) => x.status === "Delivered");
  const amount = (rows) => cash(rows.reduce((total, x) => total + x.total, 0));
  const rate = (rows) =>
    rows.length
      ? Math.round((rows.filter((x) => x.onTime).length * 100) / rows.length) +
        "%"
      : "—";
  const scorecard = db.Suppliers.map((s) => {
    const group = orders.filter(
      (o) => o.supplier === s.name && o.status !== "Cancelled",
    );
    if (!group.length) return "";
    const done = group.filter((o) => o.status === "Delivered");
    return (
      "<tr><td>" +
      esc(s.name) +
      "</td><td>" +
      amount(group) +
      "</td><td>" +
      done.length +
      "</td><td>" +
      rate(done) +
      "</td><td>" +
      group.filter(lateOrder).length +
      "</td></tr>"
    );
  }).join("");
  return (
    '<div class="stats procurement">' +
    [
      ["Outstanding value", amount(pending)],
      ["Overdue orders", pending.filter(lateOrder).length],
      ["Delivered value", amount(delivered)],
      ["On time", rate(delivered)],
    ]
      .map(
        ([a, b]) =>
          '<div class="card"><small>' + a + "</small><h3>" + b + "</h3></div>",
      )
      .join("") +
    "</div>" +
    (scorecard
      ? '<details class="card"><summary>Supplier performance</summary><div class="table"><table><tr><td>Supplier</td><td>Order value</td><td>Delivered</td><td>On time</td><td>Overdue</td></tr>' +
        scorecard +
        "</table></div><p>Based on the current filters. Cancelled orders are excluded.</p></details>"
      : "") +
    '<div class="bar"><h3>Orders (' +
    orders.length +
    ")</h3>" +
    button("Export CSV", "exportOrders()", "download", "soft") +
    "</div>" +
    cards("Orders", orders)
  );
}
function exportOrders() {
  const data = purchaseRows();
  if (!data.length) return toast("No orders to export");
  const rows = [
    [
      "Order ID",
      "Date",
      "Branch",
      "Supplier",
      "Item",
      "Quantity",
      "Total NPR",
      "Status",
      "Expected",
      "Actual",
      "On time",
      "Invoice",
    ],
    ...data.map((x) => [
      x.id,
      x.date,
      x.branch,
      x.supplier,
      x.item,
      x.quantity,
      x.total,
      lateOrder(x) ? "Overdue" : x.status,
      x.expectedDate,
      x.actualDate,
      x.status === "Delivered" ? (x.onTime ? "Yes" : "No") : "",
      x.invoiceNumber,
    ]),
  ];
  const quote = (v) => {
    let s = String(v ?? "");
    if (/^\s*[=+@-]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  const a = document.createElement("a");
  a.download = "fleet-orders-" + today(db) + ".csv";
  a.href = URL.createObjectURL(
    new Blob(
      ["\uFEFF" + rows.map((row) => row.map(quote).join(",")).join("\r\n")],
      { type: "text/csv;charset=utf-8" },
    ),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function orderFor(id) {
  const request = db.Requests.find((x) => x.id === id);
  openForm("Orders");
  const f = $("form");
  f.elements.request.value = String(id);
  f.elements.request.onchange();
  f.elements.supplier.value = request.preferredSupplier || "";
  f.elements.unitPrice.value = (request.estimate / request.quantity).toFixed(2);
  f.oninput();
}

function content(k) {
  if (admin() && ["Executive", "Budgets", "Audit"].includes(k))
    return management.page(k);
  if (k === "Settings") return appearance.panel();
  if (k === "Notifications") return notificationCenter();
  if (k === "Messages") return messageCenter();
  if (k === "Locations") return locationPanel();
  if (k === "Orders") return purchasing();
  if (k === "Requests")
    return cards(
      k,
      db.Requests.filter(match)
        .filter((x) => !filter || x.approval === filter)
        .reverse(),
    );
  if (["Vehicles", "Drivers"].includes(k))
    return cards(k, db[k].filter(match).reverse());
  if (k === "Live")
    return (
      fleetSummary() +
      (db.Vehicles.filter(match)
        .filter((v) => !filter || v.status === filter)
        .map(
          (x) =>
            `<div class="card live" role="button" tabindex="0" onkeydown="if(event.key==='Enter')this.click()" onclick="detail('Vehicles',${x.id})"><span class="tile">${icon("car-front")}</span><div><b>${esc(x.model)}</b><small>${esc(x.plate)} · ${x.branch}</small></div><div>${esc(db.Trips.find((a) => a.vehicle === x.plate && a.status === "Open")?.driver || x.assignedDriver || "Shared vehicle")}</div><div>${pill(x.status)}<small>${x.lastChange.replace("T", " ")}</small></div></div>`,
        )
        .join("") || empty)
    );
  if (k === "Dashboard") return metrics();
  if (k === "Alerts") return alerts();
  if (k === "Approvals") return inbox();
  if (k === "Movements" && driver())
    return cards(k, db.Movements.slice().reverse());
  if (k === "Movements") {
    let priority = (x) => ({ Incident: 0, Overdue: 1 })[state(db, x)] ?? 2;
    return cards(
      k,
      db[k]
        .filter(
          (x) =>
            match(x) &&
            (filter
              ? filter === "All dates" || state(db, x) === filter
              : x.plannedDeparture.startsWith(today(db)) || priority(x) < 2),
        )
        .sort((a, b) => priority(a) - priority(b)),
    );
  }
  return cards(k, db[k].slice().reverse());
}
const empty = "<p>No matching records.</p>";
function cards(k, rows) {
  return (
    rows
      .map((x) => {
        let name =
            x.item ||
            x.reference ||
            x.model ||
            x.name ||
            x.email ||
            x.type ||
            x.purpose ||
            x.vehicle ||
            "Pilot settings",
          status =
            k === "Movements"
              ? x.approval !== "Approved" ||
                (!x.actualDeparture && state(db, x) === "Scheduled")
                ? x.approval
                : state(db, x)
              : k === "Orders" && lateOrder(x)
                ? "Overdue"
                : x.approval || x.status || x.newStatus;
        return `<button class="card record" onclick="detail('${k}',${x.id})"><div>${esc(name)}<small>${esc(
          [
            x.date || x.timestamp || x.plannedDeparture,
            x.plate || (x.vehicle !== name && x.vehicle),
            x.approvedBy && "Decision by " + x.approvedBy,
            x.employeeId,
            x.defaultVehicle,
            x.supplier,
            k === "Orders" && "Due " + x.expectedDate,
            x.branch,
            x.driver,
            x.distance != null && x.distance + " km",
            x.urgency,
            x.total && cash(x.total),
            x.estimate && cash(x.estimate),
            x.fine && cash(x.fine),
            x.cost && cash(x.cost),
          ]
            .filter(Boolean)
            .join(" · ")
            .replace(/(\d)T(\d)/, "$1 $2"),
        )}</small></div>${status ? pill(status) : ""}${icon("chevron-right")}</button>`;
      })
      .join("") || empty
  );
}
function popup(html) {
  modal.innerHTML = button("", "modal.close()", "x", "close") + html;
  $(".close").title = "Close";
  draw();
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function detail(k, id) {
  let x = db[k].find((x) => x.id === id),
    edit =
      !u.reviewOnly &&
      !driver() &&
      schema[k] &&
      !["Requests", "Movements", "Fuel"].includes(k) &&
      (k !== "Orders" || x.status === "Ordered");
  popup(`<h3>${heading(k)} #${id}</h3>${Object.entries(x)
    .filter(([a, b]) => b !== "" && a !== "id")
    .map(
      ([a, b]) =>
        `<div class="pair">${title(a)}<b>${String(b).startsWith("data:image/") ? `<img src="${esc(b)}">` : String(b).startsWith("data:application/pdf") ? `<a href="${esc(b)}" download="attachment.pdf">Download PDF</a>` : esc(typeof b === "boolean" ? (b ? "Yes" : "No") : a === "status" && k === "Movements" ? state(db, x) : b).replace(/(\d)T(\d)/, "$1 $2")}</b></div>`,
    )
    .join("")}
${!driver() && !u.reviewOnly && k === "Requests" && x.approval === "Approved" && !db.Orders.some((o) => String(o.request) === String(id) && o.status !== "Cancelled") ? button("Create purchase order", "orderFor(" + id + ")", "package", "primary wide") : ""}
${edit ? button("Edit " + singular(k), "openForm('" + k + "'," + id + ")", "pencil", "wide") : ""}
${k === "Orders" && edit ? button("Record delivery", "openForm('Delivery'," + id + ")", "package-check", "primary wide") + button("Cancel order", "cancelOrder(" + id + ")", "", "soft wide") : ""}
${admin() && !u.reviewOnly && removable.includes(k) ? button("Delete record", "confirmRemoval('" + k + "'," + id + ")", "trash-2", "danger wide") : ""}
${approvalControls(k, x)}${contactButton(x)}<strong class="error"></strong>`);
}
function confirmRemoval(k, id) {
  const x = db[k].find((a) => a.id === id);
  const { blocked, logs } = deleteInfo(db, k, x);
  popup(`<h3>Delete record #${id}?</h3><b>${heading(k)} · ${esc(x.item || x.name || x.reference || x.plate || x.vehicle || x.email || x.timestamp)}</b>
  <p class="notice">${esc(blocked || "This permanently removes the record" + (logs ? " and " + logs + " related status entries" : "") + "." + (k === "Trips" ? " The current odometer stays unchanged." : "") + (k === "Maintenance" ? " Review the vehicle’s service schedule after deletion." : ""))}</p>
  ${blocked ? "" : button("Delete permanently", "submitData({key:'" + k + "',id:" + id + ",action:'Delete'})", "trash-2", "danger wide")}
  ${button("Back", "detail('" + k + "'," + id + ")", "", "wide soft")}<strong class="error"></strong>`);
}
function cancelOrder(id) {
  if (confirm("Cancel this order?"))
    submitData({
      key: "Orders",
      id,
      action: "Cancel",
      values: db.Orders.find((x) => x.id === id),
    });
}
function field(a, kind, val = "", locked = false) {
  let optional = typeof kind === "string" && kind.startsWith("?");
  if (optional) kind = kind.slice(1);
  let att = `name="${a}" ${optional ? "" : "required"}`,
    options = Array.isArray(kind) ? kind : null,
    label = title(a);
  if (kind === "check")
    return `<label class="tick"><input type="checkbox" ${att}>${label}</label>`;
  if (kind === "Approved")
    options = db.Movements.filter(
      (m) =>
        available(db, context(db, u).d, m) &&
        ($("#purpose").value === purposes[1]
          ? m.type === "Cash"
          : ["Gold", "Valuables"].includes(m.type)),
    ).map((m) => m.reference);
  if (kind === "Stations") {
    label = "Fuel station";
    options = db.Suppliers.filter(
      (x) => x.type === types[0] && x.status === "Active",
    ).map((x) => x.name);
  }
  if (["Drivers", "Vehicles", "Suppliers"].includes(kind))
    options = db[kind].map((x) => x.plate || x.name);
  if (kind === "Requests" || kind === "Issues")
    options = db[kind]
      .filter((x) => kind === "Issues" || x.approval === "Approved")
      .map((x) => [
        x.id,
        "#" +
          x.id +
          " · " +
          (x.item || x.type) +
          " · " +
          (x.branch || x.vehicle),
      ]);
  if (a === "status" && val === "Driving") options = ["Driving"];
  if (a === "to" && kind === "text") label = "To (destination)";
  let input = options
    ? `<select id="${a}" ${att}><option value="">${options.length ? "Select…" : "None available"}</option>${options
        .map((x) => {
          let [v, t] = Array.isArray(x) ? x : [x, x];
          return `<option value="${esc(v)}" ${String(val) === String(v) ? "selected" : ""}>${esc(t)}</option>`;
        })
        .join("")}</select>`
    : kind === "photo" || kind === "file"
      ? `<input type="file" accept="image/*${kind === "file" ? ",application/pdf" : ""}" ${att}>`
      : `<input ${att} value="${esc(val)}" ${locked ? "readonly" : ""} type="${["#", "+"].includes(kind) ? "number" : kind}" ${["#", "+"].includes(kind) ? 'step="0.01" inputmode="decimal" min="' + (kind === "+" ? "0.01" : "0") + '"' : ""}>`;
  return `<label>${label}${optional ? " (optional)" : ""}${input}</label>`;
}
const fields = (obj, vals = {}, edit = false) =>
  Object.entries(obj)
    .map(([a, kind]) =>
      field(
        a,
        kind,
        vals[a] ?? (a === "date" ? today(db) : ""),
        edit && ["plate", "name"].includes(a) && obj !== schema.Suppliers,
      ),
    )
    .join("");
function openForm(k, id) {
  let { v, d, t, m } = driver() ? context(db, u) : {},
    x = id && db[k]?.find((a) => a.id === id),
    start = k === "Start",
    limit = db.Settings[0].threshold;
  let name =
    {
      Start: "Start trip",
      End: "End trip",
      Fuel: "Add fuel",
      Problem: "Report a problem",
      Ticket: "Add traffic ticket",
      Delivery: "Record delivery",
      Incident: "Report incident",
      Confirm: "Confirm handover",
    }[k] || (x ? "Edit " : "New ") + singular(k);
  let note = {
    Trips:
      "Record a completed regular trip. Secure trips start from the authorized driver account.",
    Start: "Quick look: tires, lights, mirrors, brakes.",
    End: "Start reading · " + t?.startOdometer + " km",
    Confirm: "Type the receiver’s name or attach their confirmation photo.",
    Requests: "Only for estimates above " + cash(limit) + ".",
    Orders: "Above " + cash(limit) + ", link an approved request.",
    Movements: "Use simulated references and bands only. No amounts or routes.",
    Incident: "Do not include amounts or route details.",
  }[k];
  popup(`<h3>${name}</h3>${driver() ? "<small>" + esc(d.name) + " · " + esc(v.plate) + " · " + fmt(v.odometer) + " km</small>" : ""}${note ? '<p class="notice">' + note + "</p>" : ""}
<form>${start ? field("purpose", purposes) + '<div id="dest">' + field("to", "text") + "</div>" : fields((admin() && !id && adminEntry[k]) || schema[k], x || (k === "Delivery" ? { actualDate: today(db) } : admin() && ["Fuel", "Issues"].includes(k) ? { date: now(db).slice(0, 16) } : {}), !!x)}
<div id="calc"></div><strong class="error"></strong><button class="primary wide">${start ? "All good, start trip" : k === "End" ? "End trip" : "Save"}</button></form>${start ? button("Report a problem", "openForm('Problem')", "triangle-alert", "wide") : ""}`);
  let f = $("form");
  if (driver() && ["Requests", "Movements"].includes(k)) {
    const origin = f.elements.namedItem(k === "Movements" ? "from" : "branch");
    origin.innerHTML = choose([d.branch], d.branch);
    if (k === "Requests") {
      f.elements.vehicle.value = v.plate;
    }
    if (k === "Movements")
      f.elements.to.innerHTML =
        '<option value="">Select branch…</option>' +
        choose(branches.filter((a) => a !== d.branch));
  }
  localizeUI(f);
  if (admin() && !id && adminEntry[k]) {
    f.elements.driver.onchange = () => {
      const profile = db.Drivers.find(
        (d) => d.name === f.elements.driver.value,
      );
      f.elements.vehicle.value = profile?.defaultVehicle || "";
    };
  }
  if (start)
    $("#purpose").onchange = () => {
      $("#dest").innerHTML = ![purposes[1], purposes[2]].includes(
        $("#purpose").value,
      )
        ? field("to", "text")
        : d.authorized === "Yes"
          ? fields(schema.Secure) +
            '<p id="endpoint">Choose a matching approved movement.</p>'
          : "<p>Secure transport authorization required.</p>";
      localizeUI($("#dest"));
      if ($("#movement"))
        $("#movement").onchange = () => {
          let a = db.Movements.find(
            (x) => x.reference === $("#movement").value,
          );
          $("#endpoint").textContent = a ? a.from + " → " + a.to : "";
        };
    };
  if (k === "End") f.elements.endOdometer.min = t.startOdometer;
  if (k === "Orders")
    $("#request").onchange = () => {
      let r = db.Requests.find((x) => String(x.id) === $("#request").value);
      if (r)
        for (let a of ["item", "quantity", "branch", "vehicle"])
          f.elements.namedItem(a).value = r[a] || "";
    };
  f.oninput = () => {
    let a = Object.fromEntries(new FormData(f)),
      sum =
        k === "Orders"
          ? a.quantity * a.unitPrice
          : k === "Fuel"
            ? a.liters * a.pricePerLiter
            : 0;
    $("#calc").textContent = sum
      ? "Total · " +
        cash(sum) +
        (k === "Orders" && sum > limit ? " · Approval required" : "")
      : k === "Requests" && a.estimate && a.estimate <= limit
        ? "No request needed, record a purchase order directly"
        : "";
  };
  f.oninput();
  f.onsubmit = async (e) => {
    e.preventDefault();
    let values = Object.fromEntries(new FormData(f));
    try {
      for (let a in values)
        if (values[a] instanceof File)
          values[a] = values[a].size ? await upload(values[a]) : "";
      await submitData({ key: k, id, values });
    } catch (e) {
      $(".error").textContent = translateUI(e.message);
    }
  };
}
async function upload(file) {
  if (file.type === "application/pdf") {
    if (file.size > 4000000) throw Error("Maximum PDF size is 4 MB");
    return new Promise((resolve) => {
      let r = new FileReader();
      r.onload = () => resolve(r.result);
      r.readAsDataURL(file);
    });
  }
  let img = await createImageBitmap(file),
    c = document.createElement("canvas"),
    scale = Math.min(1, 1100 / Math.max(img.width, img.height));
  c.width = img.width * scale;
  c.height = img.height * scale;
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.8);
}
async function submitData(q) {
  try {
    await api(q);
    modal.close();
    render();
    toast(
      q.key === "Decision"
        ? q.action + " by " + u.name
        : driver() && ["Movements", "Requests"].includes(q.key)
          ? "Submitted for approval"
          : q.action === "Delete"
            ? "Record deleted"
            : "Saved successfully",
    );
  } catch (e) {
    $(".error").textContent = translateUI(e.message);
    if (q.key === "Decision") {
      await api();
      refreshContent();
    }
  }
}
function alerts() {
  let out = [],
    s = db.Settings[0],
    days = (a) => Math.round((time(a) - time(today(db))) / day);
  function push(n, k, x, msg, tag) {
    if (match(x))
      out.push([
        n,
        `<button class="card record" onclick="detail('${k}',${x.id})"><div>${esc(msg)}<small>${esc([x.reference || x.item || x.name || x.plate || x.vehicle, scope(x)].join(" · "))}</small></div>${pill(tag)}</button>`,
      ]);
  }
  for (let x of db.Movements) {
    let a = state(db, x);
    if (["Incident", "Overdue"].includes(a))
      push(a === "Incident" ? 0 : 1, "Movements", x, "Secure movement", a);
  }
  for (let x of db.Issues)
    if (x.status !== "Resolved" && x.urgency === "Critical")
      push(2, "Issues", x, x.type, "Critical");
  for (let k of ["Drivers", "Vehicles"])
    for (let x of db[k]) {
      for (let a of ["licenseExpiry", "registrationExpiry", "insuranceExpiry"])
        if (days(x[a]) <= s.warningDays)
          push(
            days(x[a]) < 0 ? 3 : 5,
            k,
            x,
            title(a) + " · " + x[a],
            days(x[a]) < 0 ? "Expired" : "Due soon",
          );
      if (days(x.serviceDate) <= 30 || x.odometer >= x.serviceKm)
        push(
          6,
          k,
          x,
          "Service · " + x.serviceDate + " or " + x.serviceKm + " km",
          "Service due",
        );
    }
  for (let k of ["Requests", "Movements"])
    for (let x of db[k])
      if (x.approval === "Pending") push(4, k, x, heading(k), "Pending");
  for (let x of db.Tickets)
    if (x.status === "Unpaid" && -days(x.date) > s.ticketDays)
      push(5, "Tickets", x, x.type + " · " + cash(x.fine), "Unpaid");
  return (
    out
      .sort((a, b) => a[0] - b[0])
      .map((x) => x[1])
      .join("") || empty
  );
}
function metrics() {
  let lo = from || dt(7),
    hi = to || today(db),
    begin = time(lo),
    end = Math.min(time(hi) + day, time(now(db)));
  if (!Number.isFinite(begin + end) || lo > hi || begin > end)
    return "<p>Choose a valid pilot date range.</p>";
  const selectedVehicle = db.Vehicles.find(
    (v) => String(v.id) === focusVehicle && match(v),
  );
  const inScope = (x) =>
    match(x) &&
    (!selectedVehicle || (x.plate || x.vehicle) === selectedVehicle.plate);
  let rows = (k) =>
      db[k].filter(
        (x) =>
          inScope(x) &&
          String(x.date || x.start || "").slice(0, 10) >= lo &&
          String(x.date || x.start || "").slice(0, 10) <= hi,
      ),
    sum = (a, k) => a.reduce((n, x) => n + (Number(x[k]) || 0), 0),
    tr = rows("Trips"),
    fuel = rows("Fuel"),
    rep = rows("Maintenance"),
    fine = rows("Tickets"),
    km = sum(tr, "distance"),
    cost = sum(rep, "cost") + sum(fine, "fine") + sum(fuel, "total"),
    vehicles = db.Vehicles.filter(inScope),
    totalKm = 0,
    l = 0;
  let lines = vehicles.map((v) => {
    let is = (x) => x.vehicle === v.plate,
      last,
      lit = 0,
      dist = 0,
      used = 0;
    for (let x of fuel
      .filter(is)
      .sort((a, b) => a.date.localeCompare(b.date))) {
      lit += Number(x.liters) || 0;
      if (x.fullTank === "Yes") {
        if (last != null && x.odometer >= last) {
          dist += x.odometer - last;
          used += lit;
        }
        last = x.odometer;
        lit = 0;
      }
    }
    totalKm += dist;
    l += used;
    let driving =
        db.Trips.filter(
          (x) =>
            is(x) &&
            Number.isFinite(time(x.start)) &&
            (!x.end || Number.isFinite(time(x.end))),
        ).reduce(
          (n, x) =>
            n +
            Math.max(
              0,
              Math.min(end, time(x.end || now(db))) -
                Math.max(begin, time(x.start)),
            ),
          0,
        ) / 3600000,
      down = sum(rep.filter(is), "downtimeDays");
    return [
      v.model,
      fmt(sum(tr.filter(is), "distance")),
      used ? fmt(dist / used) : "—",
      fmt(driving),
      fmt(Math.max(0, (end - begin) / 3600000 - driving - down * 24)),
      cash(sum(rep.filter(is), "cost")),
      cash(sum(fine.filter(is), "fine")),
      down,
    ];
  });
  function table(cols, lines) {
    return (
      '<div class="table"><table>' +
      [cols, ...lines]
        .map(
          (r) =>
            "<tr>" + r.map((a) => "<td>" + esc(a) + "</td>").join("") + "</tr>",
        )
        .join("") +
      "</table></div>"
    );
  }
  let delivered = rows("Orders").filter((x) => x.status === "Delivered");
  return (
    '<div class="stats">' +
    [
      ["Cost per km", km ? cash(cost / km) : "—"],
      ["Distance", fmt(km) + " km"],
      ["Full-tank km/L", l ? fmt(totalKm / l) : "—"],
      [
        "Open trips",
        db.Trips.filter((x) => inScope(x) && !x.end && time(x.start) < end)
          .length,
      ],
    ]
      .map(([a, b]) => '<div class="card">' + a + "<h3>" + b + "</h3></div>")
      .join("") +
    "</div>" +
    (!tr.length && !rep.length && !fine.length && !fuel.length
      ? '<p class="notice">No activity in this period. Choose another date range or branch.</p>'
      : "") +
    expenseCharts(vehicles, tr, fuel, rep, fine, lo, hi) +
    "<h3>Vehicle expenses · NPR</h3>" +
    table(
      [
        "Vehicle",
        "Plate",
        "Fuel",
        "Maintenance",
        "Fines",
        "Total",
        "Cost / km",
      ],
      breakdown.map(({ v, values }) => [
        v.model,
        v.plate,
        ...[...expenseKeys, "Total", "Cost / km"].map((key) =>
          values[key] === null ? "—" : fmt(values[key]),
        ),
      ]),
    ) +
    "<h3>Vehicle performance</h3>" +
    table(
      [
        "Vehicle",
        "km",
        "km/L",
        "Driving h",
        "Idle h",
        "Maintenance",
        "Fines",
        "Downtime days",
      ],
      lines,
    ) +
    "<p>Idle hours estimate excludes driving and recorded downtime. Fuel economy uses complete full-tank intervals.</p><h3>Driver fines</h3>" +
    table(
      ["Driver", "Employee ID", "Total"],
      db.Drivers.filter((x) =>
        selectedVehicle ? fine.some((y) => y.driver === x.name) : match(x),
      ).map((x) => [
        x.name,
        x.employeeId,
        cash(
          sum(
            fine.filter((y) => y.driver === x.name),
            "fine",
          ),
        ),
      ]),
    ) +
    "<h3>Supplier delivery</h3>" +
    table(
      ["Supplier", "Delivered", "On time"],
      db.Suppliers.filter(
        (x) => !selectedVehicle || delivered.some((y) => y.supplier === x.name),
      ).map((x) => {
        let a = delivered.filter((y) => y.supplier === x.name);
        return [
          x.name,
          a.length,
          a.length
            ? fmt((100 * a.filter((y) => y.onTime).length) / a.length) + "%"
            : "—",
        ];
      }),
    )
  );
}
sessionStorage.removeItem("uid");
let fetchingUpdates = false;
async function syncInbox() {
  if (
    !u ||
    !db ||
    document.hidden ||
    fetchingUpdates ||
    sending ||
    readingThread ||
    modal.open ||
    (privateFleet && page === "Locations")
  )
    return;
  fetchingUpdates = true;
  const account = u.email;
  const before = new Set(db.notices.map((n) => n.id));
  const last = db.messages.at(-1)?.id || 0;
  try {
    await api();
    if (u?.email !== account) return;
    counters();
    const message = db.messages.find((m) => m.id > last && mailUnread(m));
    const notice = db.notices.find((n) => !n.read && !before.has(n.id));
    if (message && thread !== message.sender)
      toast(
        "New message from " +
          db.contacts.find((a) => a.email === message.sender)?.name,
      );
    else if (notice) toast(notice.label);
    if (modal.open) return;
    if (page === "Messages" && thread) showThread();
    else if (
      [
        "Messages",
        "Notifications",
        "Approvals",
        "Live",
        "Alerts",
        "Movements",
        "Requests",
        "Home",
        "Executive",
        "Budgets",
        "Audit",
        "Dashboard",
      ].includes(page) &&
      !document.activeElement.matches("select,input,textarea")
    )
      refreshContent();
  } catch (e) {
    if (page === "Messages" || page === "Notifications")
      toast("Updates unavailable. Reconnecting…");
  } finally {
    fetchingUpdates = false;
  }
}
window.addEventListener("storage", (e) => {
  if (e.key === "pilot") syncInbox();
});
document.addEventListener("visibilitychange", syncInbox);
setInterval(syncInbox, 10000);
if (location.protocol !== "file:" && sessionStorage.token)
  api()
    .then(() => go("Home"))
    .catch(() => login());
else login();
document.addEventListener("visibilitychange", updateClock);
document.addEventListener("visibilitychange", () => {
  if (privateFleet && page === "Locations") {
    positions = [];
    refreshContent();
    if (!document.hidden) refreshMap();
  }
});
window.addEventListener("pageshow", updateClock);
setInterval(updateClock, 1000);
setInterval(() => {
  if (privateFleet && page === "Locations" && u && !document.hidden)
    refreshMap();
}, 10000);
