# CRM Antena1

CRM comercial interno da **Antena1 Tecnologia** (Natal/RN e Fortaleza/CE) —
Windows (PWA instalável) + Android, uso interno exclusivo, single-tenant,
4 usuários. Ver o briefing completo do projeto para contexto de negócio,
roadmap de fases e decisões já tomadas.

## Stack

| Camada | Tecnologia |
|---|---|
| App (mobile + web) | React Native + Expo + Expo Router |
| Windows | PWA instalável (build web do Expo) |
| Estado | Zustand (UI) + TanStack Query (dados) |
| UI | NativeWind + design system próprio (`packages/ui`) |
| Backend | Supabase (Postgres + Auth + Storage + Realtime + Edge Functions) |
| Offline | expo-sqlite + WatermelonDB — chega na Fase 2 |

## Estrutura do monorepo

```
apps/
  mobile-web/        # app Expo Router — gera Android e Web/PWA (Windows)
packages/
  core/               # tipos de domínio, regras de negócio, WhatsAppProvider
  ui/                 # design system (theme, componentes)
supabase/
  migrations/         # schema SQL completo + RLS, numerado e versionado
  seed.sql            # catálogo de produtos + funil padrão
  config.toml         # config do Supabase CLI para desenvolvimento local
```

## Pré-requisitos

- Node 20+
- pnpm (`corepack enable` já resolve a versão fixada em `package.json`)
- Conta Supabase (plano free atende os 4 usuários)
- [Supabase CLI](https://supabase.com/docs/guides/cli) para rodar migrations
- Expo Go ou emulador Android para testar no celular; navegador Chrome/Edge para o PWA

## Configuração inicial

1. Instale as dependências na raiz do monorepo:
   ```bash
   pnpm install
   ```
2. Crie um projeto no [Supabase](https://supabase.com) e rode as migrations:
   ```bash
   supabase link --project-ref <seu-project-ref>
   supabase db push
   supabase db seed   # ou: psql < supabase/seed.sql
   ```
3. Copie as variáveis de ambiente:
   ```bash
   cp apps/mobile-web/.env.example apps/mobile-web/.env
   ```
   Preencha `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_ANON_KEY`
   (Supabase → Project Settings → API). Para login com Google, siga
   `docs/integracoes/google-oauth.md` (Fase 0 já traz o botão pronto — falta
   só a credencial OAuth).
4. Crie os 4 usuários no Supabase Auth (Studio → Authentication → Invite
   user). Cada um deve fazer login uma vez no app — isso cria o `profile`
   automaticamente com papel padrão `vendedor`. Depois, um admin ajusta o
   campo `role` de cada um (`admin_gestor` / `vendedor` / `tecnico`)
   diretamente na tabela `profiles` pelo Supabase Studio.

## Rodando o app

```bash
pnpm dev:web      # PWA no navegador (equivalente ao "Windows" da v1)
pnpm dev:app      # abre o Expo Dev Tools — escaneie o QR com Expo Go (Android)
```

### Build

```bash
pnpm build:windows   # expo export -p web — publique a pasta apps/mobile-web/dist
                     # em qualquer hospedagem estática; Chrome/Edge oferecem
                     # "Instalar app" automaticamente (manifest.webmanifest +
                     # ícones em apps/mobile-web/public/, ligados via app/+html.tsx)
pnpm build:android   # eas build --platform android --profile production
                     # (requer conta EAS gratuita; gera o .apk para
                     # distribuição interna, sem Play Store)
```

## Testes

```bash
pnpm test        # roda os testes de packages/core (Vitest)
pnpm typecheck    # checagem de tipos em todos os pacotes
```

## Fase 0 — Fundação: o que foi entregue

- [x] Monorepo (pnpm workspaces): `apps/mobile-web`, `packages/core`, `packages/ui`, `supabase/`
- [x] Modelo de dados completo (todas as entidades da seção 4 do briefing +
      extensões combinadas: projeto de implantação, portal do cliente por
      link público, termo de aceite simples, regras de lead scoring)
- [x] Migrations SQL versionadas (`supabase/migrations/0001`…`0013`), com
      índices, constraints, triggers (updated_at, stage_entered_at,
      criação automática do projeto de implantação ao ganhar negócio,
      log de auditoria) e RLS em todas as tabelas
- [x] RBAC com 3 papéis (`admin_gestor`, `vendedor`, `tecnico`) — trigger
      cria o profile automaticamente no primeiro login
- [x] Autenticação (e-mail/senha + Google OAuth) com tela de login
- [x] Design system inicial (`packages/ui`): tema claro/escuro, paleta
      Antena1 **placeholder** (sem brand book ainda — só trocar
      `packages/ui/src/theme.ts` quando o brand book existir), componentes
      Button/Input/Card/Badge/Screen com área de toque ≥44px
- [x] Navegação (Expo Router): fluxo autenticado vs. não-autenticado, tabs
      dos módulos principais como telas placeholder navegáveis
- [x] `WhatsAppProvider`: interface única + `ClickToChatProvider` (ativo na
      v1) e `CloudApiProvider` (stub para a Fase 8)
- [x] Lead scoring nativo (`packages/core`) com regras configuráveis no
      banco (`lead_scoring_rules`) e testes unitários (Vitest)
- [x] Buckets de Storage com políticas de acesso (`attachments`,
      `site-survey-photos`, `proposals`, `avatars`)
- [x] `.env.example` documentando todas as integrações previstas

## Fase 1 — CRM núcleo: o que foi entregue

A partir desta fase o time comercial já consegue usar o app de verdade
(cadastrar organização, criar negócio, mover no funil, registrar atividade,
enviar WhatsApp) — falta só apontar para um projeto Supabase real.

- [x] **Navegação reestruturada**: `(app)` virou uma Stack contendo o grupo
      `(tabs)`; telas de detalhe (negócio, organização, contato) empilham por
      cima da barra de abas em vez de virarem aba, como em qualquer app mobile
- [x] **Organizações**: lista com busca, ficha 360º (contatos/negócios/
      atividades/notas/anexos), criar/editar
- [x] **Contatos**: CRUD vinculado à organização, papel na decisão, opt-in LGPD
- [x] **Pipeline Kanban**: colunas por estágio com total em R$ e contagem,
      troca de funil (múltiplos pipelines), alerta visual de "negócio
      esfriando" (`max_days_in_stage` do estágio), mover de estágio por chip
      selector no próprio card (drag-and-drop de verdade fica para um
      refinamento futuro — ver nota abaixo)
- [x] **Ficha do negócio**: dados, mover estágio (com motivo obrigatório ao
      marcar como perdido), contatos vinculados, atividades, notas, anexos
- [x] **Atividades**: registro rápido (ligação/WhatsApp/e-mail/reunião/tarefa),
      tela "Minhas tarefas" (pendentes/todas) com link para o negócio/organização
- [x] **Notas e anexos**: notas de texto e upload de arquivos para o Supabase
      Storage (bucket privado `attachments`, URL assinada sob demanda)
- [x] **Busca global**: organizações, contatos e negócios por nome/título
- [x] **WhatsApp click-to-chat**: botão nos contatos e nos negócios; abre o
      `wa.me` e já registra a atividade "WhatsApp enviado" automaticamente
      (registro manual assistido, seção 6.1 do briefing)
- [x] Camada de dados: TanStack Query (cache/mutations) + Zustand (estado de
      UI do Kanban) em `apps/mobile-web/src/api`

**Nota sobre drag-and-drop:** o briefing pede Kanban com drag-and-drop. Dado
que o alvo é Android + Web com a mesma base, implementei a troca de estágio
por um seletor de chips no próprio card (funciona igual nas duas
plataformas, sem biblioteca extra). Arrastar de verdade (mouse no Windows,
toque no Android) é um refinamento de UX que pode entrar depois com uma
biblioteca dedicada — o modelo de dados e a mutation (`useMoveDealStage`) já
são os mesmos que uma UI de arrastar-e-soltar usaria.

**Ainda não implementado dentro do escopo da Fase 1** (explicitamente
adiado, não esquecido): seleção múltipla e ações em massa, filtros salvos,
visão Lista/Calendário/Forecast do pipeline (só Kanban por enquanto),
importação CSV/Excel, enriquecimento por CNPJ, detecção/mesclagem de
duplicados, sincronização com Google Calendar, cadência automática de
follow-up (isso é motor de automação — Fase 7).

## Pendente (próximas fases — ver seção 8 do briefing)

- Offline-first (SQLite local + sync) e build Android empacotado (Fase 2)
- Visita técnica digital, propostas/catálogo, pós-venda, redes sociais,
  automações/dashboards, WhatsApp Cloud API (Fases 3–8)

## Validado nesta fase

`pnpm install`, `pnpm lint`, `pnpm typecheck` e `pnpm test` rodam limpos em
todo o monorepo. `pnpm build:windows` (`expo export -p web`) gera o PWA com
sucesso — todas as 40 rotas estáticas (incluindo as novas telas de
organizações/negócios/contatos/busca) exportam sem erro, e o redirecionamento
para `/login` quando não autenticado foi conferido visualmente num build
servido localmente. As 13 migrations do banco foram validadas na Fase 0 com
teste funcional real (Postgres). Ainda não testado neste ambiente: as novas
telas com dados reais (Kanban, formulários, upload de anexo) precisam de um
projeto Supabase de verdade — não há como simular isso sem credenciais, então
a validação aqui ficou em tipos/lint/build; recomendo testar o fluxo completo
(criar organização → negócio → mover estágio → WhatsApp) assim que houver um
projeto Supabase configurado.

## Decisões e pendências combinadas no briefing

| Item | Decisão |
|---|---|
| Papéis dos 4 usuários | 1 admin_gestor + 2 vendedores + 1 técnico |
| Migração de dados de sistema anterior | Não há — base começa zerada |
| Assinatura eletrônica | Nenhuma paga na v1 — aceite simples (checkbox + IP + timestamp + hash), interface pronta para plugar ZapSign/Clicksign depois |
| Meta Business (Instagram/Facebook) | Ainda não verificada — Fases 6 e 8 rodam em modo mock até a verificação |
| LinkedIn | Não implementado — `ChannelProvider` genérico permite plugar depois |
| Telefonia/PABX | Não integrado — apenas discador nativo + registro manual |
| ERP/financeiro | Não integrado — webhooks/API REST documentados para uso futuro via n8n/Zapier/Make |
| Portal do cliente | Versão simples: link público somente-leitura (`implementation_projects.public_token`) |

## Segurança e LGPD

- Nenhuma credencial em código — tudo via variáveis de ambiente (`.env.example` documenta todas).
- RLS habilitado em 100% das tabelas; links públicos (proposta, portal do
  cliente) passam por funções RPC `SECURITY DEFINER` que só devolvem os
  campos necessários, nunca acesso direto às tabelas.
- `audit_log` registra INSERT/UPDATE/DELETE nas entidades com dados
  pessoais/comerciais sensíveis.
- Consentimento LGPD: `contacts.lgpd_opt_in` / `lgpd_opt_in_at`. Direito de
  exclusão via soft delete (`deleted_at`) + rotina de exclusão definitiva a
  implementar na Fase 1 (checklist de conformidade completo entra nos
  entregáveis finais, seção 9 do briefing).
