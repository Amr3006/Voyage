// Local Playwright and future Maestro fixtures. Generate unique test identities per run.
const { randomUUID } = require("node:crypto");
function demo() {
  const person = (displayName) => ({
    displayName,
    email: randomUUID() + "@example.test",
    password: "Juniper on the coast 27",
    platform: "web",
  });
  return {
    owner: person("Amal"),
    guest: person("Noor"),
    trip: {
      title: "Ligurian coast",
      destinationName: "Cinque Terre",
      startDate: "2090-05-02",
      endDate: "2090-05-09",
      timezone: "Europe/Rome",
      baseCurrency: "EUR",
    },
  };
}
module.exports = demo;
if (require.main === module) console.log(JSON.stringify(demo(), null, 2));
