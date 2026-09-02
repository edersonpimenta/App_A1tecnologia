import type { LeadClassification } from "../types/entities";

/**
 * Migração da lógica da planilha/ferramenta de scoring SDR existente para
 * regras nativas e configuráveis (lead_scoring_rules no banco). Os pesos
 * abaixo são o default inicial; a Fase 7 lê os pesos de lead_scoring_rules
 * em vez desta constante.
 */
export interface LeadScoringInput {
  /** Número de unidades habitacionais (hotel) ou lojas (varejo). */
  unitsCount: number;
  /** Já tem orçamento definido para o projeto. */
  hasBudget: boolean;
  /** Existe decisor identificado e engajado na conversa. */
  hasIdentifiedDecisionMaker: boolean;
  /** Prazo para decisão/obra, em dias. */
  timelineDays: number | null;
  /** Infraestrutura atual é claramente insuficiente (ex.: sem GPON, Wi-Fi fraco). */
  currentInfraInsufficient: boolean;
  /** Veio de indicação ou já é cliente de outro produto Antena1. */
  isReferralOrExistingClient: boolean;
}

export interface LeadScoringResult {
  score: number; // 0-100
  classification: LeadClassification;
}

const WEIGHTS = {
  unitsCount: 25,
  hasBudget: 20,
  hasIdentifiedDecisionMaker: 20,
  timelineUrgent: 15,
  currentInfraInsufficient: 10,
  isReferralOrExistingClient: 10,
} as const;

function scoreUnitsCount(unitsCount: number): number {
  if (unitsCount >= 150) return WEIGHTS.unitsCount;
  if (unitsCount >= 80) return WEIGHTS.unitsCount * 0.7;
  if (unitsCount >= 30) return WEIGHTS.unitsCount * 0.4;
  return WEIGHTS.unitsCount * 0.15;
}

function scoreTimeline(timelineDays: number | null): number {
  if (timelineDays === null) return 0;
  if (timelineDays <= 30) return WEIGHTS.timelineUrgent;
  if (timelineDays <= 90) return WEIGHTS.timelineUrgent * 0.6;
  if (timelineDays <= 180) return WEIGHTS.timelineUrgent * 0.3;
  return 0;
}

export function classify(score: number): LeadClassification {
  if (score >= 70) return "quente";
  if (score >= 40) return "morno";
  return "frio";
}

export function calculateLeadScore(input: LeadScoringInput): LeadScoringResult {
  let score = 0;
  score += scoreUnitsCount(input.unitsCount);
  score += input.hasBudget ? WEIGHTS.hasBudget : 0;
  score += input.hasIdentifiedDecisionMaker ? WEIGHTS.hasIdentifiedDecisionMaker : 0;
  score += scoreTimeline(input.timelineDays);
  score += input.currentInfraInsufficient ? WEIGHTS.currentInfraInsufficient : 0;
  score += input.isReferralOrExistingClient ? WEIGHTS.isReferralOrExistingClient : 0;

  const rounded = Math.round(Math.min(100, Math.max(0, score)));
  return { score: rounded, classification: classify(rounded) };
}
