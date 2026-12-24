const { users, seed, view, save } = require("./public/model"),
  assert = require("node:assert/strict");
const [driver, , , , admin, officer] = users;
const db = seed();
assert.equal(view(db, driver).Drivers.length, 1);
assert(view(db, driver).Trips.every((t) => t.driver === driver.name));
let order = {
  key: "Orders",
  values: {
    supplier: "Peak Tires",
    item: "Tests",
    quantity: 1,
    unitPrice: 2000,
    branch: "Head Office",
    expectedDate: "2026-11-10",
  },
};
save(db, officer, order);
order.values.unitPrice = 2001;
assert.throws(() => save(db, officer, order), /approved/);
assert.throws(
  () =>
    save(db, officer, {
      key: "Requests",
      values: { ...db.Requests[0], estimate: 2000 },
    }),
  /No request/,
);
db.Approvers[0].active = "No";
assert.throws(
  () =>
    save(db, admin, {
      key: "Decision",
      target: "Requests",
      id: 4,
      action: "Approved",
    }),
  /authority/,
);
let start = { key: "Start", values: { purpose: "Site visit", to: "Office" } };
for (let [obj, k, bad] of [
  [db.Drivers[0], "licenseExpiry", "2025-10-01"],
  [db.Vehicles[0], "registrationExpiry", "2025-01-01"],
  [db.Vehicles[0], "insuranceExpiry", "2025-01-01"],
  [db.Vehicles[0], "status", "In Maintenance"],
]) {
  let old = obj[k];
  obj[k] = bad;
  assert.throws(() => save(db, driver, start));
  obj[k] = old;
}
save(db, driver, start);
assert.throws(() => save(db, driver, start));
assert.throws(
  () =>
    save(db, driver, {
      key: "End",
      values: { endOdometer: 2, photo: "data:image/jpeg;base64,a" },
    }),
  /lower/,
);
console.log("Rules passed");

{
  const data = seed();
  const reviewer = users.find(
    (x) => x.reviewOnly && x.branch === "Birgunj Branch",
  );
  const values = {
    month: "2027-04",
    branch: reviewer.branch,
    vehicle: "",
    limit: 36000,
  };
  const command = { key: "Budgets", values };
  for (const user of [driver, officer, reviewer])
    assert.throws(() => save(data, user, command));
  save(data, admin, command);
  assert.equal(data.Audit.at(-1).action, "Created");
  save(data, admin, { ...command, values: { ...values, limit: 49000 } });
  assert.equal(data.Audit.at(-1).previous, 36000);
  assert.equal(data.Audit.at(-1).action, "Modified");
  save(data, admin, { ...command, action: "Delete" });
  assert.equal(data.Audit.at(-1).action, "Deleted");
  for (const [target, action] of [
    ["Requests", "Rejected"],
    ["Movements", "Approved"],
  ]) {
    const pending = data[target].find(
      (x) => x.approval === "Pending" && x.branch === reviewer.branch,
    );
    save(data, reviewer, {
      key: "Decision",
      target,
      action,
      id: pending.id,
      values: { comment: "Pilot" },
    });
    assert.equal(data.Audit.at(-1).actor, reviewer.name);
    assert.equal(data.Audit.at(-1).action, action);
  }
  for (const role of users.filter((x) => x.reviewOnly)) {
    const v = view(data, role);
    assert([...v.Audit, ...v.Budgets].every((x) => x.branch === role.branch));
  }
  for (const user of [driver, officer]) {
    const v = view(data, user);
    assert(!v.Audit && !v.Budgets);
  }
  console.log("Audit and budget rules passed");
}
