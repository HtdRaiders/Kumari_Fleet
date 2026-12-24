const http = require("node:http"),
  fs = require("node:fs"),
  { randomUUID } = require("node:crypto"),
  {
    demoPasswordMatches,
    users,
    seed,
    view,
    save,
    expandPilot,
  } = require("./public/model");
let db = fs.existsSync("pilot.json")
    ? JSON.parse(fs.readFileSync("pilot.json"))
    : seed(),
  sessions = new Map();
expandPilot(db);
const keys = fs.existsSync("private-access.json")
  ? JSON.parse(fs.readFileSync("private-access.json"))
  : null;
const positions = new Map();
const activeTrip = (name) =>
  db.Trips.find(
    (t) =>
      t.driver === name &&
      t.status === "Open" &&
      t.category === "Regular" &&
      !t.movement,
  );
function expire() {
  const clock = Date.now();
  for (const [id, s] of sessions) if (clock >= s.until) sessions.delete(id);
  for (const [name, p] of positions)
    if (
      clock - p.at >= 120000 ||
      !sessions.has(p.owner) ||
      activeTrip(name)?.id !== p.trip
    )
      positions.delete(name);
}
setInterval(expire, 5000).unref();

http
  .createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    try {
      let path = req.url.split("?")[0];
      if (path != "/api") {
        let file = path === "/" ? "index.html" : path.slice(1);
        if (!fs.readdirSync("public").includes(file)) {
          res.writeHead(404);
          return res.end();
        }
        res.setHeader(
          "Content-Type",
          {
            html: "text/html",
            css: "text/css",
            js: "text/javascript",
            svg: "image/svg+xml",
            woff2: "font/woff2",
          }[file.split(".").pop()],
        );
        if (file === "index.html" && keys)
          return res.end(
            fs
              .readFileSync("public/index.html", "utf8")
              .replace(
                "<head>",
                '<head><meta name="private-fleet" content="enabled">',
              ),
          );
        return res.end(fs.readFileSync("public/" + file));
      }
      if (
        req.method !== "POST" ||
        req.headers["content-type"] !== "application/json"
      )
        throw Error("Invalid request");
      let data = "";
      for await (let b of req) {
        data += b;
        if (data.length > 16000000) throw Error("File too large");
      }
      expire();
      let q = JSON.parse(data),
        token = req.headers.authorization,
        u = sessions.get(token)?.user;
      if (q.logout) {
        sessions.delete(token);
        expire();
        return res.end("{}");
      }
      if (Number.isInteger(q.login) && users[q.login]) {
        if (!keys && !(await demoPasswordMatches(q.access)))
          throw Error("Incorrect demo password.");
        token = randomUUID();
        u = users[q.login];
        if (
          keys &&
          (!Object.hasOwn(keys, u.email) ||
            typeof keys[u.email] !== "string" ||
            keys[u.email].length < 16 ||
            keys[u.email] !== q.access)
        )
          throw Error("Invalid access key");
        sessions.set(token, { user: u, until: Date.now() + 8 * 3600000 });
      }
      if (!u) {
        res.statusCode = 401;
        return res.end("{}");
      }
      if (q.location) {
        if (!keys || u.role !== "Driver")
          throw Error("Location sharing unavailable");
        const { lat, lng, accuracy, trip, stop } = q.location;
        if (stop) {
          if (positions.get(u.name)?.owner === token) positions.delete(u.name);
        } else {
          if (
            !trip ||
            activeTrip(u.name)?.id !== trip ||
            ![lat, lng, accuracy].every(Number.isFinite) ||
            Math.abs(lat) > 90 ||
            Math.abs(lng) > 180 ||
            accuracy < 0
          )
            throw Error("A regular trip and valid position are required");
          positions.set(u.name, {
            owner: token,
            lat,
            lng,
            accuracy,
            trip,
            at: Date.now(),
          });
        }
        return res.end("{}");
      }
      if (q.key) {
        let next = structuredClone(db);
        save(next, u, q);
        fs.writeFileSync("pilot.tmp", JSON.stringify(next));
        fs.renameSync("pilot.tmp", "pilot.json");
        db = next;
      }
      expire();
      const snapshot = view(db, u);
      const points =
        keys && u.role === "Admin"
          ? Array.from(positions, ([driver, { owner, ...point }]) => ({
              driver,
              ...point,
              age: Date.now() - point.at,
            }))
          : [];
      const visiblePoints = u.reviewOnly
        ? points.filter((p) =>
            snapshot.Trips.some(
              (t) => t.id === p.trip && t.driver === p.driver,
            ),
          )
        : points;
      res.end(
        JSON.stringify({ token, u, db: snapshot, points: visiblePoints }),
      );
    } catch (e) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: e.message }));
    }
  })
  .listen(process.env.PORT || 3000, "0.0.0.0");
