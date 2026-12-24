const { randomBytes } = require("node:crypto");
const fs = require("node:fs");
const { users } = require("./public/model");
const path = "private-access.json";
const exists = fs.existsSync(path);
const secrets = exists ? JSON.parse(fs.readFileSync(path, "utf8")) : {};
let added = 0;
for (const user of users) {
  if (Object.hasOwn(secrets, user.email)) continue;
  secrets[user.email] = randomBytes(18).toString("base64url");
  added++;
}
if (added) {
  fs.writeFileSync(path + ".new", JSON.stringify(secrets, null, 2), {
    flag: "wx",
    mode: 0o600,
  });
  fs.renameSync(path + ".new", path);
}
console.log(
  "Added " +
    added +
    " private access keys. Existing keys retained. Restart the server and distribute new keys individually.",
);
