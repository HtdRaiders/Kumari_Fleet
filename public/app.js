const $ = (s) => document.querySelector(s),
  main = $("main"),
  modal = $("dialog"),
  icon = (n) => '<i data-lucide="' + n + '"></i>',
  draw = () => lucide.createIcons(),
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
  escorts: "Escort names",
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
  $("output").textContent = s;
  clearTimeout(timer);
  timer = setTimeout(() => ($("output").textContent = ""), 3400);
}
async function api(q = {}) {
  if (location.protocol === "file:") {
    let all = expandPilot(JSON.parse(localStorage.pilot || "null") || seed());
    if (q.logout) {
      sessionStorage.clear();
      return;
    }
    if (q.login != null) sessionStorage.uid = q.login;
    u = users[sessionStorage.uid];
    if (!u) return login();
    if (q.key) save(all, u, q);
    localStorage.pilot = JSON.stringify(all);
    db = view(all, u);
    return;
  }
  let a = await fetch("/api", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: sessionStorage.token || "",
      },
      body: JSON.stringify(q),
    }),
    b = await a.json();
  if (a.status === 401 || q.logout) {
    sessionStorage.removeItem("token");
    u = null;
    return login();
  }
  if (b.error) throw Error(b.error);
  sessionStorage.token = b.token;
  u = b.u;
  db = b.db;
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
  clock.lastElementChild.textContent = stamp.slice(11) + " NPT";
}
function login() {
  page = "";
  modal.close();
  main.innerHTML = `<div class="login"><section class="art">${brand}<h1>Every journey,<br><em>accounted for.</em></h1><div class="hero-note">A clearer view of every vehicle, trip and handover.</div></section><section class="signin"><div class="box"><small class="pilot"><b></b>Pilot demo</small><h2>Welcome back</h2><p>Choose your role to explore daily fleet operations.</p>
${[0, 4, 5].map((n, i) => `<button class="role ${roleIndex === i ? "chosen" : ""}" onclick="roleIndex=${i};selected=${n};login()"><span class="tile">${icon(["steering-wheel", "shield-check", "shopping-bag"][i].replace("steering-wheel", "car-front"))}</span><span>${users[n].role}<small>${["Log trips, fuel and issues", "Manage fleet and approvals", "Manage suppliers and orders"][i]}</small></span><b></b></button>`).join("")}
<label>Demo account<select onchange="selected=+this.value">${users.map((a, i) => (a.role === users[selected].role ? `<option value="${i}" ${selected === i ? "selected" : ""}>${a.name} · ${a.branch}</option>` : "")).join("")}</select></label>
${button("Sign in " + icon("arrow-right"), "enter()", "", "primary wide")}<footer>${icon("info")} Simulated data only</footer>${nepalClock()}</div></section></div>`;
  updateClock();
  draw();
}
async function enter() {
  try {
    await api({ login: selected });
    go("Home");
  } catch (e) {
    toast(e.message);
  }
}
async function logout() {
  await api({ logout: true });
  u = null;
  login();
}
const nav = {
  Home: "house",
  Live: "radio",
  Dashboard: "chart-column",
  Alerts: "bell",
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
  Home: "Home",
  Live: "Live status",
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
  Settings: "Adjust operating thresholds for the pilot workspace.",
  Approvers: "Manage who can approve requests and secure movements.",
};
const heading = (k) => headings[k] || k,
  driver = () => u.role === "Driver",
  admin = () => u.role === "Admin";
function go(k) {
  if (!u) return;
  page = k === "Home" && !driver() ? (admin() ? "Live" : "Orders") : k;
  branch = filter = from = to = supplierFilter = "";
  render();
  scrollTo(0, 0);
}
function render() {
  let list = driver()
    ? ["Home", "Trips", "Fuel", "Issues", "Tickets"]
    : admin()
      ? Object.keys(nav).slice(1)
      : ["Orders", "Requests", "Suppliers"];
  main.innerHTML = `<div class="layout"><aside>${brand}<div class="workspace-label">FLEET OPERATIONS</div><nav>${list.map((k) => button(heading(k), "go('" + k + "')", nav[k], page === k ? "active" : "")).join("")}</nav><div class="side-note"><span class="pulse"></span><span><b>Pilot workspace</b><small>Simulated operational data</small></span></div></aside><div class="shade" onclick="$('aside').classList.remove('show')"></div><article><header><button class="menu" onclick="$('aside').classList.toggle('show')" aria-label="Menu">${icon("menu")}</button><div class="top-date">${icon("calendar-days")} ${nepalClock()}<span class="top-chip">Pilot demo</span></div><div class="user"><b>${esc(u.name)}</b><small>${u.role} · ${u.branch}</small></div>${button("", "logout()", "log-out", "exit")}</header><section id="body"></section><footer class="site-footer">Kumari Fleet <span>·</span> Simulated pilot workspace <span>·</span> For demonstration</footer></article></div>`;
  updateClock();
  $(".exit").title = "Sign out";
  refreshContent();
}
const pill = (s) =>
  `<span class="pill ${["Incident", "Overdue", "Critical", "Rejected", "Expired", "Unpaid"].includes(s) ? "red" : ["Driving", "In Transit", "Ordered"].includes(s) ? "blue" : ["Idle", "Delivered", "Approved", "Paid", "Resolved", "Closed"].includes(s) ? "green" : "amber"}">${esc(s)}</span>`;
function home() {
  let { d, v, t, m } = context(db, u);
  return `<h2>Hello, ${esc(d.name.split(" ")[0])}</h2><p>${d.branch} · Employee ID ${esc(d.employeeId)}</p><div class="vehicle"><div>${pill(d.status)}<h2>${esc(v.model)}</h2><b>${esc(v.plate)}</b><p>${fmt(v.odometer)} km · ${v.fuel}</p></div></div>
${t ? `<div class="card"><b>${esc(t.from)} → ${esc(t.to)}</b><p>${t.purpose} · Started ${t.start.slice(11, 16)} · ${fmt(t.startOdometer)} km</p></div>` : ""}
${m ? `<div class="card">${pill(state(db, m))} ${esc(m.reference)} <div class="row">${!t ? button("Confirm handover", "openForm('Confirm')", "check") : ""}${button("Incident", "openForm('Incident')", "siren", "soft")}</div></div>` : ""}
<div class="actions">${[t ? "End" : "Start", "Fuel", "Problem", "Ticket"].map((k, i) => button([t ? "End trip" : "Start trip", "Add fuel", "Report a problem", "Add traffic ticket"][i], "openForm('" + k + "')", ["route", "fuel", "triangle-alert", "ticket"][i], i ? "action" : "action primary")).join("")}</div><h3>Recent trips</h3>${cards("Trips", db.Trips.slice(-3).reverse())}`;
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
    branchable = [
      "Live",
      "Alerts",
      "Dashboard",
      "Movements",
      "Orders",
      "Requests",
      "Drivers",
      "Vehicles",
    ].includes(k),
    create =
      !driver() && schema[k] && !["Issues", "Tickets", "Settings"].includes(k);
  $("#body").innerHTML =
    k === "Home"
      ? home()
      : `<div class="bar page-head"><div class="page-title"><span class="eyebrow">FLEET OPERATIONS</span><h2>${heading(k)}</h2><p>${pageDescriptions[k] || "Manage this area of the fleet workspace."}</p></div>${create ? button("New " + singular(k), "openForm('" + k + "')", "plus") : ""}</div>
<div class="filters">${branchable ? `<select aria-label="Branch" onchange="branch=this.value;refreshContent()"><option value="">All branches</option>${choose(branches, branch)}</select>` : ""}
${
  k === "Orders"
    ? `<select aria-label="Supplier" onchange="supplierFilter=this.value;refreshContent()"><option value="">All suppliers</option>${choose(
        db.Suppliers.map((x) => x.name),
        supplierFilter,
      )}</select><select aria-label="Order status" onchange="filter=this.value;refreshContent()"><option value="">All statuses</option>${choose(["Ordered", "Overdue", "Delivered", "Cancelled"], filter)}</select>`
    : ""
}
${k === "Requests" ? `<select aria-label="Approval" onchange="filter=this.value;refreshContent()"><option value="">All approvals</option>${choose(["Pending", "Approved", "Rejected"], filter)}</select>` : ""}
${k === "Dashboard" ? `<label>From<input type="date" value="${from || dt(7)}" onchange="from=this.value;refreshContent()"></label><label>To<input type="date" value="${to || today(db)}" onchange="to=this.value;refreshContent()"></label>` : ""}
${k === "Movements" ? `<select onchange="filter=this.value;refreshContent()"><option value="">Today & outstanding</option>${choose(["All dates", "Scheduled", "In Transit", "Delivered", "Overdue", "Incident"], filter)}</select>` : ""}</div>
${content(k)}`;
  draw();
}
const single = {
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
let chartMetric = "Distance";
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
function chart(vehicles, trips, maintenance, fines) {
  const [records, field] = {
    Distance: [trips, "distance"],
    Maintenance: [maintenance, "cost"],
    Fines: [fines, "fine"],
  }[chartMetric];
  const values = vehicles.map((v) =>
    records
      .filter((x) => x.vehicle === v.plate)
      .reduce((n, x) => n + (Number(x[field]) || 0), 0),
  );
  const peak = Math.max(1, ...values);
  return `<section class="card graph"><div class="bar"><h3>By vehicle</h3><select aria-label="Chart metric" onchange="chartMetric=this.value;refreshContent()">${choose(["Distance", "Maintenance", "Fines"], chartMetric)}</select></div>${vehicles.map((v, i) => `<div class="measure"><span>${esc(v.model)}</span><div><b style="width:${(values[i] * 100) / peak}%"></b></div><strong>${field === "distance" ? fmt(values[i]) + " km" : cash(values[i])}</strong></div>`).join("")}</section>`;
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
  if (k === "Approvals")
    return ["Requests", "Movements"]
      .map(
        (a) =>
          "<h3>" +
          heading(a) +
          "</h3>" +
          cards(
            a,
            db[a].filter((x) => x.approval === "Pending"),
          ),
      )
      .join("");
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
              ? state(db, x)
              : k === "Orders" && lateOrder(x)
                ? "Overdue"
                : x.approval || x.status || x.newStatus;
        return `<button class="card record" onclick="detail('${k}',${x.id})"><div>${esc(name)}<small>${esc(
          [
            x.date || x.timestamp || x.plannedDeparture,
            x.plate || (x.vehicle !== name && x.vehicle),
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
${k === "Requests" && x.approval === "Approved" && !db.Orders.some((o) => String(o.request) === String(id) && o.status !== "Cancelled") ? button("Create purchase order", "orderFor(" + id + ")", "package", "primary wide") : ""}
${edit ? button("Edit " + singular(k), "openForm('" + k + "'," + id + ")", "pencil", "wide") : ""}
${k === "Orders" && edit ? button("Record delivery", "openForm('Delivery'," + id + ")", "package-check", "primary wide") + button("Cancel order", "cancelOrder(" + id + ")", "", "soft wide") : ""}
${admin() && x.approval === "Pending" ? (allowed(db, u, x, k) ? `<label>Comment<textarea id="comment"></textarea></label><div class="row">${["Approved", "Rejected"].map((a, i) => button(i ? "Reject" : "Approve", `submitData({key:'Decision',id:${id},target:'${k}',action:'${a}',values:{comment:$('#comment').value}})`, "", i ? "soft" : "primary")).join("")}</div>` : "<p>No active approval authority.</p>") : ""}<strong class="error"></strong>`);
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
    Start: "Quick look: tires, lights, mirrors, brakes.",
    End: "Start reading · " + t?.startOdometer + " km",
    Confirm: "Type the receiver’s name or attach their confirmation photo.",
    Requests: "Only for estimates above " + cash(limit) + ".",
    Orders: "Above " + cash(limit) + ", link an approved request.",
    Movements: "Use simulated references and bands only. No amounts or routes.",
    Incident: "Do not include amounts or route details.",
  }[k];
  popup(`<h3>${name}</h3>${driver() ? "<small>" + esc(d.name) + " · " + esc(v.plate) + " · " + fmt(v.odometer) + " km</small>" : ""}${note ? '<p class="notice">' + note + "</p>" : ""}
<form>${start ? field("purpose", purposes) + '<div id="dest">' + field("to", "text") + "</div>" : fields(schema[k], x || (k === "Delivery" ? { actualDate: today(db) } : {}), !!x)}
<div id="calc"></div><strong class="error"></strong><button class="primary wide">${start ? "All good, start trip" : k === "End" ? "End trip" : "Save"}</button></form>${start ? button("Report a problem", "openForm('Problem')", "triangle-alert", "wide") : ""}`);
  let f = $("form");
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
      $(".error").textContent = e.message;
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
    toast("Saved successfully");
  } catch (e) {
    $(".error").textContent = e.message;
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
  let rows = (k) =>
      db[k].filter(
        (x) =>
          match(x) &&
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
    vehicles = db.Vehicles.filter(match),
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
        db.Trips.filter((x) => match(x) && !x.end && time(x.start) < end)
          .length,
      ],
    ]
      .map(([a, b]) => '<div class="card">' + a + "<h3>" + b + "</h3></div>")
      .join("") +
    "</div>" +
    (!tr.length && !rep.length && !fine.length && !fuel.length
      ? '<p class="notice">No activity in this period. Choose another date range or branch.</p>'
      : "") +
    chart(
      vehicles,
      tr.filter((x) => x.end),
      rep,
      fine,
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
      db.Drivers.filter(match).map((x) => [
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
      db.Suppliers.map((x) => {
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
if (sessionStorage.token || sessionStorage.uid != null)
  api()
    .then(() => go("Home"))
    .catch(() => login());
else login();
document.addEventListener("visibilitychange", updateClock);
window.addEventListener("pageshow", updateClock);
setInterval(updateClock, 1000);
setInterval(async () => {
  if (
    u &&
    !modal.open &&
    !document.activeElement.matches("select,input,textarea")
  ) {
    try {
      await api();
      if (
        u &&
        !modal.open &&
        [
          "Live",
          "Alerts",
          "Movements",
          "Approvals",
          "Home",
          "Dashboard",
        ].includes(page)
      )
        refreshContent();
    } catch {
      toast("Refresh failed");
    }
  }
}, 30000);
