import { expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const caller = { id: "admin", issuer: "n2", audience: "api", jwksUri: "https://example.org/jwks" };
const backend = {
  framework: "nest", environment: "dev", isActiveEnvironment: true, jwtSecret: "fixture",
  trustedCallers: [caller],
  database: {
    provider: "mongodb", connectionString: "mongodb://localhost/test",
    credentials: { username: "test", password: "test", host: "localhost", databaseName: "test" },
  },
};
const club = {
  id: "club", title: "Club", description: "Club", skeleton: "backoffice", backend: [backend],
  flows: { invitation: { mainUserEmail: "owner@example.org" } },
};

function assemble(project: object, error?: string): void {
  const dir = mkdtempSync(join(tmpdir(), "partner-monetization-"));
  try {
    const input = join(dir, "project.ts");
    const output = join(dir, "project.json");
    writeFileSync(input, `export default ${JSON.stringify(project)};`);
    const result = Bun.spawnSync([process.execPath, join(import.meta.dir, "../../index.ts"), input, output]);
    if (error) {
      expect(result.exitCode).toBe(1);
      expect(result.stderr.toString()).toContain(error);
    } else {
      expect(result.exitCode).toBe(0);
      expect(result.stdout.toString()).toContain("Project JSON is valid");
      expect(JSON.parse(readFileSync(output, "utf8"))).toStrictEqual(project);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("preserva Gustumo com Asaas e administração legada sem monetization", () => {
  const price = { monthly: 10, yearly: 100 };
  assemble({
    ...club, id: "gustumo",
    flows: { workspaceSignup: {
      administration: { callerId: caller.id },
      plan: { base: price, branch: price, extraUser: price },
      billing: { provider: "asaas", methods: ["pix", "creditCard"] },
      storeActivation: { baseDomain: "example.org" },
    } },
  });
});

test("mantém convites sem cadastro aberto e exige N2 confiável em cada ambiente ativo", () => {
  const monetization = {
    models: ["commission"], settlementMethods: ["monthlyInvoice"], administration: { callerId: caller.id },
  };
  assemble({ ...club, monetization });
  assemble({
    ...club, monetization,
    backend: [backend, { ...backend, environment: "demo", trustedCallers: [] }],
  }, "monetization.administration.callerId deve corresponder a um trustedCaller do ambiente demo");
});
