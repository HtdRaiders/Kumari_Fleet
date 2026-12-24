const management = (() => {
  let month, office, eventType, step, scenario;
  function reset() {
    month = "";
    office = "";
    eventType = "";
    step = -1;
    scenario = 5;
  }
  reset();
  const sum = (a, k) => a.reduce((t, x) => t + (Number(x[k]) || 0), 0);
  const pct = (x) => (x == null ? "—" : fmt(x * 100) + "%");
  function report() {
    const start = time(month + "-01"),
      end = new Date(start);
    end.setUTCMonth(end.getUTCMonth() + 1);
    const until = Math.min(+end, time(now(db))),
      hours = Math.max(0, until - start) / 3600000;
    const offices = u.reviewOnly ? [u.branch] : office ? [office] : branches;
    const limits = db.Budgets.filter(
      (b) => b.month === month && offices.includes(b.branch),
    );
    function totals(name, branch, plate, rows) {
      const [fuel, maintenance, fines, km, driving] = [
        "fuel",
        "maintenance",
        "fines",
        "km",
        "driving",
      ].map((k) => sum(rows, k));
      const total = fuel + maintenance + fines,
        budget = limits.find((b) => b.branch === branch && b.vehicle === plate),
        limit = budget?.limit;
      return {
        name,
        branch,
        plate,
        fuel,
        maintenance,
        fines,
        total,
        km,
        driving,
        rate: km ? total / km : null,
        use: hours * rows.length ? driving / (hours * rows.length) : null,
        limit,
        sample: budget?.sample,
        over: limit != null && total > limit,
      };
    }
    const vehicles = db.Vehicles.filter((v) => offices.includes(v.branch))
      .map((v) => {
        const rows = (k) =>
          db[k].filter(
            (x) =>
              x.vehicle === v.plate &&
              String(x.date || x.start).startsWith(month),
          );
        const driving =
          db.Trips.filter((x) => x.vehicle === v.plate).reduce(
            (n, t) =>
              n +
              (Math.max(
                0,
                Math.min(until, time(t.end || now(db))) -
                  Math.max(start, time(t.start)),
              ) || 0),
            0,
          ) / 3600000;
        return totals(v.model, v.branch, v.plate, [
          {
            fuel: sum(rows("Fuel"), "total"),
            maintenance: sum(rows("Maintenance"), "cost"),
            fines: sum(rows("Tickets"), "fine"),
            km: sum(
              rows("Trips").filter((t) => t.end),
              "distance",
            ),
            driving,
          },
        ]);
      })
      .sort((a, b) => b.total - a.total);
    const groups = offices
      .map((b) =>
        totals(
          b,
          b,
          "",
          vehicles.filter((v) => v.branch === b),
        ),
      )
      .sort((a, b) => b.total - a.total);
    const all = totals("Fleet", "", "", vehicles);
    return {
      vehicles,
      groups,
      all,
      scope: offices.length === 1 ? offices[0] : "All branches",
      month,
    };
  }
  function change(key, v) {
    if (key === "month") {
      if (!/^20[0-9]{2}-(0[1-9]|1[012])$/.test(v)) return refreshContent();
      month = v;
    }
    if (key === "office") office = v;
    if (key === "event") eventType = v;
    if (key === "scenario") scenario = +v;
    refreshContent();
  }
  function pageView(k) {
    month ||= today(db).slice(0, 7);
    if (u.reviewOnly) office = u.branch;
    const controls = `<div class="mg-controls"><label>Month<input type="month" min="2000-01" max="2099-12" value="${month}" onchange="management.change('month',this.value)"></label>${u.reviewOnly ? "" : `<label>Branch<select onchange="management.change('office',this.value)"><option value="">All branches</option>${choose(branches, office)}</select></label>`}
 ${k === "Audit" ? `<label>Action<select onchange="management.change('event',this.value)"><option value="">All</option>${choose(["Created", "Modified", "Deleted", "Approved", "Rejected"], eventType)}</select></label>` : ""}
 ${k === "Executive" ? ["PDF", "Excel"].map((f) => button(f, "management.download('" + f + "',this)", "download", f === "PDF" ? "soft" : "primary")).join("") : ""}</div>`;
    if (k === "Audit") return controls + audit();
    const r = report();
    return controls + (k === "Executive" ? executive(r) : budgets(r));
  }
  function executive({ all: a, groups, vehicles }) {
    const high = Math.max(1, ...groups.map((x) => x.total));
    const exceeded = [...groups, ...vehicles].filter((x) => x.over).length;
    const top = vehicles.find((x) => x.fuel > 0);
    return `<div class="mg-summary">${[
      ["Operating expenses", cash(a.total), "wallet"],
      ["Utilization", pct(a.use), "gauge"],
      ["Cost per km", a.km ? cash(a.rate) : "—", "route"],
      ["Distance", fmt(a.km) + " km", "milestone"],
    ]
      .map(
        ([label, value, symbol]) =>
          `<div class="card"><small>${icon(symbol)}${label}</small><strong>${value}</strong></div>`,
      )
      .join("")}</div>
 ${exceeded ? button(exceeded + " over budget · View limits", "go('Budgets')", "triangle-alert", "danger wide") : ""}
 <section class="card mg-chart"><div class="bar"><h3>Branch performance</h3>${button("View budgets", "go('Budgets')", "wallet", "soft")}</div>
 <div class="mg-legend">${expenseKeys.map((k, i) => `<span><i class="mg-${i}"></i>${k} <b>${cash(a[["fuel", "maintenance", "fines"][i]])}</b></span>`).join("")}</div>
 ${groups.map((g) => `<button class="mg-bar" onclick="management.drill(${branches.indexOf(g.name)})"><b>${esc(g.name)}</b><span class="mg-track">${[g.fuel, g.maintenance, g.fines].map((n, i) => `<i class="mg-${i}" style="width:${(100 * n) / high}%"></i>`).join("")}</span><span>${cash(g.total)}<small>${g.rate == null ? "—" : cash(g.rate) + " / km"} · ${pct(g.use)} utilization</small></span>${icon("chevron-right")}</button>`).join("")}
 <p>Select a branch for its vehicle breakdown. Utilization is driving time divided by elapsed calendar hours across assigned vehicles.</p></section>
 <section class="card mg-opportunity"><div><h3>Potential savings</h3><p>What if fuel spending fell by <select aria-label="Fuel reduction" onchange="management.change('scenario',this.value)">${[3, 5, 10, 15].map((n) => `<option value="${n}" ${n === scenario ? "selected" : ""}>${n}%</option>`).join("")}</select> at the same mileage?</p><strong>${cash((a.fuel * scenario) / 100)}</strong><p>Illustrative monthly scenario. No savings are assumed in reported costs.</p></div>
 <div><h3>Where to start</h3><p>${top ? `Review fuel receipts for <b>${esc(top.name)} · ${esc(top.plate)}</b> first. This vehicle accounts for ${pct(top.fuel / a.fuel)} of recorded fuel spend. Check mileage and assignments before drawing conclusions.` : "No fuel purchases recorded for this period."}</p>${a.fines ? `<p>Review ${cash(a.fines)} in fines for preventable violations.</p>` : ""}</div></section>
 <p>Costs include fuel, maintenance and fines by record date. Purchase orders are excluded to avoid double counting. Distance uses closed trips by start month. Reports use the current vehicle roster and branch assignments.</p>`;
  }
  function drill(i) {
    const rows = report().vehicles.filter((v) => v.branch === branches[i]);
    popup(
      `<h3>${esc(branches[i])}</h3><p>${month}</p>${rows.map((v) => `<div class="mg-line"><b>${esc(v.name)} · ${esc(v.plate)}</b><p>Fuel ${cash(v.fuel)} · Maintenance ${cash(v.maintenance)} · Fines ${cash(v.fines)}</p><strong>${cash(v.total)}</strong><small>${fmt(v.km)} km · ${pct(v.use)} utilization</small></div>`).join("") || empty}`,
    );
  }
  function budgets(r) {
    const rows = [...r.groups, ...r.vehicles];
    return `<p>Branch and vehicle limits are independent. A warning appears at 90%. Logging remains available above the limit.</p>${[
      r.groups,
      r.vehicles,
    ]
      .map(
        (list, i) =>
          `<section class="card"><h3>${i ? "Vehicle limits" : "Branch limits"}</h3>${list
            .map((x) => {
              const ratio = x.limit ? x.total / x.limit : 0;
              return `<div class="mg-limit"><div><b>${esc(x.name)}</b><small>${x.plate ? esc(x.plate + " · " + x.branch) : "Branch total"}${x.sample ? " · Sample limit" : ""}</small></div><div><b>${cash(x.total)}</b> / ${x.limit ? cash(x.limit) : "No limit"}<div class="mg-track"><i class="mg-1" style="width:${Math.min(100, 100 * ratio)}%"></i></div><small>${x.limit ? cash(Math.abs(x.limit - x.total)) + (x.over ? " over budget" : " remaining") : ""}</small></div><span class="pill ${x.over ? "red" : ratio >= 0.9 ? "amber" : x.limit ? "green" : "blue"}">${x.limit ? pct(ratio) : "Unset"}</span>${u.reviewOnly ? "" : button(x.limit ? "Edit" : "Set limit", "management.edit(" + rows.indexOf(x) + ")", "pencil", "soft")}</div>`;
            })
            .join("")}</section>`,
      )
      .join("")}`;
  }
  function edit(i) {
    if (u.reviewOnly || !admin()) return;
    const r = report(),
      x = [...r.groups, ...r.vehicles][i];
    popup(
      `<h3>Monthly limit</h3><p>${esc(x.branch)} · ${month}</p><b>${esc(x.plate || "Branch total")}</b><p>Operating expenses · ${cash(x.total)}</p><form id="limit-form"><label>Limit (NPR)<input name="amount" type="number" min="1" step="1" required value="${x.limit || ""}"></label><button class="primary wide">Save</button></form>${x.limit ? '<button class="danger wide" id="remove-limit">Remove limit</button>' : ""}<strong class="error"></strong>`,
    );
    const values = { month, branch: x.branch, vehicle: x.plate };
    $("#limit-form").onsubmit = (e) => {
      e.preventDefault();
      submitData({
        key: "Budgets",
        values: { ...values, limit: e.target.elements.amount.value },
      });
    };
    if (x.limit)
      $("#remove-limit").onclick = () => {
        if (confirm("Remove this monthly limit?"))
          submitData({ key: "Budgets", action: "Delete", values });
      };
  }
  function audit() {
    const rows = db.Audit.filter(
      (e) =>
        e.at.startsWith(month) &&
        (!office || e.branch === office) &&
        (!eventType || e.action === eventType),
    ).reverse();
    return `<p>Earlier entries are reconstructed from recorded requests and decisions. New activity includes changed field names.</p><section class="card">${rows.map((e) => `<div class="mg-audit"><div><b>${esc(e.actor)}</b><small>${esc(e.role || "Earlier record")}</small></div>${pill(e.action)}<div><b>${esc(heading(e.key))} #${e.id}</b><small>${esc(e.branch || "Fleet-wide")}</small>${e.month ? `<small>${esc(e.month + " " + e.vehicle)} · ${e.previous ? cash(e.previous) : "—"} → ${e.limit ? cash(e.limit) : "—"}</small>` : e.fields?.length ? `<small>${esc(e.fields.map(title).join(", "))}</small>` : ""}</div><small>${esc(e.at.replace("T", " "))} NPT</small></div>`).join("") || empty}</section>`;
  }
  function steps() {
    return admin()
      ? [
          [
            "Approvals",
            "Start with pending decisions. Open Details to inspect a request before approving or rejecting it.",
          ],
          [
            "Executive",
            "Pick a month, select a branch bar for vehicle costs, or download the PDF and Excel reports.",
          ],
          [
            "Budgets",
            u.reviewOnly
              ? "Check your branch and vehicle limits."
              : "Set a monthly limit beside any branch or vehicle. Amber means 90% or more has been spent.",
          ],
          [
            "Audit",
            "Filter by action to check who created, changed or approved a record.",
          ],
          [
            "Movements",
            "Check incidents and overdue transfers first. Open a movement to review the handover.",
          ],
          [
            "Dashboard",
            "Compare cost per kilometre and vehicle downtime using the date filters.",
          ],
        ]
      : driver()
        ? [
            [
              "Home",
              "Check your vehicle and choose Start trip. Use the four shortcuts for daily logging.",
            ],
            [
              "Movements",
              "Request approval before secure transport. Only use sample references.",
            ],
            [
              "Requests",
              "Request approval for purchases above the configured limit.",
            ],
            [
              "Notifications",
              "Check decisions here before starting a secure trip.",
            ],
          ]
        : [
            [
              "Orders",
              "Review delivery deadlines and open an order to record its invoice.",
            ],
            [
              "Requests",
              "Use an approved request for orders above the threshold.",
            ],
            [
              "Suppliers",
              "Keep contact details and supplier approvals current.",
            ],
            ["Messages", "Contact your fleet team about a delivery."],
          ];
  }
  function stop() {
    step = -1;
  }
  function tour(i) {
    if (i < 0 || i >= steps().length) {
      stop();
      refreshContent();
      return;
    }
    go(steps()[i][0]);
    step = i;
    refreshContent();
  }
  function guide() {
    const el = $("#body");
    if (step < 0) {
      if (page === (admin() ? "Approvals" : driver() ? "Home" : "Orders")) {
        try {
          if (localStorage.getItem("tour." + u.role)) return;
        } catch {}
        el.insertAdjacentHTML(
          "afterbegin",
          `<div class="mg-welcome"><b>New to Kumari Fleet?</b>${button("Start demo tour", "management.tour(0)", "compass", "soft")}${button("Dismiss", "management.dismiss()", "", "soft")}</div>`,
        );
      }
      return;
    }
    const items = steps(),
      [k, desc] = items[step];
    el.insertAdjacentHTML(
      "afterbegin",
      `<section class="mg-tour"><small>DEMO TOUR · ${step + 1} / ${items.length}</small><h3>${heading(k)}</h3><p>${desc}</p><div class="mg-controls">${step ? button("Back", "management.tour(" + (step - 1) + ")", "", "soft") : ""}${step + 1 === items.length ? button("Finish tour", "management.dismiss()") : button("Next", "management.tour(" + (step + 1) + ")", "arrow-right")}${button("Exit tour", "management.dismiss()", "", "soft")}</div></section>`,
    );
  }
  function dismiss() {
    try {
      localStorage.setItem("tour." + u.role, "done");
    } catch {}
    stop();
    refreshContent();
  }
  const columns = [
    "Branch / vehicle",
    "Fuel",
    "Maintenance",
    "Fines",
    "Total",
    "Km",
    "NPR/km",
    "Use",
    "Limit",
    "Balance",
  ];
  const line = (x) => [
    x.plate || x.name,
    x.fuel,
    x.maintenance,
    x.fines,
    x.total,
    x.km,
    x.rate,
    x.use,
    x.limit ?? null,
    x.limit ? x.limit - x.total : null,
  ];
  async function workbook(r) {
    const book = new ExcelJS.Workbook();
    for (const [name, rows] of [
      ["Branches", r.groups],
      ["Vehicles", r.vehicles],
    ]) {
      const sh = book.addWorksheet(name, {
        views: [{ state: "frozen", ySplit: 4, xSplit: 1 }],
      });
      const headers = [
        ...columns,
        "Driving hours",
        ...(name === "Vehicles" ? ["Model", "Branch"] : []),
      ];
      function banner(n, text, bg, fg, size) {
        sh.mergeCells(n, 1, n, headers.length);
        const c = sh.getCell(n, 1);
        c.value = text;
        c.font = { bold: true, color: { argb: fg }, size };
        c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
        sh.getRow(n).height = size + 13;
      }
      banner(
        1,
        "Kumari Fleet   /   Monthly management report   •   " + r.month,
        "FF002561",
        "FFFFFFFF",
        16,
      );
      banner(
        2,
        r.scope +
          "   /   NPR   /   Simulated data   /   " +
          now(db).replace("T", " ") +
          " NPT",
        "FF4DBCD8",
        "FF002561",
        11,
      );
      sh.addRow([]);
      const head = sh.addRow(headers);
      headers.forEach((v, i) => {
        sh.getColumn(i + 1).width = i === 0 || i >= 11 ? 27 : 17;
      });
      function style(row, bg, fg, bold) {
        row.height = 21;
        row.eachCell({ includeEmpty: true }, (c, i) => {
          c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
          c.font = { color: { argb: fg }, bold };
          if (i > 1 && i < 12)
            c.numFmt = i === 8 ? "0.00%" : "#,##0.00;[Red](#,##0.00);0.00";
        });
      }
      style(head, "FF003893", "FFFFFFFF", true);
      [...rows, r.all].forEach((x, i) => {
        const total = i === rows.length;
        const row = sh.addRow([
          ...line(x),
          x.driving,
          ...(!total && name === "Vehicles" ? [x.name, x.branch] : []),
        ]);
        const n = row.number;
        if (total && i)
          for (const col of ["B", "C", "D", "F", "K"])
            row.getCell(col).value = {
              formula: "SUM(" + col + "5:" + col + (n - 1) + ")",
              result: row.getCell(col).value,
            };
        row.getCell("E").value = {
          formula: "SUM(B" + n + ":D" + n + ")",
          result: x.total,
        };
        if (x.km)
          row.getCell("G").value = {
            formula: "E" + n + "/F" + n,
            result: x.rate,
          };
        if (x.limit)
          row.getCell("J").value = {
            formula: "I" + n + "-E" + n,
            result: x.limit - x.total,
          };
        style(
          row,
          total ? "FFC7EFF7" : i % 2 ? "FFF0F6FB" : "FFFFFFFF",
          "FF002561",
          total,
        );
      });
      sh.autoFilter = "A4:K" + (4 + rows.length);
      banner(
        7 + rows.length,
        "Use = driving hours / elapsed vehicle hours. Blank limits are unset. Negative balance means overspend.",
        "FFF4F6F9",
        "FF334155",
        10,
      );
      banner(
        8 + rows.length,
        "Costs use current vehicle assignments. Distance uses closed trips by start month. Purchase orders are excluded.",
        "FFF4F6F9",
        "FF334155",
        10,
      );
    }
    return book.xlsx.writeBuffer();
  }
  async function pdf(r) {
    const { PDFDocument, StandardFonts, rgb } = PDFLib;
    const doc = await PDFDocument.create(),
      regular = await doc.embedFont(StandardFonts.Helvetica),
      bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const navy = rgb(0, 0.145, 0.38),
      cyan = rgb(0.3, 0.74, 0.85),
      white = rgb(1, 1, 1),
      pale = rgb(0.94, 0.97, 0.99);
    const widths = [156, 70, 86, 56, 76, 56, 67, 58, 73, 76];
    const stamp = now(db).replace("T", " ");
    for (const [name, items] of [
      ["Branch comparison", r.groups],
      ["Vehicle breakdown", r.vehicles],
    ]) {
      const rows = [...items, r.all];
      for (let offset = 0; offset < rows.length; offset += 16) {
        const p = doc.addPage([842, 595]);
        const rect = (x, y, width, height, color) =>
          p.drawRectangle({ x, y, width, height, color });
        function text(
          t,
          x,
          y,
          size = 10,
          font = regular,
          color = navy,
          width = 0,
          right = false,
        ) {
          let str = String(t).replace(/[^ -~]/g, "?");
          if (width)
            size = Math.min(
              size,
              width / Math.max(0.1, font.widthOfTextAtSize(str, 1)),
            );
          p.drawText(str, {
            x: right ? x + width - font.widthOfTextAtSize(str, size) : x,
            y,
            size,
            font,
            color,
          });
        }
        rect(0, 505, 842, 90, navy);
        rect(0, 501, 842, 4, cyan);
        text(
          "KUMARI FLEET     /     MONTHLY MANAGEMENT REPORT",
          32,
          565,
          10,
          bold,
          cyan,
        );
        text(name, 32, 526, 23, bold, white);
        text(
          r.month + "   /   " + r.scope,
          500,
          545,
          13,
          bold,
          white,
          306,
          true,
        );
        text(
          "NPR    |    Simulated data",
          500,
          524,
          10,
          regular,
          white,
          306,
          true,
        );
        text(
          "Expenses   " +
            cash(r.all.total) +
            "       /       Distance   " +
            fmt(r.all.km) +
            " km       /       Utilization   " +
            pct(r.all.use),
          32,
          472,
          12,
          bold,
        );
        function drawRow(cells, y, bg, font, color) {
          rect(32, y - 7, 774, 21, bg);
          let x = 32;
          cells.forEach((v, j) => {
            text(v, x + 5, y, 9, font, color, widths[j] - 10, j > 0);
            x += widths[j];
          });
        }
        drawRow(columns, 442, navy, bold, white);
        rows.slice(offset, offset + 16).forEach((x, i) => {
          const values = line(x).map((v, j) =>
            v == null ? "-" : j === 7 ? pct(v) : j === 0 ? v : fmt(v),
          );
          if (x.plate)
            values[0] = x.plate + " / " + x.branch.replace(" Branch", "");
          drawRow(
            values,
            420 - i * 21,
            x === r.all ? cyan : i % 2 ? pale : white,
            x === r.all ? bold : regular,
            navy,
          );
        });
        text(
          "Use = driving hours / elapsed vehicle hours. A dash indicates no data or no limit. Negative balance means overspend.",
          32,
          67,
          9,
        );
        text(
          "Current vehicle assignments. Closed trips by start month. Purchase orders excluded to avoid double counting.",
          32,
          53,
          9,
        );
        text("Generated " + stamp + " NPT", 32, 24, 9, bold);
        text(
          "Kumari Fleet    /    " + doc.getPageCount(),
          600,
          24,
          9,
          bold,
          navy,
          206,
          true,
        );
      }
    }
    return doc.save();
  }
  async function download(type, btn) {
    if (!admin()) return;
    btn.disabled = true;
    try {
      const r = report(),
        isPdf = type === "PDF",
        bytes = await (isPdf ? pdf(r) : workbook(r));
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([bytes], {
          type: isPdf
            ? "application/pdf"
            : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }),
      );
      a.download =
        "Kumari-Fleet-" +
        r.month +
        "-" +
        r.scope.replaceAll(" ", "-") +
        (isPdf ? ".pdf" : ".xlsx");
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    } catch (e) {
      console.error(e);
      toast("Report could not be generated. Please retry.");
    } finally {
      btn.disabled = false;
    }
  }
  return {
    page: pageView,
    reset,
    change,
    drill,
    edit,
    guide,
    tour,
    stop,
    dismiss,
    download,
  };
})();
