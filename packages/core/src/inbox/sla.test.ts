import { describe, expect, it } from "vitest";
import { calculateSlaStatus } from "./sla";

const NOW = new Date("2026-09-02T12:00:00.000Z");

describe("calculateSlaStatus", () => {
  it("retorna sem_pendencia quando a conversa não está aberta (novo)", () => {
    expect(
      calculateSlaStatus(
        { status: "respondido", last_message_at: "2026-09-02T06:00:00.000Z" },
        NOW,
      ),
    ).toBe("sem_pendencia");
  });

  it("retorna sem_pendencia quando não há last_message_at", () => {
    expect(calculateSlaStatus({ status: "novo", last_message_at: null }, NOW)).toBe(
      "sem_pendencia",
    );
  });

  it("retorna sem_pendencia dentro do limiar de atenção", () => {
    const lastMessageAt = new Date(NOW.getTime() - 60 * 60 * 1000).toISOString(); // 1h atrás
    expect(calculateSlaStatus({ status: "novo", last_message_at: lastMessageAt }, NOW)).toBe(
      "sem_pendencia",
    );
  });

  it("retorna atencao entre 2h e 4h sem resposta", () => {
    const lastMessageAt = new Date(NOW.getTime() - 3 * 60 * 60 * 1000).toISOString();
    expect(calculateSlaStatus({ status: "novo", last_message_at: lastMessageAt }, NOW)).toBe(
      "atencao",
    );
  });

  it("retorna estourado a partir de 4h sem resposta", () => {
    const lastMessageAt = new Date(NOW.getTime() - 5 * 60 * 60 * 1000).toISOString();
    expect(calculateSlaStatus({ status: "novo", last_message_at: lastMessageAt }, NOW)).toBe(
      "estourado",
    );
  });
});
