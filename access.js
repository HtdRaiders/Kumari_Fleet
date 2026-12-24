// Run once on the private server. No credentials are bundled with the demo.
const { randomBytes } = require("node:crypto");
const { writeFileSync } = require("node:fs");
const { users } = require("./public/model");
const secrets = Object.fromEntries(
  users.map((u) => [u.email, randomBytes(18).toString("base64url")]),
);
writeFileSync("private-access.json", JSON.stringify(secrets, null, 2), {
  flag: "wx",
  mode: 0o600,
});
console.log(
  "Created private-access.json. Distribute each access key individually.",
);
