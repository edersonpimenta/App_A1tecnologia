import type { ChannelConversation, ChannelMessage } from "./ChannelProvider";
import type {
  SendMessageInput,
  SendMessageResult,
  WhatsAppProvider,
  WhatsAppTemplate,
} from "./WhatsAppProvider";

function onlyDigits(value: string): string {
  return value.replace(/\D/g, "");
}

function fillTemplate(body: string, variables: Record<string, string> = {}): string {
  return body.replace(/{{\s*(\w+)\s*}}/g, (_match, key: string) => variables[key] ?? `{{${key}}}`);
}

/**
 * Fase A (v1): abre wa.me com a mensagem pré-preenchida. Não há API de
 * entrega/leitura — o registro da atividade "WhatsApp enviado" e a resposta
 * do cliente são feitos manualmente pelo vendedor no CRM (registro assistido).
 */
export class ClickToChatProvider implements WhatsAppProvider {
  readonly providerName = "click-to-chat" as const;

  constructor(private readonly templates: WhatsAppTemplate[] = DEFAULT_TEMPLATES) {}

  async sendMessage(input: SendMessageInput): Promise<SendMessageResult> {
    const phone = onlyDigits(input.to);
    const template = input.templateId
      ? this.templates.find((t) => t.id === input.templateId)
      : undefined;
    const text = template
      ? fillTemplate(template.body, input.variables)
      : input.freeText ?? "";

    const openUrl = `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
    return { success: true, openUrl, body: text };
  }

  async getConversation(): Promise<ChannelConversation | null> {
    // Fase A não sincroniza conversas automaticamente — apenas atividades manuais.
    return null;
  }

  async getTemplates(): Promise<WhatsAppTemplate[]> {
    return this.templates;
  }

  async listMessages(): Promise<ChannelMessage[]> {
    return [];
  }
}

export const DEFAULT_TEMPLATES: WhatsAppTemplate[] = [
  {
    id: "primeiro-contato",
    name: "Primeiro contato",
    body: "Olá {{nome}}! Aqui é da Antena1 Tecnologia. Vi seu interesse em infraestrutura para o {{hotel}}, podemos conversar?",
    variables: ["nome", "hotel"],
  },
  {
    id: "proposta-enviada",
    name: "Proposta enviada",
    body: "Olá {{nome}}, sua proposta para o {{hotel}} no valor de {{valor_proposta}} está pronta: {{link_proposta}}",
    variables: ["nome", "hotel", "valor_proposta", "link_proposta"],
  },
];
