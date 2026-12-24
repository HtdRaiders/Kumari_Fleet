const http = require("node:http"),
  fs = require("node:fs"),
  { randomUUID } = require("node:crypto"),
  { users, seed, view, save, expandPilot } = require("./public/model");
let db = fs.existsSync("pilot.json")
    ? JSON.parse(fs.readFileSync("pilot.json"))
    : seed(),
  sessions = new Map();
expandPilot(db);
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
      let q = JSON.parse(data),
        token = req.headers.authorization,
        u = sessions.get(token);
      if (q.logout) {
        sessions.delete(token);
        return res.end("{}");
      }
      if (Number.isInteger(q.login) && users[q.login]) {
        token = randomUUID();
        u = users[q.login];
        sessions.set(token, u);
      }
      if (!u) {
        res.statusCode = 401;
        return res.end("{}");
      }
      if (q.key) {
        let next = structuredClone(db);
        save(next, u, q);
        fs.writeFileSync("pilot.tmp", JSON.stringify(next));
        fs.renameSync("pilot.tmp", "pilot.json");
        db = next;
      }
      res.end(JSON.stringify({ token, u, db: view(db, u) }));
    } catch (e) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: e.message }));
    }
  })
  .listen(process.env.PORT || 3000, "0.0.0.0");
