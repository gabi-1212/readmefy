import { describe, expect, it } from "vitest";
import { check } from "../helpers.js";

const compose = "services:\n  db:\n    image: postgres:16\n  web:\n    build: .\n";

describe("compose", () => {
  it("reports a service that was renamed in the Compose file", async () => {
    expect(
      await check({
        "compose.yaml": compose,
        "README.md": "```bash\ndocker compose up database\n```\n"
      })
    ).toEqual([
      {
        rule: "compose",
        file: "README.md",
        line: 2,
        message: 'There is no "database" service in compose.yaml.'
      }
    ]);
  });

  it("suggests a similar service name", async () => {
    const findings = await check({
      "docker-compose.yml": compose,
      "README.md": "Restart it with `docker compose restart wev`.\n"
    });

    expect(findings[0]?.message).toBe(
      'There is no "wev" service in docker-compose.yml.'
    );
    expect(findings[0]?.hint).toBe('Did you mean "web"?');
  });

  it("accepts a correct README that looks suspicious", async () => {
    expect(
      await check({
        "compose.yaml": compose,
        "README.md": [
          "```bash",
          "docker compose up -d --build db web",
          "docker compose exec db psql -U postgres -d app",
          "docker compose run --rm web npm test",
          "docker compose logs -f --tail 100 db",
          "docker compose -f compose.prod.yaml up database",
          "docker compose up <service>",
          "```",
          "",
          "Then run docker compose up database in your own project.",
          ""
        ].join("\n")
      })
    ).toEqual([]);
  });

  it("stays silent without a readable Compose file", async () => {
    expect(
      await check({ "README.md": "`docker compose up database`\n" })
    ).toEqual([]);
    expect(
      await check({
        "compose.yaml": "not: [valid",
        "README.md": "`docker compose up database`\n"
      })
    ).toEqual([]);
  });
});
