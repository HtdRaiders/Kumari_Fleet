// Shared access prompt for simulated data only. Private GPS uses per-user credentials.
async function demoPasswordMatches(value) {
  if (typeof value !== "string" || !value) return false;
  const bytes = await globalThis.crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return (
    Array.from(new Uint8Array(bytes), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("") ===
    "07cbefa024bef392178d8e3a067b27a86c9135c30120db7860875b384a75cae2"
  );
}
const branches = [
    "Head Office",
    "Maharajgunj Branch",
    "Lakeside Branch",
    "Bhaktapur Branch",
    "Biratnagar Branch",
    "Butwal Branch",
    "Bharatpur Branch",
    "Patan Branch",
    "Birtamod Branch",
    "Birgunj Branch",
  ],
  [H, M, L] = branches,
  names = [
    "Ram Bahadur Thapa",
    "Dil Bahadur Gurung",
    "Suman Shrestha",
    "Krishna Tamang",
    "Anita Shah",
    "Nisha Rai",
    "Asha Maharjan",
    "Kiran Karki",
    "Puja Gurung",
    "Ramesh Lama",
    "Nabin Shakya",
    "Sunita Limbu",
    "Bikash Yadav",
  ],
  users = names.map((name, i) => ({
    name,
    role: i === 4 ? "Admin" : i === 5 ? "Procurement Officer" : "Driver",
    branch: i >= 6 ? branches[i - 3] : [M, L][i] || H,
    email: i === 4 ? "admin@kumari.example" : "pilot" + i + "@kumari.example",
  }));
users[4].position = "Fleet Manager";
users[4].branch = "All branches";
const branchManagers = [
  "Kabita KC",
  "Gopal Rana",
  "Manoj Rai",
  "Sandhya Thapa",
  "Bina Gurung",
  "Saroj Joshi",
  "Amit Shrestha",
  "Rekha Shah",
  "Priya Singh",
];
const reviewers = [
  ...branches.slice(1).map((branch, i) => ({
    name: branchManagers[i],
    branch,
    position: "Branch Manager",
    email: "bm" + (i + 1) + "@kumari.example",
  })),
  ...["Arun Karki", "Sabina Lama", "Rohit Nepal"].map((name, i) => ({
    name,
    branch: H,
    position: "Logistics Department",
    email: "ho" + (i + 1) + "@kumari.example",
  })),
].map((x) => ({ ...x, role: "Admin", reviewOnly: true }));
users.push(...reviewers);
function approvalPilot(db) {
  if (db.approvalPilot) return db;
  function insert(key, record) {
    const id =
      Math.max(db.sequences?.[key] || 0, ...db[key].map((x) => x.id)) + 1;
    db[key].push({ ...record, id });
  }
  for (const reviewer of reviewers) {
    if (!db.Approvers.some((a) => a.email === reviewer.email))
      insert("Approvers", {
        scope: reviewer.branch,
        email: reviewer.email,
        role: reviewer.position,
        applies: "Both",
        active: "Yes",
      });
  }
  const branch = "Birgunj Branch",
    name = "Bikash Yadav";
  let plate = "NA 8 CHA 9201";
  while (db.Vehicles.some((v) => v.plate === plate)) plate += "A";
  let employeeId = "EMP-1011";
  while (db.Drivers.some((d) => d.employeeId === employeeId)) employeeId += "B";
  if (!db.Drivers.some((d) => d.name === name)) {
    insert("Drivers", {
      name,
      employeeId,
      branch,
      phone: "9800002199",
      locationType: "Branch",
      defaultVehicle: plate,
      license: "SIM-4399",
      licenseExpiry: dt(-180),
      employment: "Active",
      authorized: "Yes",
      status: "Idle",
    });
    insert("Vehicles", {
      plate,
      model: "Tata Safari",
      type: "SUV",
      fuel: "Diesel",
      year: 2024,
      branch,
      locationType: "Branch",
      assignedDriver: name,
      odometer: 18500,
      status: "Idle",
      lastChange: stamp(1),
      serviceDate: dt(-50),
      serviceKm: 20000,
      insuranceExpiry: dt(-120),
      registrationExpiry: dt(-190),
    });
    let reference = "SM-BIR-201";
    while (db.Movements.some((m) => m.reference === reference))
      reference += "B";
    insert("Movements", {
      branch,
      from: branch,
      to: H,
      type: "Cash",
      valueBand: "Medium",
      reference,
      requestedBy: name,
      date: stamp(1 / 24),
      plannedDeparture: stamp(-2 / 24).slice(0, 16),
      plannedArrival: stamp(-7 / 24).slice(0, 16),
      escorts: "Pilot security guard 21",
      approval: "Pending",
      status: "Scheduled",
      incident: false,
    });
    insert("Requests", {
      branch,
      vehicle: plate,
      item: "Replacement spare tire",
      category: "Tires",
      reason: "Replace worn spare tire",
      urgency: "Urgent",
      estimate: 7600,
      quantity: 1,
      date: stamp(2 / 24),
      requestedBy: name,
      approval: "Pending",
      preferredSupplier: firms[4],
    });
  }
  db.approvalPilot = true;
  return db;
}

const opts = (s) => s.split("|"),
  purposes = opts(
    "Site visit|Cash transfer|Gold or valuables transfer|Staff pickup|Office supplies|Document delivery|Other",
  ),
  issues = opts(
    "Flat or damaged tire|Brakes|Engine|Electrical|Mirror or glass|Body damage|Air conditioning|Warning light|Other",
  ),
  violations = opts(
    "Speeding|Illegal parking|Red light or signal|No seat belt|Wrong lane or overtaking|Missing documents|Other",
  ),
  fuels = opts("Diesel|Petrol|Electric|Hybrid"),
  types = opts(
    "Fuel station|Garage or workshop|Spare parts|Tire shop|Office supplies|Other",
  ),
  yes = ["Yes", "No"],
  active = ["Active", "Inactive"],
  plates = opts(
    "BA 21 CHA 4582|GA 3 CHA 7124|BA 18 CHA 3351|BA 22 CHA 8142|BA 19 CHA 6035",
  ),
  firms = opts(
    "Hilltop Fuel|Lakeview Oil|Summit Garage|Valley Motors|Peak Tires|Himal Parts|Lotus Stationery",
  );
const schema = {
  Vehicles: {
    plate: "text",
    model: "text",
    year: "#",
    type: opts("Car|SUV|Van|Pickup|Motorcycle|Minibus"),
    fuel: fuels,
    branch: branches,
    assignedDriver: "?Drivers",
    odometer: "#",
    status: ["Idle", "In Maintenance"],
    serviceDate: "date",
    serviceKm: "#",
    insuranceExpiry: "date",
    registrationExpiry: "date",
  },
  Drivers: {
    employeeId: "text",
    name: "text",
    phone: "tel",
    branch: branches,
    defaultVehicle: "Vehicles",
    license: "text",
    licenseExpiry: "date",
    employment: opts("Active|On Leave|Suspended"),
    authorized: yes,
  },
  Maintenance: {
    vehicle: "Vehicles",
    date: "date",
    type: opts("Routine service|Repair|Tire change|Battery|Inspection|Other"),
    odometer: "#",
    description: "text",
    cost: "#",
    supplier: "Suppliers",
    issue: "?Issues",
    downtimeDays: "#",
    nextDate: "date",
    nextKm: "#",
  },
  Issues: {
    status: opts("Open|In Progress|Resolved"),
    urgency: opts("Low|Medium|High|Critical"),
  },
  Tickets: {
    status: opts("Unpaid|Paid|Disputed"),
    paymentDate: "?date",
    notes: "?text",
  },
  Suppliers: {
    name: "text",
    type: types,
    contact: "text",
    phone: "tel",
    email: "email",
    location: "text",
    taxNumber: "text",
    approved: yes,
    status: active,
    notes: "?text",
  },
  Requests: {
    branch: branches,
    vehicle: "?Vehicles",
    category: opts(
      "Spare parts|Repair or service|Tires|Battery|Bulk fuel|Office supplies|Other",
    ),
    item: "text",
    quantity: "+",
    estimate: "+",
    preferredSupplier: "?Suppliers",
    urgency: ["Normal", "Urgent"],
    reason: "text",
    attachment: "?file",
    issue: "?Issues",
  },
  Orders: {
    request: "?Requests",
    supplier: "Suppliers",
    vehicle: "?Vehicles",
    branch: branches,
    item: "text",
    quantity: "+",
    unitPrice: "+",
    expectedDate: "date",
  },
  Movements: {
    type: opts("Cash|Gold|Valuables|Documents"),
    reference: "text",
    valueBand: opts("Low|Medium|High"),
    from: branches,
    to: branches,
    plannedDeparture: "datetime-local",
    plannedArrival: "datetime-local",
    escorts: "text",
  },
  Settings: {
    threshold: "#",
    warningDays: "#",
    overdueMinutes: "#",
    ticketDays: "#",
  },
  Approvers: {
    scope: ["All", ...branches],
    email: "email",
    role: opts("Admin|Branch Manager|Logistics Department"),
    applies: opts("Both|Purchase Requests|Secure Movements"),
    active: yes,
  },
  Fuel: {
    odometer: "#",
    liters: "+",
    pricePerLiter: "+",
    supplier: "Stations",
    fullTank: yes,
    receipt: "photo",
  },
  Problem: { type: issues, photo: "photo", safe: yes, description: "?text" },
  Ticket: {
    date: "date",
    type: violations,
    fine: "+",
    photo: "photo",
    location: "text",
  },
  Start: { purpose: purposes, to: "text" },
  Secure: {
    movement: "Approved",
    seal: "text",
    escortPresent: "check",
    routeApproved: "check",
  },
  End: { endOdometer: "#", photo: "photo" },
  Incident: { incidentNotes: "text" },
  Confirm: { receivedBy: "?text", confirmationPhoto: "?photo" },
  Delivery: {
    actualDate: "date",
    receivedBy: "text",
    invoiceNumber: "text",
    invoicePhoto: "photo",
  },
  Decision: { comment: "?text" },
};
const day = 86400000,
  iso = (n) => new Date(n).toISOString().slice(0, 19),
  // Records use Nepal wall time without a timezone suffix (UTC+05:45).
  nepalTime = () => Date.now() + 345 * 60000,
  stamp = (d) => iso(nepalTime() - d * day),
  dt = (d) => stamp(d).slice(0, 10),
  time = (s) => Date.parse(s + (s?.length === 10 ? "T00:00:00Z" : "Z")),
  now = () => stamp(0),
  today = (db) => now(db).slice(0, 10);
function seed() {
  let db = {
    epoch: Date.now(),
    Trips: [],
    StatusLog: [],
    Fuel: [],
    Settings: [
      { threshold: 2000, warningDays: 30, overdueMinutes: 30, ticketDays: 14 },
    ],
    Approvers: ["Admin", "Branch Manager", "Logistics Department"].map(
      (role, i) => ({
        scope: "All",
        email: i ? "review" + i + "@kumari.example" : users[4].email,
        role,
        applies: "Both",
        active: i ? "No" : "Yes",
      }),
    ),
  };
  const list = (n, f) => Array.from({ length: n }, (_, i) => f(i)),
    driver = (i) => names[i % 5 === 4 ? 2 : i % 5],
    branch = (i) => [M, L][i % 5] || H;
  db.Vehicles = list(5, (i) => ({
    plate: plates[i],
    model: [
      "Toyota Hilux",
      "Mahindra Scorpio",
      "Toyota Hiace",
      "Suzuki Swift",
      "Hyundai Creta",
    ][i],
    year: 2021 + i,
    type: ["Pickup", "SUV", "Van", "Car", "SUV"][i],
    fuel: fuels[+(i > 2)],
    branch: branch(i),
    locationType: i < 2 ? "Branch" : H,
    assignedDriver: i < 2 ? names[i] : "",
    odometer: 42100 - i * 4200,
    status: i === 4 ? "In Maintenance" : "Idle",
    lastChange: stamp(1),
    serviceDate: dt(-12 - 12 * i),
    serviceKm: 43000 - i * 4200,
    insuranceExpiry: dt(i === 4 ? 3 : -120),
    registrationExpiry: dt(-25 - i * 30),
  }));
  db.Drivers = list(4, (i) => ({
    name: names[i],
    phone: "980000100" + i,
    branch: branch(i),
    locationType: i < 2 ? "Branch" : H,
    defaultVehicle: plates[i],
    license: "SIM-024" + i,
    licenseExpiry: dt(i === 3 ? -14 : -167),
    employment: "Active",
    authorized: i === 3 ? "No" : "Yes",
    status: "Idle",
  }));
  db.Suppliers = firms.map((name, i) => ({
    name,
    type: types[[0, 0, 1, 1, 3, 2, 4][i]],
    contact: "Pilot " + (i + 1),
    phone: "981000100" + i,
    email: "office" + i + "@example.com",
    location: branch(i),
    taxNumber: "SIM-99" + i,
    approved: "Yes",
    status: "Active",
    notes: "",
  }));
  for (let i = 0; i < 20; i++) {
    let j = i % 5,
      v = db.Vehicles[j],
      date = dt(7 - Math.floor(i / 3)),
      start = date + "T0" + (7 + (i % 3)) + ":00:00",
      end = iso(time(start) + (45 + i) * 60000),
      distance = 35 + i * 2,
      t = {
        date,
        vehicle: v.plate,
        driver: driver(j),
        branch: v.branch,
        category: "Regular",
        preTrip: true,
        start,
        end,
        startOdometer: v.odometer,
        endOdometer: v.odometer + distance,
        distance,
        minutes: 45 + i,
        from:
          db.Trips.filter((x) => x.vehicle === v.plate).at(-1)?.to || v.branch,
        to: i < 10 ? H : v.branch,
        purpose: purposes[i % 2 ? 0 : 3],
        status: "Closed",
      };
    db.Trips.push(t);
    v.odometer += distance;
    v.lastChange = end;
    if (i < 5 || i >= 15)
      db.Fuel.push({
        date: end,
        vehicle: v.plate,
        driver: t.driver,
        odometer: v.odometer,
        liters: 15 + j,
        pricePerLiter: 200,
        total: (15 + j) * 200,
        supplier: firms[i % 2],
        fuel: v.fuel,
        fullTank: "Yes",
      });
  }
  db.Issues = [4, 2, 3].map((j, i) => ({
    date: stamp(i + 1),
    vehicle: plates[j],
    driver: driver(j),
    type: issues[i + 1],
    safe: i ? "Yes" : "No",
    urgency: i ? "Medium" : "Critical",
    status: ["Open", "In Progress", "Resolved"][i],
    resolvedDate: i === 2 ? dt(1) : "",
  }));
  db.Maintenance = list(5, (i) => ({
    date: dt(7),
    vehicle: plates[i],
    type: "Routine service",
    description: "Oil and filter",
    odometer: 42100 - i * 4200,
    cost: 3000 + 500 * i,
    supplier: firms[2 + (i % 2)],
    downtimeDays: i % 3,
    nextDate: db.Vehicles[i].serviceDate,
    nextKm: db.Vehicles[i].serviceKm,
  }));
  db.Tickets = list(4, (i) => ({
    date: dt([17, 5, 4, 2][i]),
    time: "11:20",
    vehicle: plates[i],
    driver: driver(i),
    type: violations[i],
    location: branch(i),
    fine: 500 * (i + 1),
    status: ["Unpaid", "Paid", "Unpaid", "Disputed"][i],
    paymentDate: i === 1 ? dt(3) : "",
  }));
  let decision = (approval = "Approved") => ({
    approval,
    requestedBy: names[5],
    ...(approval === "Pending"
      ? {}
      : { approvedBy: names[4], approvalDate: stamp(5) }),
  });
  db.Requests = list(5, (i) => ({
    date: stamp(6),
    branch: branch(i),
    vehicle: plates[i],
    category: "Spare parts",
    item: [
      "Front tires",
      "Brake pads",
      "Starter battery",
      "Air filters",
      "Roof rack",
    ][i],
    quantity: 1,
    estimate: 4500 + i * 500,
    preferredSupplier: firms[i ? 5 : 4],
    urgency: "Normal",
    reason: "Fleet upkeep",
    ...decision(i < 3 ? "Approved" : i === 3 ? "Pending" : "Rejected"),
  }));
  db.Orders = list(5, (i) => {
    let r = db.Requests[i],
      total = i < 3 ? r.estimate : 1200;
    return {
      date: dt(4),
      request: i < 3 ? String(i + 1) : "",
      supplier: i < 3 ? r.preferredSupplier : firms[6],
      vehicle: r.vehicle,
      branch: r.branch,
      item: i < 3 ? r.item : i === 3 ? "Pens" : "Paper",
      quantity: 1,
      unitPrice: total,
      total,
      approvalRequired: i < 3,
      status: i < 3 ? "Delivered" : "Ordered",
      expectedDate: dt(i < 3 ? 2 : -3),
      ...(i < 3
        ? {
            actualDate: dt(i === 1 ? 1 : 2),
            receivedBy: names[5],
            invoiceNumber: "INV-00" + i,
            onTime: i !== 1,
          }
        : {}),
    };
  });
  db.Movements = list(3, (i) => ({
    date: stamp(6),
    type: ["Cash", "Gold", "Documents"][i],
    reference: "SM-10" + i,
    valueBand: "Medium",
    from: [M, L, H][i],
    to: [H, H, M][i],
    branch: branch(i),
    plannedDeparture: stamp([-1, 4, -3][i] / 24).slice(0, 16),
    plannedArrival: stamp([-2, 2, -4][i] / 24).slice(0, 16),
    escorts: "Pilot security guard " + i,
    ...decision(i === 2 ? "Pending" : "Approved"),
    status: i === 1 ? "In Transit" : "Scheduled",
    incident: false,
  }));
  Object.assign(db.Movements[1], {
    driver: names[1],
    actualDeparture: stamp(4 / 24),
    seal: "SE-12",
    escortPresent: true,
    routeApproved: true,
  });
  db.Trips.push({
    date: db.Movements[1].actualDeparture.slice(0, 10),
    start: db.Movements[1].actualDeparture,
    vehicle: plates[1],
    driver: names[1],
    branch: L,
    from: L,
    to: H,
    purpose: purposes[2],
    category: "Secure",
    movement: "SM-101",
    preTrip: true,
    startOdometer: db.Vehicles[1].odometer,
    status: "Open",
  });
  db.Vehicles[1].status = db.Drivers[1].status = "Driving";
  db.Vehicles[1].lastChange = db.Trips.at(-1).start;
  db.Trips.forEach((t, i) => {
    for (let k of ["start", "end"])
      if (t[k])
        db.StatusLog.push({
          timestamp: t[k],
          vehicle: t.vehicle,
          driver: t.driver,
          trip: i + 1,
          oldStatus: k === "start" ? "Idle" : "Driving",
          newStatus: k === "start" ? "Driving" : "Idle",
        });
  });
  for (let a of Object.values(db))
    if (Array.isArray(a)) a.forEach((x, i) => (x.id = i + 1));
  return expandPilot(db);
}
function expandPilot(db) {
  expandFleet(db);
  if (!db.Budgets) {
    const month = today(db).slice(0, 7);
    db.Budgets = branches.map((branch, i) => ({
      id: i + 1,
      branch,
      month,
      vehicle: "",
      limit: i === 0 ? 35000 : 15000,
      sample: true,
    }));
    db.nextBudgetId = db.Budgets.length;
    for (const v of db.Vehicles.slice(0, 3)) {
      db.Budgets.push({
        id: ++db.nextBudgetId,
        branch: v.branch,
        month,
        vehicle: v.plate,
        limit: 10000,
        sample: true,
      });
    }
  }
  return db;
}
function expandFleet(db) {
  if (db.expandedPilot) return approvalPilot(db);
  const add = (key, record) => {
    record.id = db[key].length + 1;
    db[key].push(record);
    return record;
  };
  function assignId(driver) {
    if (driver.employeeId) return;
    let n = 1000 + driver.id;
    while (db.Drivers.some((d) => d.employeeId === "EMP-" + n)) n++;
    driver.employeeId = "EMP-" + n;
  }
  db.Drivers.forEach(assignId);
  for (const movement of db.Movements) delete movement.phoneCharged;
  const extra = [
    [
      "BA 24 CHA 8101",
      "Tata Nexon",
      "SUV",
      "Petrol",
      "Valley Auto Care",
      "Garage or workshop",
      "Brake service",
      6400,
    ],
    [
      "KO 4 CHA 8102",
      "Isuzu D-Max",
      "Pickup",
      "Diesel",
      "Koshi Fuel Point",
      "Fuel station",
      "Bulk fuel",
      15000,
    ],
    [
      "LU 5 CHA 8103",
      "Suzuki Dzire",
      "Car",
      "Petrol",
      "Lumbini Wheels",
      "Tire shop",
      "Rear tires",
      12400,
    ],
    [
      "NA 6 CHA 8104",
      "Toyota Innova",
      "Van",
      "Diesel",
      "Narayani Parts",
      "Spare parts",
      "Alternator",
      9200,
    ],
    [
      "BA 25 CHA 8105",
      "Honda City",
      "Car",
      "Petrol",
      "Patan Paper House",
      "Office supplies",
      "Printer paper",
      3600,
    ],
    [
      "ME 3 CHA 8106",
      "Mahindra Bolero",
      "Pickup",
      "Diesel",
      "Eastern Motors",
      "Garage or workshop",
      "Routine service",
      5200,
    ],
  ];
  extra.forEach(
    ([plate, model, type, fuel, supplier, kind, item, estimate], i) => {
      const { name, branch } = users[i + 6];
      if (
        db.Drivers.some((d) => d.name === name) ||
        db.Vehicles.some((v) => v.plate === plate)
      )
        return;
      const d = add("Drivers", {
        name,
        branch,
        phone: "980000210" + i,
        locationType: "Branch",
        defaultVehicle: plate,
        license: "SIM-430" + i,
        licenseExpiry: dt(-35 - i * 25),
        employment: "Active",
        authorized: i % 2 ? "No" : "Yes",
        status: "Idle",
      });
      assignId(d);
      const v = add("Vehicles", {
        plate,
        model,
        type,
        fuel,
        year: 2020 + i,
        branch,
        locationType: "Branch",
        assignedDriver: name,
        odometer: 14300 + i * 2720,
        status: "Idle",
        serviceDate: dt(-14 - i * 9),
        serviceKm: 15800 + i * 2720,
        insuranceExpiry: dt(-19 - i * 22),
        registrationExpiry: dt(-60 - i * 6),
      });
      if (!db.Suppliers.some((s) => s.name === supplier))
        add("Suppliers", {
          name: supplier,
          type: kind,
          contact: [
            "Maya Rana",
            "Ravi Das",
            "Anil Thapa",
            "Ritu Rai",
            "Sita Joshi",
            "Dev Limbu",
          ][i],
          phone: "981000230" + i,
          email: "supplier" + i + "@example.com",
          location: branch,
          taxNumber: "SIM-410" + i,
          approved: "Yes",
          status: "Active",
          notes: "",
        });
      for (let j = 0; j < 10; j++) {
        const date = dt(10 - j),
          start = date + "T" + (j % 2 ? "13" : "09") + ":00:00",
          minutes = 55 + 3 * i + j * 2,
          end = iso(time(start) + minutes * 60000),
          distance = 29 + i * 4 + j * 2;
        const site = branch.replace(" Branch", " Service Centre");
        const trip = add("Trips", {
          date,
          vehicle: plate,
          driver: name,
          branch,
          category: "Regular",
          preTrip: true,
          start,
          end,
          startOdometer: v.odometer,
          endOdometer: v.odometer + distance,
          distance,
          minutes,
          from: j % 2 ? site : branch,
          to: j % 2 ? branch : site,
          purpose: purposes[[0, 3, 4, 5][j % 4]],
          status: "Closed",
        });
        v.odometer += distance;
        v.lastChange = end;
        for (const [timestamp, oldStatus, newStatus] of [
          [start, "Idle", "Driving"],
          [end, "Driving", "Idle"],
        ])
          add("StatusLog", {
            timestamp,
            driver: name,
            vehicle: plate,
            trip: trip.id,
            oldStatus,
            newStatus,
          });
        if ([0, 5, 9].includes(j)) {
          const liters = 14 + i + (j === 5 ? 3 : 0);
          add("Fuel", {
            date: end,
            vehicle: plate,
            driver: name,
            odometer: v.odometer,
            liters,
            pricePerLiter: 200,
            total: liters * 200,
            supplier: firms[i % 2],
            fuel,
            fullTank: "Yes",
          });
        }
      }
      add("Maintenance", {
        vehicle: plate,
        date: dt(6),
        type: "Inspection",
        odometer: v.odometer - (215 + 20 * i),
        description: "Brake and fluid inspection",
        cost: 1500 + i * 250,
        supplier: firms[2 + (i % 2)],
        downtimeDays: 0,
        nextDate: v.serviceDate,
        nextKm: v.serviceKm,
      });
      if (i % 2 === 0)
        add("Tickets", {
          date: dt(3 + i),
          time: "11:10",
          vehicle: plate,
          driver: name,
          location: branch,
          type: violations[i],
          fine: 500 + i * 250,
          status: "Unpaid",
        });
      if (i % 2)
        add("Issues", {
          date: stamp(2),
          vehicle: plate,
          driver: name,
          type: issues[i + 1],
          safe: "Yes",
          urgency: "Medium",
          status: i === 1 ? "In Progress" : "Open",
          resolvedDate: "",
        });
      const approval = i === 5 ? "Pending" : "Approved";
      const req = add("Requests", {
        date: stamp(7),
        branch,
        vehicle: plate,
        category: [
          "Repair or service",
          "Bulk fuel",
          "Tires",
          "Spare parts",
          "Office supplies",
          "Repair or service",
        ][i],
        item,
        quantity: 1,
        estimate,
        preferredSupplier: supplier,
        urgency: i === 5 ? "Urgent" : "Normal",
        reason: "Branch fleet operations",
        requestedBy: names[5],
        approval,
        ...(i === 5 ? {} : { approvedBy: names[4], approvalDate: stamp(6) }),
      });
      if (i < 4)
        add("Orders", {
          date: dt(5),
          request: String(req.id),
          supplier,
          vehicle: plate,
          branch,
          item,
          quantity: 1,
          unitPrice: estimate,
          total: estimate,
          approvalRequired: estimate > db.Settings[0].threshold,
          status: i < 2 ? "Delivered" : "Ordered",
          expectedDate: dt([3, 3, 1, -2][i]),
          ...(i < 2
            ? {
                actualDate: dt(3 - i),
                receivedBy: name,
                invoiceNumber: "SIM-INV-4" + i,
                onTime: i === 0,
              }
            : {}),
        });
      if (d.authorized === "Yes")
        add("Movements", {
          date: stamp(1),
          branch,
          from: branch,
          to: H,
          type: "Cash",
          reference: "SM-BR-" + i,
          valueBand: "Low",
          plannedDeparture: stamp(-1 / 24).slice(0, 16),
          plannedArrival: stamp(-3 / 24).slice(0, 16),
          escorts: "Pilot security guard " + (10 + i),
          requestedBy: names[5],
          approval: "Approved",
          approvedBy: names[4],
          approvalDate: stamp(0.5),
          status: "Scheduled",
          incident: false,
        });
    },
  );
  db.expandedPilot = true;
  return approvalPilot(db);
}

function context(db, u) {
  let d = db.Drivers.find((x) => x.name === u.name),
    t = db.Trips.find((x) => x.driver === u.name && x.status === "Open"),
    v = db.Vehicles.find((x) => x.plate === (t?.vehicle || d?.defaultVehicle)),
    m = db.Movements.find(
      (x) =>
        x.driver === u.name &&
        !x.receivedBy &&
        !x.confirmationPhoto &&
        x.actualDeparture,
    );
  return { d, v, t, m };
}
function state(db, m) {
  return m.incident
    ? "Incident"
    : m.status !== "Delivered" &&
        m.approval === "Approved" &&
        time(m.plannedArrival) + db.Settings[0].overdueMinutes * 60000 <
          time(now(db))
      ? "Overdue"
      : m.status;
}
function allowed(db, u, r, k) {
  if (u.role !== "Admin" || (u.reviewOnly && r.branch !== u.branch))
    return false;
  return db.Approvers.some(
    (a) =>
      a.active === "Yes" &&
      a.email === u.email &&
      a.role === (u.reviewOnly ? u.position : u.role) &&
      ["All", r.branch].includes(a.scope) &&
      [
        "Both",
        k === "Requests" ? "Purchase Requests" : "Secure Movements",
      ].includes(a.applies),
  );
}
function available(db, d, m) {
  return (
    d?.authorized === "Yes" &&
    m.approval === "Approved" &&
    m.from === d.branch &&
    (!db.Drivers.some((x) => x.name === m.requestedBy) ||
      m.requestedBy === d.name) &&
    !m.actualDeparture &&
    !m.incident
  );
}
function contactsFor(db, u) {
  function office(a) {
    if (a.role !== "Driver") return a.branch;
    return db.Drivers.find((d) => d.name === a.name)?.branch;
  }
  const manager = (a) => a.role === "Admin" && !a.reviewOnly;
  return users
    .filter((a) => {
      if (a.email === u.email || !office(a) || !office(u)) return false;
      if (manager(a) || manager(u)) return true;
      if (a.role === "Procurement Officer" || u.role === "Procurement Officer")
        return a.role === "Admin" || u.role === "Admin";
      return (
        office(a) === office(u) && (a.role === "Admin" || u.role === "Admin")
      );
    })
    .map((a) => ({ ...a, branch: office(a) }));
}
function notificationItems(data, u) {
  const list = [],
    s = data.Settings[0],
    admin = u.role === "Admin",
    driver = u.role === "Driver";
  function note(key, x, label, summary, when, priority = 2, tag = label) {
    const id = [key, x.id, tag, when].join("|");
    list.push({ id, key, record: x.id, label, summary, when, priority });
  }
  for (const key of ["Requests", "Movements"]) {
    for (const x of data[key] || []) {
      const movement = key === "Movements",
        kind = movement ? "Secure movement" : "Purchase request";
      const name = x.reference || x.item;
      if (x.approval === "Pending" && admin && allowed(data, u, x, key))
        note(
          key,
          x,
          kind + " awaiting approval",
          [name, x.requestedBy, x.branch].join(" · "),
          x.date,
          1,
        );
      if (
        x.approval !== "Pending" &&
        (x.requestedBy === u.name ||
          (!movement && u.role === "Procurement Officer") ||
          (movement &&
            driver &&
            x.approval === "Approved" &&
            !x.actualDeparture))
      )
        note(
          key,
          x,
          kind + " " + x.approval.toLowerCase(),
          [name, x.approvedBy, x.comment].filter(Boolean).join(" · "),
          x.approvalDate || x.date,
          1,
        );
      if (movement) {
        const status = state(data, x);
        if (["Incident", "Overdue", "Delivered"].includes(status))
          note(
            key,
            x,
            "Secure movement · " + status,
            name + " · " + x.branch,
            x.confirmedAt || x.incidentAt || x.plannedArrival,
            status === "Delivered" ? 2 : 0,
          );
      }
    }
  }
  for (const x of data.Issues || []) {
    if (x.status !== "Resolved" && x.urgency === "Critical")
      note(
        "Issues",
        x,
        "Critical vehicle issue",
        x.vehicle + " · " + x.type,
        x.date,
        0,
      );
    else if (driver && x.status !== "Open")
      note(
        "Issues",
        x,
        "Issue " + x.status.toLowerCase(),
        x.type + " · " + x.vehicle,
        x.resolvedDate || x.date,
      );
  }
  const daysLeft = (date) => Math.round((time(date) - time(today(data))) / day);
  if (admin || driver) {
    for (const x of data.Tickets)
      if (x.status === "Unpaid" && daysLeft(x.date) < -s.ticketDays)
        note("Tickets", x, "Unpaid ticket", x.vehicle + " · " + x.type, x.date);
    for (const key of ["Vehicles", "Drivers"])
      for (const x of data[key]) {
        for (const [field, title] of [
          ["insuranceExpiry", "Insurance"],
          ["registrationExpiry", "Registration / tax"],
          ["licenseExpiry", "Driver license"],
        ]) {
          const left = daysLeft(x[field]);
          if (left <= s.warningDays)
            note(
              key,
              x,
              title + (left < 0 ? " expired" : " due soon"),
              x.plate || x.name,
              x[field],
              left < 0 ? 0 : 2,
            );
        }
        if (
          key === "Vehicles" &&
          (daysLeft(x.serviceDate) <= 30 || x.odometer >= x.serviceKm)
        )
          note(
            key,
            x,
            "Service due",
            x.model + " · " + x.plate + " · " + x.serviceKm + " km",
            x.serviceDate,
          );
      }
  }
  for (const x of data.Orders || []) {
    if (x.status === "Ordered" && daysLeft(x.expectedDate) <= 2)
      note(
        "Orders",
        x,
        daysLeft(x.expectedDate) < 0 ? "Delivery overdue" : "Delivery due soon",
        x.item + " · " + x.supplier,
        x.expectedDate,
        1,
      );
    if (x.status === "Delivered")
      note(
        "Orders",
        x,
        "Order delivered",
        x.item + " · " + x.supplier,
        x.actualDate,
      );
  }
  return list.sort(
    (a, b) =>
      a.priority - b.priority || String(b.when).localeCompare(String(a.when)),
  );
}
function view(db, u) {
  const { mailbox, seenNotices, ...data } = fleetView(db, u);
  // Keep saved movement fields compatible and relabel only old demo placeholders.
  if (data.Movements)
    data.Movements = data.Movements.map((m) =>
      /^Pilot escort [0-9]+$/.test(m.escorts)
        ? {
            ...m,
            escorts: m.escorts.replace(
              "Pilot escort ",
              "Pilot security guard ",
            ),
          }
        : m,
    );
  if (u.role === "Admin") {
    const allowedRow = (x) => !u.reviewOnly || x.branch === u.branch;
    data.Audit = historyFor(db).filter(allowedRow);
    data.Budgets = (db.Budgets || []).filter(allowedRow);
  }
  const contacts = contactsFor(db, u);
  const messages = (db.mailbox || []).filter(
    (m) =>
      (m.sender === u.email || m.recipient === u.email) &&
      contacts.some(
        (a) => a.email === (m.sender === u.email ? m.recipient : m.sender),
      ),
  );
  const seen = new Set(db.seenNotices?.[u.email] || []);
  const notices = notificationItems(data, u).map((n) => ({
    ...n,
    read: seen.has(n.id),
  }));
  return { ...data, contacts, messages, notices };
}
function communication(db, u, key, values) {
  if (key === "ReadNotices") {
    const current = notificationItems(fleetView(db, u), u);
    const seen = new Set(db.seenNotices?.[u.email] || []);
    const ids = new Set(values.ids);
    db.seenNotices ??= {};
    db.seenNotices[u.email] = current
      .filter((n) => seen.has(n.id) || ids.has(n.id))
      .map((n) => n.id);
    return;
  }
  const contact = contactsFor(db, u).find((x) => x.email === values.contact);
  if (!contact) throw Error("This contact is unavailable.");
  db.mailbox ??= [];
  if (key === "SendMessage") {
    const body = String(values.body || "").trim();
    if (!body || body.length > 1000)
      throw Error("Enter a message of up to 1,000 characters.");
    db.mailbox.push({
      id: db.mailbox.length + 1,
      body,
      sender: u.email,
      recipient: contact.email,
      sent: now(db),
    });
  }
  for (const m of db.mailbox)
    if (
      m.recipient === u.email &&
      m.sender === contact.email &&
      !m.read &&
      m.id <= values.through
    )
      m.read = now(db);
}

function fleetView(db, u) {
  if (u.reviewOnly) {
    const own = (x) => x.branch === u.branch;
    const scoped = {
      Settings: db.Settings,
      Approvers: db.Approvers.filter((a) => a.email === u.email),
      Drivers: db.Drivers.filter(own),
      Vehicles: db.Vehicles.filter(own),
      Requests: db.Requests.filter(own),
      Orders: db.Orders.filter(own),
      Movements: db.Movements.filter(own),
    };
    const plates = new Set(scoped.Vehicles.map((v) => v.plate));
    const roster = new Set(scoped.Drivers.map((d) => d.name));
    for (const key of [
      "Trips",
      "Issues",
      "Tickets",
      "Maintenance",
      "Fuel",
      "StatusLog",
    ])
      scoped[key] = db[key].filter(
        (x) =>
          plates.has(x.vehicle) &&
          (!x.branch || own(x)) &&
          (!x.driver || roster.has(x.driver)),
      );
    const vendors = new Set(
      [
        ...scoped.Orders,
        ...scoped.Maintenance,
        ...scoped.Fuel,
        ...scoped.Requests,
      ].map((x) => x.supplier || x.preferredSupplier),
    );
    scoped.Suppliers = db.Suppliers.filter(
      (x) => x.location === u.branch || vendors.has(x.name),
    ).map(({ name, type }) => ({ name, type }));
    return scoped;
  }
  if (u.role === "Admin") return db;
  let s = { epoch: db.epoch, Settings: db.Settings };
  if (u.role === "Procurement Officer")
    return {
      ...s,
      Suppliers: db.Suppliers,
      Requests: db.Requests,
      Orders: db.Orders,
      Vehicles: db.Vehicles.map(({ plate }) => ({ plate })),
      Issues: db.Issues.map(({ id, type, vehicle }) => ({ id, type, vehicle })),
    };
  let { d, v } = context(db, u);
  if (!d || !v)
    throw Error("This driver profile is unavailable. Choose another account.");
  s.Requests = db.Requests.filter((x) => x.requestedBy === u.name);
  for (let k of ["Fuel", "Trips", "Tickets", "Issues", "Movements"])
    s[k] = db[k].filter(
      (x) =>
        x.driver === u.name ||
        (k === "Movements" &&
          (x.requestedBy === u.name || available(db, d, x))),
    );
  return {
    ...s,
    Drivers: [d],
    Vehicles: [v],
    Suppliers: db.Suppliers.filter((x) => x.status === "Active").map(
      ({ name, type, status }) => ({ name, type, status }),
    ),
  };
}
const adminEntry = {
  Trips: {
    driver: "Drivers",
    vehicle: "Vehicles",
    start: "datetime-local",
    end: "datetime-local",
    from: "text",
    to: "text",
    purpose: purposes.filter((_, i) => i !== 1 && i !== 2),
    startOdometer: "#",
    endOdometer: "#",
    preTrip: "check",
    photo: "photo",
  },
  Fuel: {
    driver: "Drivers",
    vehicle: "Vehicles",
    date: "datetime-local",
    ...schema.Fuel,
  },
  Issues: {
    driver: "Drivers",
    vehicle: "Vehicles",
    date: "datetime-local",
    ...schema.Problem,
  },
  Tickets: {
    driver: "Drivers",
    vehicle: "Vehicles",
    ...schema.Ticket,
    time: "time",
  },
};
const removable = [
  "Vehicles",
  "Drivers",
  "Suppliers",
  "Requests",
  "Orders",
  "Movements",
  "Maintenance",
  "Tickets",
  "Issues",
  "Fuel",
  "Trips",
  "Approvers",
  "StatusLog",
];
function deleteInfo(db, k, x) {
  const references = [];
  const linked = (key, field, value) => {
    const count = db[key].filter(
      (a) => String(a[field]) === String(value),
    ).length;
    if (count) references.push(count + " " + key.toLowerCase());
  };
  if (k === "Vehicles") {
    if (db.Budgets?.some((b) => b.vehicle === x.plate))
      references.push("monthly budget");
    linked("Drivers", "defaultVehicle", x.plate);
    for (const key of [
      "Trips",
      "Fuel",
      "Maintenance",
      "Issues",
      "Tickets",
      "Requests",
      "Orders",
      "StatusLog",
    ])
      linked(key, "vehicle", x.plate);
  }
  if (k === "Drivers") {
    linked("Vehicles", "assignedDriver", x.name);
    for (const key of [
      "Trips",
      "Fuel",
      "Issues",
      "Tickets",
      "Movements",
      "StatusLog",
    ])
      linked(key, "driver", x.name);
  }
  if (k === "Suppliers") {
    for (const key of ["Orders", "Fuel", "Maintenance"])
      linked(key, "supplier", x.name);
    linked("Requests", "preferredSupplier", x.name);
  }
  if (k === "Requests") linked("Orders", "request", x.id);
  if (k === "Issues")
    for (const key of ["Requests", "Maintenance"]) linked(key, "issue", x.id);
  if (k === "Movements") {
    linked("Trips", "movement", x.reference);
    if (x.actualDeparture && !x.confirmedAt)
      references.push("an unfinished handover");
  }
  if (k === "Trips") {
    if (!x.end) references.push("an active journey");
    linked("Issues", "trip", x.id);
  }
  if (
    k === "Approvers" &&
    x.active === "Yes" &&
    x.role === "Admin" &&
    !db.Approvers.some(
      (a) =>
        a !== x &&
        a.active === "Yes" &&
        a.role === "Admin" &&
        a.email === x.email,
    )
  )
    references.push("the active pilot administrator");
  const logs =
    k === "Trips" ? db.StatusLog.filter((a) => a.trip === x.id).length : 0;
  return {
    blocked: references.length
      ? "This record is linked to " +
        references.join(", ") +
        ". Resolve these links before deleting."
      : "",
    logs,
  };
}
function removeRecord(db, k, id) {
  if (!removable.includes(k)) throw Error("This record cannot be deleted");
  const x = db[k].find((a) => a.id === id);
  if (!x) throw Error("Record no longer exists");
  const { blocked, logs } = deleteInfo(db, k, x);
  if (blocked) throw Error(blocked);
  db.sequences ??= {};
  db.sequences[k] = Math.max(db.sequences[k] || 0, id);
  if (logs) {
    db.sequences.StatusLog = Math.max(
      db.sequences.StatusLog || 0,
      ...db.StatusLog.map((a) => a.id),
    );
    db.StatusLog = db.StatusLog.filter((a) => a.trip !== id);
  }
  db[k] = db[k].filter((a) => a !== x);
  if (k === "Maintenance") {
    const v = db.Vehicles.find((v) => v.plate === x.vehicle);
    const previous = db.Maintenance.filter((a) => a.vehicle === x.vehicle).sort(
      (a, b) => b.date.localeCompare(a.date),
    )[0];
    if (
      v &&
      v.serviceDate === x.nextDate &&
      v.serviceKm === x.nextKm &&
      previous
    )
      Object.assign(v, {
        serviceDate: previous.nextDate,
        serviceKm: previous.nextKm,
      });
  }
}

// Build an initial history only from attributed, dated events in existing records.
function historyFor(db) {
  if (db.Audit) return db.Audit;
  const events = [];
  for (const key of ["Requests", "Movements"])
    for (const r of db[key]) {
      const base = { key, id: r.id, branch: r.branch, imported: true };
      if (r.requestedBy && r.date)
        events.push({
          ...base,
          actor: r.requestedBy,
          at: r.date,
          action: "Created",
        });
      if (
        r.approvedBy &&
        r.approvalDate &&
        ["Approved", "Rejected"].includes(r.approval)
      )
        events.push({
          ...base,
          actor: r.approvedBy,
          at: r.approvalDate,
          action: r.approval,
        });
    }
  return events.sort((a, b) => a.at.localeCompare(b.at));
}
function setBudget(db, u, { values = {}, action }) {
  if (u.role !== "Admin" || u.reviewOnly)
    throw Error("Only the Fleet Manager can set limits");
  const { month, branch, vehicle = "" } = values;
  const limit = Number(values.limit);
  if (
    !/^20\d\d-(0[1-9]|1[012])$/.test(month) ||
    !branches.includes(branch) ||
    typeof vehicle !== "string" ||
    (vehicle &&
      !db.Vehicles.some((v) => v.branch === branch && v.plate === vehicle))
  )
    throw Error("Invalid budget scope");
  const rows = (db.Budgets ??= []);
  const row = rows.find(
    (r) => r.month === month && r.branch === branch && r.vehicle === vehicle,
  );
  if (action === "Delete") {
    if (!row) throw Error("Limit not found");
    rows.splice(rows.indexOf(row), 1);
    return;
  }
  if (!Number.isSafeInteger(limit) || limit <= 0)
    throw Error("Enter a positive whole NPR amount");
  if (row) Object.assign(row, { limit, sample: false });
  else
    rows.push({
      id: (db.nextBudgetId = (db.nextBudgetId || 0) + 1),
      month,
      branch,
      vehicle,
      limit,
    });
}
function save(db, u, q) {
  if (["ReadNotices", "SendMessage", "ReadThread"].includes(q.key))
    return applyChange(db, u, q);
  const history = historyFor(db);
  const keys = [
    "Vehicles",
    "Drivers",
    "Trips",
    "StatusLog",
    "Fuel",
    "Issues",
    "Maintenance",
    "Tickets",
    "Suppliers",
    "Requests",
    "Orders",
    "Movements",
    "Settings",
    "Approvers",
    "Budgets",
  ];
  const before = new Map(
    keys.map((k) => [k, new Map((db[k] || []).map((x) => [x.id, { ...x }]))]),
  );
  const result =
    q.key === "Budgets" ? setBudget(db, u, q) : applyChange(db, u, q);
  db.Audit = history;
  const at = now(db);
  for (const key of keys) {
    const old = before.get(key);
    const current = new Map((db[key] || []).map((x) => [x.id, x]));
    for (const id of new Set([...old.keys(), ...current.keys()])) {
      const a = old.get(id),
        b = current.get(id),
        row = b || a;
      const fields =
        a && b ? Object.keys({ ...a, ...b }).filter((k) => a[k] !== b[k]) : [];
      if (a && b && !fields.length) continue;
      const branch =
        row.branch ||
        db.Vehicles.find((v) => v.plate === row.vehicle)?.branch ||
        "";
      const action = !a
        ? "Created"
        : !b
          ? "Deleted"
          : q.key === "Decision" && q.target === key && q.id === id
            ? q.action
            : "Modified";
      history.push({
        key,
        id,
        branch,
        at,
        actor: u.name,
        role: u.position || u.role,
        action,
        fields,
        ...(key === "Budgets"
          ? {
              month: row.month,
              vehicle: row.vehicle,
              previous: a?.limit,
              limit: b?.limit,
            }
          : {}),
      });
    }
  }
  return result;
}

function applyChange(db, u, { key: k, id, values = {}, action, target }) {
  let { d, v, t, m } = context(db, u),
    admin = u.role === "Admin",
    p = u.role === "Procurement Officer",
    date = now(db),
    day0 = today(db),
    row = db[k]?.find?.((x) => x.id === id),
    limit = db.Settings[0].threshold;
  function check(test, msg = "Access denied") {
    if (!test) throw Error(msg);
  }
  if (["ReadNotices", "SendMessage", "ReadThread"].includes(k))
    return communication(db, u, k, values);
  if (u.reviewOnly) check(k === "Decision" && action !== "Delete");
  if (action === "Delete") {
    check(admin);
    return removeRecord(db, k, id);
  }
  const manual = admin && !id && Object.hasOwn(adminEntry, k);
  check(manual || Object.hasOwn(schema, k));
  check(
    u.role === "Driver"
      ? !!d &&
          [
            "Requests",
            "Movements",
            "Start",
            "End",
            "Fuel",
            "Problem",
            "Ticket",
            "Incident",
            "Confirm",
          ].includes(k)
      : admin ||
          (p && ["Suppliers", "Orders", "Delivery", "Requests"].includes(k)),
  );
  let secure =
      k === "Start" && [purposes[1], purposes[2]].includes(values.purpose),
    fields = { ...(manual ? adminEntry[k] : schema[k]) },
    r = {};
  if (secure) {
    delete fields.to;
    Object.assign(fields, schema.Secure);
  }
  for (let [key, kind] of Object.entries(fields)) {
    let x = String(values[key] ?? "").trim();
    if (typeof kind === "string" && kind.startsWith("?")) {
      kind = kind.slice(1);
      if (!x) {
        r[key] = "";
        continue;
      }
    }
    if (key === "escorts") check(x, "Enter security guard names");
    if (key === "escortPresent")
      check(x === "on", "Confirm the security guard is present");
    check(x, "Complete " + key);
    if (Array.isArray(kind))
      check(
        kind.includes(x) ||
          (key === "status" && row?.status === "Driving" && x === "Driving"),
        "Invalid " + key,
      );
    if (kind === "#" || kind === "+") {
      x = Number(x);
      check(
        Number.isFinite(x) && x >= 0 && (kind !== "+" || x > 0),
        "Check " + key,
      );
    }
    if (kind === "check") {
      check(x === "on", "Complete the checklist");
      x = true;
    }
    if (kind === "photo" || kind === "file")
      check(
        /^data:(image\/(jpeg|png|webp)|application\/pdf);base64,/.test(x),
        "Upload an image or PDF",
      );
    if (kind === "date" || kind === "datetime-local")
      check(Number.isFinite(time(x)), "Check date");
    r[key] = x;
  }
  function add(key, obj) {
    db.sequences ??= {};
    obj.id = db.sequences[key] =
      Math.max(db.sequences[key] || 0, ...db[key].map((a) => a.id)) + 1;
    db[key].push(obj);
    return obj;
  }
  if (manual) {
    const vehicle = db.Vehicles.find((a) => a.plate === r.vehicle);
    const person = db.Drivers.find((a) => a.name === r.driver);
    check(vehicle && person, "Choose a valid driver and vehicle");
    check(
      (r.start || r.date).slice(0, 10) <= day0,
      "Use today or an earlier date",
    );
    if (k === "Trips") {
      check(
        time(r.end) > time(r.start) && time(r.end) <= time(date),
        "Check trip times",
      );
      check(r.endOdometer >= r.startOdometer, "Check the end reading");
      const vehicleTrips = db.Trips.filter((a) => a.vehicle === r.vehicle);
      check(
        !db.Trips.some(
          (a) =>
            (a.driver === r.driver || a.vehicle === r.vehicle) &&
            time(a.start) < time(r.end) &&
            (!a.end || time(a.end) > time(r.start)),
        ),
        "Overlapping vehicle or driver trip",
      );
      check(
        vehicleTrips.every((a) =>
          time(a.start) >= time(r.end)
            ? a.startOdometer >= r.endOdometer
            : a.endOdometer <= r.startOdometer,
        ),
        "Readings conflict with another trip",
      );
      const trip = add(k, {
        ...r,
        branch: vehicle.branch,
        date: r.start.slice(0, 10),
        distance: r.endOdometer - r.startOdometer,
        minutes: Math.round((time(r.end) - time(r.start)) / 60000),
        category: "Regular",
        status: "Closed",
      });
      for (const [timestamp, oldStatus, newStatus] of [
        [r.start, "Idle", "Driving"],
        [r.end, "Driving", "Idle"],
      ])
        add("StatusLog", {
          timestamp,
          oldStatus,
          newStatus,
          trip: trip.id,
          driver: r.driver,
          vehicle: r.vehicle,
        });
      vehicle.odometer = Math.max(vehicle.odometer, r.endOdometer);
      if (vehicle.status === "Idle" && time(vehicle.lastChange) < time(r.end))
        vehicle.lastChange = r.end;
      return;
    }
    if (k === "Issues")
      return add(k, {
        ...r,
        status: "Open",
        urgency: r.safe === "No" ? "Critical" : "Medium",
      });
    if (k === "Tickets") return add(k, { ...r, status: "Unpaid" });
    v = vehicle;
  }
  let base = { date, driver: u.name, vehicle: v?.plate };
  function change(status, trip) {
    add("StatusLog", {
      timestamp: date,
      driver: d.name,
      vehicle: v.plate,
      oldStatus: v.status,
      newStatus: status,
      trip,
    });
    d.status = v.status = status;
    v.lastChange = date;
  }
  if (k === "Start") {
    check(!t && d.status === "Idle", "Finish your open trip first");
    check(!m, "Confirm the previous handover first");
    check(d.employment === "Active", "Driver is not active");
    check(d.licenseExpiry >= day0, "License expired");
    check(v.insuranceExpiry >= day0, "Insurance expired");
    check(v.registrationExpiry >= day0, "Registration expired");
    check(v.status === "Idle", "Vehicle is " + v.status);
    check(
      !db.Issues.some(
        (x) =>
          x.vehicle === v.plate &&
          x.urgency === "Critical" &&
          x.status !== "Resolved",
      ),
      "Vehicle has an unresolved critical issue",
    );
    let from =
      db.Trips.filter((x) => x.vehicle === v.plate).sort(
        (a, b) => time(b.start) - time(a.start),
      )[0]?.to || d.branch;
    if (secure) {
      let a = db.Movements.find((x) => x.reference === r.movement);
      check(
        a && available(db, d, a),
        "An authorized driver and approved movement are required",
      );
      check(
        (a.type === "Cash" && r.purpose === purposes[1]) ||
          (["Gold", "Valuables"].includes(a.type) && r.purpose === purposes[2]),
        "Movement type must match the purpose",
      );
      Object.assign(a, {
        ...r,
        driver: d.name,
        actualDeparture: date,
        status: "In Transit",
      });
      from = a.from;
      r = { purpose: r.purpose, to: a.to, movement: a.reference };
    }
    let trip = add("Trips", {
      ...base,
      ...r,
      date: day0,
      branch: d.branch,
      from,
      category: secure ? "Secure" : "Regular",
      start: date,
      startOdometer: v.odometer,
      status: "Open",
      preTrip: true,
    });
    change("Driving", trip.id);
    return;
  }
  if (k === "End") {
    check(t);
    check(
      r.endOdometer >= t.startOdometer,
      "Reading cannot be lower than the start odometer",
    );
    Object.assign(t, r, {
      status: "Closed",
      end: date,
      distance: r.endOdometer - t.startOdometer,
      minutes: Math.round((time(date) - time(t.start)) / 60000),
    });
    v.odometer = r.endOdometer;
    change("Idle", t.id);
    if (m) m.actualArrival = date;
    return;
  }
  if (k === "Confirm") {
    check(m && !t, "End the trip before handover");
    check(
      r.receivedBy || r.confirmationPhoto,
      "Receiver name or photo required",
    );
    Object.assign(m, r, {
      handedOverBy: u.name,
      status: "Delivered",
      confirmedAt: date,
    });
    return;
  }
  if (k === "Incident") {
    check(m);
    Object.assign(m, r, {
      incident: true,
      incidentAt: date,
      status: "Incident",
    });
    return;
  }
  if (k === "Problem")
    return add("Issues", {
      ...base,
      ...r,
      trip: t?.id,
      status: "Open",
      urgency: r.safe === "No" ? "Critical" : "Medium",
    });
  if (k === "Ticket")
    return add("Tickets", {
      ...base,
      ...r,
      time: date.slice(11, 16),
      status: "Unpaid",
    });
  let money = (n) => Math.round(n * 100) / 100;
  if (k === "Fuel") {
    check(
      db.Suppliers.some(
        (a) =>
          a.type === types[0] && a.name === r.supplier && a.status === "Active",
      ),
    );
    return add(k, {
      ...base,
      ...r,
      total: money(r.liters * r.pricePerLiter),
      fuel: v.fuel,
    });
  }
  if (k === "Decision") {
    check(
      admin &&
        ["Requests", "Movements"].includes(target) &&
        ["Approved", "Rejected"].includes(action),
    );
    let a = db[target].find((x) => x.id === id);
    check(
      a?.approval === "Pending" && allowed(db, u, a, target),
      "No active approval authority for this item",
    );
    Object.assign(a, r, {
      approval: action,
      approvedBy: u.name,
      approverEmail: u.email,
      approvalDate: date,
    });
    return;
  }
  if (k === "Delivery") {
    let a = db.Orders.find((x) => x.id === id);
    check(a?.status === "Ordered");
    Object.assign(a, r, {
      status: "Delivered",
      onTime: r.actualDate <= a.expectedDate,
    });
    return;
  }
  if (["Requests", "Movements"].includes(k)) {
    check(!id);
    if (u.role === "Driver") {
      check(d.employment === "Active", "Driver is not active");
      if (k === "Movements") {
        check(
          d.authorized === "Yes",
          "Secure transport authorization required",
        );
        check(r.from === d.branch, "Select your home branch");
      } else {
        check(
          r.branch === d.branch && (!r.vehicle || r.vehicle === v.plate),
          "Use your own branch and vehicle",
        );
        check(
          !r.issue ||
            db.Issues.some(
              (i) => String(i.id) === r.issue && i.driver === u.name,
            ),
          "Choose your own issue",
        );
      }
    }
    if (k === "Requests")
      check(
        r.estimate > limit,
        "No request needed, record a purchase order directly",
      );
    else {
      check(
        r.from !== r.to && r.plannedArrival > r.plannedDeparture,
        "Check branches and planned times",
      );
      check(
        !db[k].some((x) => x.reference === r.reference),
        "Reference already used",
      );
      Object.assign(r, {
        branch: r.from,
        status: "Scheduled",
        incident: false,
      });
    }
    Object.assign(r, { date, requestedBy: u.name, approval: "Pending" });
  }
  if (k === "Orders") {
    check(!row || row.status === "Ordered", "Order already closed");
    if (action === "Cancel") {
      row.status = "Cancelled";
      return;
    }
    let total = money(r.quantity * r.unitPrice),
      a = db.Requests.find((x) => String(x.id) === r.request);
    check(
      (!r.request && total <= limit) ||
        (a?.approval === "Approved" && a.branch === r.branch),
      "Link an approved request for this branch",
    );
    Object.assign(r, {
      date: row?.date || day0,
      total,
      approvalRequired: total > limit,
      status: "Ordered",
    });
  }
  if (k === "Vehicles" || k === "Drivers") {
    if (k === "Drivers") {
      r.employeeId = r.employeeId.toUpperCase();
      check(
        !db.Drivers.some(
          (x) => x !== row && x.employeeId.toUpperCase() === r.employeeId,
        ),
        "Employee ID already in use",
      );
    }
    let field = k === "Vehicles" ? "plate" : "name";
    check(!row || row[field] === r[field], "Identifier is fixed");
    check(
      !db[k].some((x) => x !== row && x[field] === r[field]),
      "Already exists",
    );
    r.locationType = r.branch === H ? H : "Branch";
    if (k === "Vehicles") {
      check(
        !row ||
          row.branch === r.branch ||
          !(db.Budgets || []).some(
            (b) => b.vehicle === row.plate && b.month >= day0.slice(0, 7),
          ),
        "Remove current and future vehicle limits before changing branch",
      );
      check(!row || r.odometer >= row.odometer, "Odometer cannot decrease");
      check(
        !row || row.status !== "Driving" || r.status === "Driving",
        "End the trip first",
      );
      if (row?.status !== r.status) r.lastChange = date;
    } else if (!row) r.status = "Idle";
  }
  if (k === "Issues") {
    check(row);
    r.resolvedDate = r.status === "Resolved" ? row.resolvedDate || day0 : "";
  }
  if (k === "Tickets") {
    check(row);
    r.paymentDate = r.status === "Paid" ? r.paymentDate || day0 : "";
  }
  if (k === "Maintenance") {
    let a = db.Vehicles.find((x) => x.plate === r.vehicle);
    Object.assign(a, { serviceDate: r.nextDate, serviceKm: r.nextKm });
  }
  if (k === "Settings") check(row);
  if (row) Object.assign(row, r);
  else add(k, r);
}
if (typeof module !== "undefined")
  module.exports = {
    demoPasswordMatches,
    users,
    seed,
    view,
    save,
    expandPilot,
  };
