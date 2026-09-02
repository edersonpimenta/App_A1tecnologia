import { describe, expect, it } from "vitest";
import { isConflict } from "./conflictResolution";

describe("isConflict", () => {
  it("não é conflito quando nunca houve sincronização anterior (baseUpdatedAt nulo)", () => {
    expect(isConflict("2025-01-02T00:00:00Z", null)).toBe(false);
  });

  it("não é conflito quando o registro não existe mais no servidor", () => {
    expect(isConflict(null, "2025-01-01T00:00:00Z")).toBe(false);
  });

  it("é conflito quando o servidor mudou depois da base local", () => {
    expect(isConflict("2025-01-02T00:00:00Z", "2025-01-01T00:00:00Z")).toBe(true);
  });

  it("não é conflito quando o servidor está exatamente na mesma base (ninguém mais editou)", () => {
    expect(isConflict("2025-01-01T00:00:00Z", "2025-01-01T00:00:00Z")).toBe(false);
  });

  it("não é conflito quando o servidor está mais antigo que a base (não deveria acontecer, mas não trava)", () => {
    expect(isConflict("2024-12-31T00:00:00Z", "2025-01-01T00:00:00Z")).toBe(false);
  });
});
