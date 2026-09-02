export const queryKeys = {
  organizations: (search?: string) => ["organizations", { search: search ?? "" }] as const,
  organization: (id: string) => ["organizations", id] as const,
  contacts: (organizationId: string) => ["contacts", organizationId] as const,
  contact: (id: string) => ["contacts", "detail", id] as const,
  pipelines: () => ["pipelines"] as const,
  deals: (pipelineId: string) => ["deals", pipelineId] as const,
  deal: (id: string) => ["deals", "detail", id] as const,
  dealContacts: (dealId: string) => ["deal_contacts", dealId] as const,
  activities: (params: { dealId?: string; organizationId?: string; ownerId?: string }) =>
    ["activities", params] as const,
  notes: (params: { dealId?: string; organizationId?: string }) => ["notes", params] as const,
  attachments: (params: { dealId?: string; organizationId?: string }) =>
    ["attachments", params] as const,
  search: (term: string) => ["search", term] as const,
};
