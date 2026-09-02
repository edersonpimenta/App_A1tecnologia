-- ============================================================================
-- 0007: caixa de entrada omnichannel (WhatsApp / redes sociais)
-- ============================================================================

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  channel conversation_channel not null,
  contact_id uuid references public.contacts (id) on delete set null,
  deal_id uuid references public.deals (id) on delete set null,
  external_thread_id text, -- id da conversa no provider externo (Cloud API, Graph API...)
  status text not null default 'novo' check (status in ('novo', 'respondido', 'ignorado')),
  assigned_to uuid references public.profiles (id),
  last_message_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles (id),
  deleted_at timestamptz
);

create index conversations_channel_idx on public.conversations (channel);
create index conversations_contact_id_idx on public.conversations (contact_id);
create index conversations_deal_id_idx on public.conversations (deal_id);
create trigger set_conversations_updated_at
  before update on public.conversations
  for each row execute procedure public.set_updated_at();

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  direction message_direction not null,
  body text,
  media_url text,
  external_message_id text,
  status text not null default 'sent' check (status in ('queued', 'sent', 'delivered', 'read', 'failed')),
  sent_at timestamptz not null default now(),
  created_by uuid references public.profiles (id)
);

create index messages_conversation_id_idx on public.messages (conversation_id, sent_at);

-- Biblioteca de modelos de mensagem (WhatsApp click-to-chat e, depois, HSM).
create table public.message_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  channel conversation_channel not null default 'whatsapp',
  body text not null,
  variables text[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles (id)
);
