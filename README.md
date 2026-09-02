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
| Offline | expo-sqlite (local-first, com fila de saída e sincronização bidirecional própria — ver Fase 2) |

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

**Hospedagem do PWA (Windows):** o SQLite local no navegador (`expo-sqlite`
web, via WebAssembly) precisa dos cabeçalhos `Cross-Origin-Opener-Policy:
same-origin` e `Cross-Origin-Embedder-Policy: require-corp` na resposta HTTP
para funcionar com todo o desempenho (`SharedArrayBuffer`). Já incluí
`apps/mobile-web/public/_headers` (convenção Netlify/Cloudflare Pages); em
outro host, configure o equivalente (`vercel.json` → `headers`, ou
`add_header` no Nginx).

**Build Android (EAS):**
```bash
npx eas login                 # crie uma conta gratuita em expo.dev se ainda não tiver
cd apps/mobile-web
npx eas build:configure       # gera/associa o projectId em app.json > extra.eas
npx eas build --platform android --profile production   # gera o .apk
```
O perfil `production` do `eas.json` já está configurado para gerar `.apk`
(não `.aab`) com distribuição `internal` — não há submissão à Play Store
(decisão do briefing). Baixe o `.apk` do link que o EAS devolve ao final do
build e distribua aos 4 usuários (e-mail, Drive, etc.) — no Android eles
precisam permitir "instalar de fontes desconhecidas" na primeira vez.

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

## Fase 2 — Offline e multiplataforma: o que foi entregue

- [x] **Banco local (SQLite, `apps/mobile-web/src/offline/`)**: organizations,
      contacts, deals, activities e notes espelhados localmente — leitura e
      escrita são sempre no SQLite primeiro (instantâneo, funciona sem
      sinal), nunca direto no Supabase. `pipelines`/`pipeline_stages` entram
      como cache local somente-leitura (o funil não é editado pelo app).
  - `attachments` e `deal_contacts` continuam online-only (upload de
    arquivo e vínculo contato↔negócio exigem conexão) — ver nota abaixo.
- [x] **Fila de saída (outbox)**: toda escrita local gera uma entrada que é
      enviada ao Supabase em segundo plano; edições repetidas no mesmo
      registro antes de sincronizar se fundem numa só (não reenvia
      histórico intermediário)
- [x] **Sincronização bidirecional**: `push` (envia pendências) seguido de
      `pull` (busca o que mudou no servidor desde o último `updated_at`
      conhecido) — dispara ao logar, ao a conectividade voltar (`NetInfo`) e
      ao o app voltar ao primeiro plano; sem polling nem tarefa em segundo
      plano (fora de escopo para 4 usuários)
- [x] **Resolução de conflito**: cada edição local guarda o `updated_at` que
      tinha na última sincronização confirmada (`base_updated_at`). Se o
      servidor mudou depois disso, vira um conflito explícito — não
      sobrescreve silenciosamente. Regra pura testada em
      `packages/core/src/sync/conflictResolution.ts`; tela **Conflitos**
      (`/conflitos`, acessível pela aba Mais) deixa escolher "manter minha
      versão" ou "usar a do servidor"
- [x] **Indicador de sincronização**: card em "Mais" com pendências/última
      sincronização/erro + botão "Sincronizar agora"; faixa "sem conexão" no
      topo do app quando offline
- [x] **Build Android via EAS** (`eas.json`): perfil `production` gera
      `.apk` com distribuição `internal` (sem Play Store)
- [x] **PWA/Web**: `expo-sqlite` no navegador usa WebAssembly — Metro
      configurado para tratar `.wasm` como asset; cabeçalhos COOP/COEP
      documentados para quem for hospedar

**Por que SQLite puro em vez de WatermelonDB:** o briefing permitia os dois.
WatermelonDB exige workflow bare/config plugin nativo e tem compatibilidade
menos madura com a New Architecture do React Native + Expo Router nesta
versão do SDK — para 4 usuários, o ganho não compensa o risco de build. Um
motor de sync próprio sobre `expo-sqlite` (outbox + last-known-`updated_at`
para conflito) é mais simples de entender, depurar e estender na Fase 3.

**Limitação conhecida:** anexos (arquivos) e o vínculo contato↔negócio
continuam exigindo conexão — sincronizar um arquivo binário pela fila de
saída é um problema bem mais complexo (retomar upload, limite de tamanho,
etc.) e não é o caso de uso citado no briefing (que é sobre a **visita
técnica**, Fase 3 — fotos daquele formulário terão sua própria fila,
desenhada junto com o formulário).

## Fase 3 — Visita técnica digital: o que foi entregue

- [x] **Checklist de 12 seções** (`packages/core/src/siteSurvey/checklist.ts`):
      dados gerais, infraestrutura civil, sala técnica, backbone atual,
      distribuição por andar, elétrica, Wi-Fi atual, TV/IPTV, telefonia,
      CFTV, materiais estimados, observações gerais. **Rascunho a validar** —
      ver aviso abaixo.
- [x] **Formulário 100% offline**: `site_surveys` entrou na mesma
      infraestrutura da Fase 2 (SQLite local + outbox); cada seção
      autosalva localmente 400ms depois de parar de digitar, sem depender
      de rede em nenhum momento
- [x] **Fotos geolocalizadas**: câmera (`expo-image-picker`) + GPS
      (`expo-location`) no momento da captura; arquivo persistido no
      dispositivo (não na cache, que o SO pode limpar) e enviado ao Storage
      numa fila própria quando a conexão volta — a `site_survey_photos` não
      usa o outbox genérico porque precisa subir o arquivo *antes* de a
      linha existir no Supabase
- [x] **Assinatura do responsável**: pad de assinatura desenhado
      (`react-native-svg` + captura de toque, sem biblioteca de canvas
      pesada), exportado como imagem (`react-native-view-shot`) e resolvido
      para o Storage só no momento do envio — a assinatura local nunca é
      bloqueada por falta de sinal
- [x] **PDF do levantamento**: gerado localmente (`expo-print`, sem
      servidor) com as 12 seções, fotos e assinatura; abre o menu de
      compartilhar do sistema (`expo-sharing`) — funciona offline porque usa
      só os arquivos já no dispositivo
- [x] Integrado à ficha do negócio (seção "Visita técnica" com progresso e
      atalho para retomar o preenchimento)

**⚠️ Aviso sobre o conteúdo do checklist:** o briefing cita "o checklist
técnico-comercial de visita GPON (12 seções) já usado pela Antena1" como
ativo a digitalizar, mas o documento em si não foi anexado a este projeto.
As 12 seções implementadas são uma proposta de boa prática para
levantamento GPON/Wi-Fi/IPTV/CFTV/telefonia em hotelaria — **precisam ser
comparadas com o formulário real da empresa antes de ir para campo**.
Ajustar é só editar a lista em `checklist.ts`: o formulário, o progresso e o
PDF são todos gerados a partir dela, nenhuma tela precisa mudar.

**Limitação conhecida:** só as fotos e a assinatura capturadas *neste
dispositivo* aparecem localmente — se dois técnicos revezarem a mesma
visita em aparelhos diferentes, cada um só vê as próprias fotos até haver
sinal (a sincronização de volta busca as respostas de texto de todo mundo,
mas não baixa fotos de outros dispositivos para o armazenamento local).
Para o padrão de uso real (um técnico, uma visita, um aparelho) isso não é
um problema; se vira necessidade real depois, dá para adicionar sem mudar o
modelo de dados.

## Fase 4 — Propostas e catálogo: o que foi entregue

- [x] **Catálogo de produtos** (`/produtos`): SKU, categoria, preço, custo —
      só `admin_gestor` cria/edita (RLS), todo mundo lê
- [x] **Produtos do negócio**: seção na ficha do negócio para montar a lista
      de itens (catálogo → quantidade) que vai virar proposta
- [x] **Montador de proposta com controle de versões**: cada "Nova versão"
      fotografa os produtos do negócio no momento (tabela nova
      `proposal_products`, migration 0014) — mudar os produtos do negócio
      depois não altera propostas já criadas
- [x] **CAPEX/OPEX/margem/desconto**: calculados em `packages/core` (função
      pura testada) a partir dos itens — categoria "Recorrência" vira OPEX,
      o resto vira CAPEX
- [x] **Comparativo de arquitetura reutilizável** (GPON com ONT x Wi-Fi em
      corredor): bloco fixo com 6 pontos de comparação, opcional por
      proposta (toggle), o mesmo bloco no PDF e na página pública
- [x] **PDF da proposta**: gerado localmente (`expo-print`, mesmo padrão da
      Fase 3), com itens, totais e o comparativo quando incluído
- [x] **Envio por WhatsApp e "e-mail"**: WhatsApp usa o `ClickToChatProvider`
      da Fase 0 (mensagem com o link já preenchida); "e-mail" vira o menu de
      compartilhar do sistema (`expo-sharing`) — decisão abaixo
- [x] **Link rastreável** (`/p/[token]`): página pública, sem login, usando
      só as RPCs `SECURITY DEFINER` (`get_proposal_by_token`,
      `get_proposal_products_by_token`, `record_proposal_view` — migrations
      0012/0014); contagem de visualizações exibida na proposta

**Decisão: por que "e-mail" virou share sheet, não envio automático.**
Enviar e-mail transacional de verdade precisa de um provedor (Resend, já
citado no `.env.example`) e uma Edge Function — isso é infraestrutura nova
com custo recorrente, que ninguém pediu explicitamente ainda. Abrir o menu
de compartilhar do sistema (o usuário escolhe Gmail, WhatsApp, o que
tiver) resolve o "enviar por e-mail" sem essa dependência. Se a Antena1
quiser e-mail automático de verdade depois, é uma peça pequena de adicionar
sobre essa mesma base.

**🐛 Bug real encontrado e corrigido durante a validação:** o link
rastreável (`/p/<token>`) dava 404 ao abrir direto no navegador. Causa: o
build web estático (`output: "static"`) gera um arquivo por rota, e uma
rota dinâmica como `/p/[token]` vira literalmente o arquivo
`p/[token].html` no disco — sem uma regra de rewrite, o servidor não sabe
mapear `/p/<token de verdade>` para esse arquivo. Corrigido com
`apps/mobile-web/public/_redirects` (Netlify/Cloudflare Pages) e
`apps/mobile-web/vercel.json` (Vercel), ambos reescrevendo `/p/*` →
`/p/[token].html` com status 200. Testei localmente simulando a regra e
confirmei que a página passa a carregar corretamente. **Isso é obrigatório
para o link rastreável funcionar em produção** — se hospedar em outro lugar
que não Netlify/Cloudflare Pages/Vercel, configure o equivalente (ex.:
Nginx `try_files ... /p/[token].html`).

## Fase 5 — Pós-venda e implantação: o que foi entregue

- [x] **Projeto de implantação** (`/implantacao/[id]`): criado
      automaticamente por trigger no banco quando um negócio vira "Ganho" —
      estágio (`contrato_assinado` → `planejamento` → `compra_logistica` →
      `instalacao` → `testes_homologacao` → `entrega_tecnica` →
      `suporte_garantia`), escopo editável, dono técnico
- [x] **Checklists de instalação por tipo de serviço** (GPON, Wi-Fi, IPTV,
      CFTV, telefonia, cabeamento, mídia indoor): listas de itens em
      `packages/core` (`INSTALLATION_CHECKLIST_TEMPLATES`) — **são rascunho**,
      precisam de validação com o time técnico da Antena1 antes de virar
      operação real; cada item aceita foto de evidência (upload direto ao
      Storage, ver limitação abaixo)
- [x] **Materiais planejados x consumidos**: comparação com destaque de
      estouro (função pura testada em `packages/core`)
- [x] **Ocorrências**: registro de problemas durante a instalação, com
      responsável e prazo
- [x] **Termo de aceite digital**: aceite simples (nome, documento, IP,
      timestamp, hash do resumo do documento via `expo-crypto`) — mesma
      decisão da Fase 0, sem assinatura pictórica nem provedor pago
- [x] **Relatório de entrega em PDF**: mesmo padrão da Fase 3/4
      (`expo-print` sobre HTML gerado por função pura testada), reúne
      checklists com fotos, materiais com estouro destacado, ocorrências e
      o termo de aceite
- [x] **Contrato de manutenção recorrente**: status (ativo/suspenso/
      cancelado), datas e valor — só o registro; cobrança recorrente de
      verdade fica para integração futura com financeiro/ERP
- [x] **Portal do cliente** (`/portal/[token]`): link público sem login,
      mesma RPC `SECURITY DEFINER` já existente (`get_implementation_status_by_token`,
      migration 0012) — mostra o estágio atual e o progresso do checklist

**Limitação importante: esta fase é só online, ao contrário da Fase 3.** Os
levantamentos técnicos (Fase 3) foram desenhados offline-first desde o
início porque acontecem em campo, muitas vezes sem sinal dentro do hotel.
Checklists de instalação, materiais, ocorrências, termo de aceite e
contratos de manutenção **não passam pelo motor de sincronização** (SQLite +
outbox) — leem e gravam direto no Supabase. Na prática, isso significa que
o técnico precisa de conexão para marcar itens do checklist ou tirar fotos
durante a instalação. Se isso for um problema real em campo (sinal fraco
dentro do hotel na hora da instalação, e não só na visita técnica inicial),
recomendo estender o motor de sync existente para essas tabelas numa fase
futura — a infraestrutura (SYNCABLE_TABLES, outbox, photoQueue) já existe e
foi desenhada para ser extensível; não decidi isso sozinho porque não
estava no escopo pedido para a Fase 5 e adicionaria complexidade que
ninguém pediu ainda.

Mesmo fix de rewrite de rota dinâmica da Fase 4 (arquivo por rota no
export estático) foi replicado proativamente para `/portal/[token]` em
`_redirects` e `vercel.json`.

## Fase 6 — Caixa de entrada de redes sociais: o que foi entregue

- [x] **Caixa de entrada unificada** (`/inbox`): lista de conversas dos
      canais já modelados no schema desde a Fase 0 (`conversations`/
      `messages`, migration 0007) — WhatsApp, Instagram, Facebook, LinkedIn,
      e-mail. Filtros por canal, status (novo/respondido/ignorado) e
      "atribuídas a mim"
- [x] **Detalhe da conversa** (`/inbox/[id]`): thread de mensagens
      (inbound/outbound), registro manual de nova mensagem, marcar como
      respondida/ignorada/reabrir, atribuir a mim, vincular a um
      contato ou negócio existente (reaproveita a busca global da Fase 1)
- [x] **Nova conversa** (`/inbox/nova`): registra manualmente uma conversa
      iniciada fora do sistema (ex.: DM do Instagram, resposta de WhatsApp
      fora do fluxo de envio) — é o mecanismo de entrada enquanto não há
      integração real com a Meta
- [x] **SLA de primeira resposta**: função pura testada em `packages/core`
      (`calculateSlaStatus`) — sinaliza "Atenção" a partir de 2h e "SLA
      estourado" a partir de 4h sem resposta a uma conversa nova;
      **limiares são rascunho**, o briefing não definiu uma meta formal —
      ajustar quando a Antena1 decidir um alvo real
- [x] **WhatsApp agora alimenta a caixa de entrada**: o clique em "Enviar
      WhatsApp" (Fase 1, `useWhatsAppAction`) passa a também localizar ou
      criar a conversa e registrar a mensagem enviada, além da atividade que
      já registrava — o envio aparece na caixa de entrada sem passar pela
      Cloud API
- [x] **`ChannelProvider` para Instagram e Facebook** (`InstagramProvider`,
      `FacebookProvider`, `getSocialProvider`): stubs em modo mock, mesmo
      padrão do `CloudApiProvider` da Fase 0/8 — lançam erro claro até a
      Meta Business ser verificada (pendência confirmada no briefing,
      seção 8: "Fases 6 e 8 rodam em modo mock até a verificação"). Servem
      como o ponto de extensão já desenhado: quando a verificação
      acontecer, troca-se a implementação e liga-se o webhook de entrada
      sem mudar a UI da caixa de entrada

**Limitação: caixa de entrada é só online, mesma categoria da Fase 5.**
Conversas e mensagens não passam pelo motor de sincronização (SQLite +
outbox) — é trabalho de triagem/escritório, não de campo sem sinal, então
ficou fora do escopo estender o sync para essas tabelas.

**Limitação: Instagram e Facebook são só registro manual.** Sem a Meta
Business verificada, não há webhook de entrada real — toda conversa desses
canais precisa ser criada manualmente em "Nova conversa" quando alguém vir
uma mensagem chegando fora do CRM (no próprio Instagram/Facebook). O
`ChannelProvider` já está desenhado para a integração real entrar depois
sem refatorar a UI, mas a automação de recebimento é trabalho da Fase 8.

## Fase 7 — Automações e dashboards: o que foi entregue

- [x] **Motor de automações de verdade, rodando no Postgres**
      (`supabase/migrations/0015_automation_engine.sql`) — as tabelas
      `automations`/`automation_runs` já existiam desde a Fase 0 (migration
      0008), mas nada as executava até agora. `evaluate_automation_condition()`
      avalia uma condição (lista de regras campo/operador/valor, combinadas
      com E) contra a linha que disparou o gatilho; `run_automation_actions()`
      executa a ação (v1: só `criar_atividade`) e grava o resultado em
      `automation_runs` (inclusive erros, sem derrubar a operação que
      disparou — testei isso explicitamente)
- [x] **Gatilhos por evento, disparando na hora** (trigger de banco):
      `deal_estagio_mudou`, `deal_perdido` (em `deals`), `proposta_aceita`
      (em `proposals`), `lead_criado` (em `leads` — ver limitação abaixo)
- [x] **Gatilhos por tempo**: `deal_parado` (usa o `max_days_in_stage` já
      existente no estágio) e `aniversario_contrato` (renovação de
      manutenção em até 30 dias), avaliados por
      `run_scheduled_automations()` — **precisa ser agendada** (ver
      "Configuração obrigatória" abaixo)
- [x] **Editor de automações** (`/automacoes`, admin cria/edita, todo mundo
      lê): nome, gatilho, condição (regras livres, sem esquema fixo — o
      campo é o nome da coluna no banco), ação (criar atividade com tipo/
      descrição/prazo), ativar/desativar, log das últimas execuções com
      status e mensagem de erro quando houver
- [x] **Resumo em português** (`describeAutomation`, função pura testada em
      `packages/core`) — lista as automações em uma frase, sem precisar
      abrir o editor para entender o que cada uma faz
- [x] **Metas mensais** (`/metas`): admin define meta de valor ganho,
      negócios ganhos e atividades concluídas por usuário/mês; todo mundo
      vê o próprio progresso em barras. O realizado vem do **cache local
      offline** (deals/activities já sincronizados) — funciona mesmo sem
      rede, só a configuração da meta em si depende de estar online
- [x] **Dashboard** (`/dashboard`): pipeline aberto (contagem + valor),
      ganhos/perdidos no mês (a partir do cache local), progresso da minha
      meta, contagem de conversas com SLA estourado (Fase 6) com atalho
      para a caixa de entrada, últimas automações disparadas

**Limitação: `lead_criado` está configurável mas a ação não roda de
verdade.** Um lead recém-criado ainda não tem negócio/contato/organização
vinculado (só ganha isso ao ser convertido) — e a ação `criar_atividade`
exige um desses três para saber onde registrar a atividade. A automação é
avaliada e o resultado registrado em `automation_runs` normalmente (não
quebra nada), mas a ação é pulada nesse caso específico. Testei esse
comportamento explicitamente. Funciona de verdade para
`deal_estagio_mudou`, `deal_perdido`, `proposta_aceita`, `deal_parado` e
`aniversario_contrato`.

**Configuração obrigatória em produção: agendar `run_scheduled_automations()`.**
`deal_parado` e `aniversario_contrato` não têm um evento de banco para
disparar sozinhos — precisam ser avaliados periodicamente. Isso requer a
extensão `pg_cron` habilitada no projeto Supabase (Dashboard → Database →
Extensions) e depois:

```sql
select cron.schedule(
  'automations-diarias',
  '0 8 * * *', -- todo dia às 8h
  $$ select public.run_scheduled_automations(); $$
);
```

Sem isso, essas duas automações ficam configuráveis na UI mas nunca
disparam — só as automações de gatilho por evento funcionam sem esse
passo.

## Fase 8 — WhatsApp Cloud API e integração real de Instagram/Facebook: o que foi entregue

**Esta é a última fase do roteiro combinado no briefing (seção 8).** Todo
o código está escrito e revisado, mas **nada aqui pode rodar de verdade
sem a Meta Business verificada** — pendência que já estava marcada desde
a Fase 0 e continua em aberto. O que segue é a arquitetura "pronta para
ligar": o dia que a verificação sair, ativar é trocar variável de
ambiente + configurar secrets, não escrever código novo.

- [x] **`CloudApiProvider` real** (WhatsApp): manda mensagem de texto ou
      template pela Graph API, lista templates aprovados
- [x] **`InstagramGraphApiProvider`/`FacebookGraphApiProvider`**: enviam
      mensagem de verdade via Messenger Platform Send API
- [x] **Correção de segurança em relação ao stub da Fase 0**: o stub
      original tinha um construtor `{ accessToken, phoneNumberId }` — se
      eu tivesse "implementado de verdade" daquele jeito, o token secreto
      da Meta teria ido para dentro do bundle JS do app (Expo web/Android),
      legível por qualquer pessoa que abrisse o DevTools. Os providers
      agora só sabem *invocar* uma Edge Function (`FunctionsInvoker`,
      injetado — normalmente `supabase.functions.invoke`, que já anexa a
      sessão do usuário sozinho); o token nunca sai do servidor
- [x] **Edge Function `send-channel-message`** (`supabase/functions/`):
      autentica o usuário, confirma que é um dos 4 ativos, chama a Graph
      API certa por canal usando secrets do Supabase, e já registra a
      mensagem enviada em `conversations`/`messages` — fecha o ciclo sem
      round-trip extra do cliente
- [x] **Edge Function `meta-webhook`**: recebe mensagens inbound de
      WhatsApp/Instagram/Facebook em tempo real (um único endpoint para os
      3 — a Meta permite isso no mesmo App), verifica a assinatura
      `X-Hub-Signature-256` contra o App Secret, e grava direto em
      `conversations`/`messages`. **Isso substitui o "Nova conversa"
      manual da Fase 6 para essas mensagens** — o registro manual continua
      existindo como fallback (ex.: cliente escreveu antes do webhook estar
      configurado)
- [x] **Funções puras testadas** (`packages/core`): `parseMetaWebhookPayload`
      normaliza os 3 formatos de payload da Meta em um formato único;
      `verifyMetaWebhookSignature` faz a verificação HMAC-SHA256 com
      comparação em tempo constante. São a referência — a Edge Function
      (Deno, publicada separadamente do monorepo) replica a mesma lógica
      porque não há um jeito direto de importar o pacote pnpm de dentro
      dela; documentei isso no topo do arquivo
- [x] **`useWhatsAppAction` atualizado**: no modo `cloud-api`, envia de
      verdade (sem abrir `wa.me`) e não duplica o registro da conversa — a
      Edge Function já registrou; no modo `click-to-chat` (padrão), nada
      muda em relação à Fase 6
- [x] **Card "Integrações"** (`/mais`): mostra o modo ativo de cada canal
      (lido só de variável de ambiente, nunca chama a Graph API)

### Configuração obrigatória — Fase 8

Nada disto funciona sem os passos abaixo, todos feitos **fora deste
repositório**, no painel da Meta for Developers e no projeto Supabase:

1. **Verificar o Meta Business** (developers.facebook.com/business) — sem
   isso, a Cloud API roda em modo teste com limites severos e nenhuma
   integração de Instagram/Messenger é aprovada para produção.
2. **Criar um App na Meta**, adicionar os produtos "WhatsApp" e "Messenger",
   e vincular a Página do Facebook + a conta do Instagram (precisa ser
   Instagram Business/Creator, conectada à Página).
3. **WhatsApp**: pegar `WHATSAPP_CLOUD_API_PHONE_NUMBER_ID` e
   `WHATSAPP_BUSINESS_ACCOUNT_ID` no painel do produto WhatsApp; gerar um
   token de acesso **permanente** (token de usuário do sistema, não o
   token temporário de 24h que aparece por padrão) → `WHATSAPP_CLOUD_API_TOKEN`.
   Modelos de mensagem (HSM) usados fora da janela de 24h precisam ser
   submetidos e aprovados pela Meta antes de funcionar.
4. **Instagram/Facebook**: gerar Page Access Token de longa duração →
   `META_PAGE_ACCESS_TOKEN` (+ `META_PAGE_ID`); token de acesso da conta do
   Instagram → `META_IG_ACCESS_TOKEN` (+ `META_IG_USER_ID`).
5. **App Secret** (Configurações do App → Básico) → `META_APP_SECRET`.
6. **Configurar os secrets no Supabase** (nunca em `.env` do app):
   ```bash
   supabase secrets set \
     WHATSAPP_CLOUD_API_TOKEN=... \
     WHATSAPP_CLOUD_API_PHONE_NUMBER_ID=... \
     WHATSAPP_BUSINESS_ACCOUNT_ID=... \
     META_APP_SECRET=... \
     META_WEBHOOK_VERIFY_TOKEN=escolha-uma-string-aleatoria \
     META_PAGE_ACCESS_TOKEN=... \
     META_PAGE_ID=... \
     META_IG_ACCESS_TOKEN=... \
     META_IG_USER_ID=...
   ```
7. **Publicar as Edge Functions**: `supabase functions deploy send-channel-message` e
   `supabase functions deploy meta-webhook --no-verify-jwt` (o webhook é
   chamado pela Meta, sem sessão de usuário — por isso `--no-verify-jwt`;
   a segurança dele vem da verificação de assinatura, não de JWT).
8. **Registrar o webhook** no painel da Meta (WhatsApp → Configuration e
   Messenger → Webhooks): URL = `https://<projeto>.supabase.co/functions/v1/meta-webhook`,
   verify token = o mesmo valor de `META_WEBHOOK_VERIFY_TOKEN`, e assinar
   os campos `messages` (WhatsApp) e `messages` (Messenger/Instagram).
9. **Trocar as variáveis do app**: `EXPO_PUBLIC_WHATSAPP_PROVIDER=cloud-api`
   e/ou `EXPO_PUBLIC_SOCIAL_PROVIDER=graph-api` em `apps/mobile-web/.env`,
   e rebuildar.

## Entregáveis finais — exclusão definitiva de dados (LGPD)

Com as 8 fases do roteiro entregues, fechei o item que ficou marcado como
pendente desde a Fase 1: "direito de exclusão via soft delete + rotina de
exclusão definitiva a implementar" (checklist de conformidade, seção 9 do
briefing).

- [x] **`anonymize_contact`/`anonymize_lead`** (`supabase/migrations/0016_lgpd_data_erasure.sql`):
      RPCs `SECURITY DEFINER`, só `admin_gestor` pode chamar — sobrescrevem
      nome/telefone/e-mail/LinkedIn com um placeholder e marcam
      `deleted_at`. Não é um `DELETE` físico da linha: contatos/leads são
      referenciados por atividades, notas, anexos, conversas — apagar a
      linha de verdade quebraria esse histórico de negócio. Anonimizar
      satisfaz o direito de exclusão (LGPD art. 18, V) sem destruir o
      registro comercial
- [x] **UI**: botão "Excluir definitivamente (LGPD)" na ficha de edição do
      contato (`admin_gestor`-only), com confirmação explícita — precisa
      digitar "EXCLUIR" antes do botão de confirmação habilitar, já que é
      irreversível. `anonymize_lead` existe na RPC mas **sem UI** — não há
      uma tela de gestão de leads nesta versão do CRM (o schema de leads é
      usado só para scoring, Fase 1), então por enquanto essa chamada é
      feita direto pelo Supabase se for preciso
- [x] Validado contra Postgres local: confirmei que um usuário não-admin é
      rejeitado, que a anonimização de fato apaga os campos e marca
      `deleted_at`, e que o `audit_log` registra quem executou

**Limitação documentada, não escondida:** o trigger de auditoria genérico
(Fase 0, migration 0010) grava o valor *anterior* de todo `UPDATE` em
`contacts`/`leads` — inclusive quando esse `UPDATE` é a própria
anonimização. Ou seja, o `audit_log` guarda uma cópia dos dados pessoais
que acabaram de ser "excluídos definitivamente". Isso é necessário para
rastreabilidade (quem pediu, quem executou, quando — também exigência da
LGPD), mas significa que a exclusão não é absoluta enquanto não existir
uma política de expurgo do `audit_log` após um prazo definido — não
implementada nesta v1. Se isso for um problema de conformidade real,
recomendo decidir um prazo de retenção do `audit_log` com o jurídico da
Antena1 e implementar um expurgo automático (ex.: `pg_cron` apagando
linhas de `audit_log` com `changed_at` além do prazo).

## Pendente

Nenhuma — as 8 fases do roteiro (seção 8 do briefing) e o checklist de
conformidade final (exclusão definitiva de dados) foram entregues. O que
fica em aberto não é trabalho de código, é configuração/decisão externa:

- Verificação do Meta Business (bloqueia toda a Fase 8 — WhatsApp Cloud
  API e integração real de Instagram/Facebook)
- `pg_cron` habilitado no Supabase (bloqueia `deal_parado`/
  `aniversario_contrato` da Fase 7, e um eventual expurgo automático do
  `audit_log` — ver limitação acima)
- Brand book oficial da Antena1 (a paleta em `packages/ui/src/theme.ts` é
  placeholder desde a Fase 0)
- Prazo de retenção do `audit_log` para dados pessoais anonimizados —
  decisão jurídica, não técnica

## Validado nesta fase

`pnpm install`, `pnpm lint`, `pnpm typecheck` e `pnpm test` (agora com 72
testes — inclui `parseMetaWebhookPayload` e `verifyMetaWebhookSignature`)
rodam limpos em todo o monorepo. Confirmei que `supabase/functions/`
(código Deno) não interfere no `tsc`/`eslint` do monorepo — nenhum
`tsconfig`/`eslint` do workspace alcança aquele diretório, e os dois
Edge Functions ficam de fora dos comandos `pnpm -r`. `pnpm build:windows`
exporta as 72 rotas estáticas sem erro (mesma contagem da Fase 7 — esta
fase não adiciona telas, só a arquitetura de envio/recebimento por trás
dos canais já existentes). Testei com Playwright a tela de login (sem
erros de console).

**O que dá pra validar sem a Meta de verdade, validei.** As duas funções
que fazem o trabalho sensível — normalizar o payload do webhook e
verificar a assinatura HMAC — são puras e têm 8 testes cobrindo os 3
formatos de payload (WhatsApp/Instagram/Messenger), payload adulterado,
secret errado e header ausente/mal formado. A Edge Function `meta-webhook`
replica essa mesma lógica (documentei a duplicação no topo do arquivo,
já que Deno não importa o pacote pnpm do monorepo diretamente) — revisei
os dois lados linha a linha para garantir que ficaram idênticos.

**O que não dá pra validar aqui, e por quê:** as duas Edge Functions
(`send-channel-message`, `meta-webhook`) e os providers reais
(`CloudApiProvider`, `InstagramGraphApiProvider`,
`FacebookGraphApiProvider`) não têm como ser testados de ponta a ponta
neste ambiente — dependem de um App Meta real, WhatsApp Business Account
verificada, Página/Instagram vinculados e tokens de acesso, nenhum dos
quais eu tenho ou posso criar aqui (a verificação do Meta Business é uma
pendência externa, confirmada desde o início do briefing). Escrevi o
código lendo o contrato documentado da Graph API/Messenger Platform com
cuidado, mas só um teste contra a API real confirma que endpoints,
formato de payload e nomes de campo estão exatamente certos — a Meta
ocasionalmente muda detalhes entre versões. **Antes de ativar em
produção**, recomendo fortemente testar cada canal isoladamente num
ambiente de homologação com uma WhatsApp Business Account/App de teste da
Meta, começando pelo envio de texto simples, depois template, depois o
webhook de recebimento — nessa ordem.

**Exclusão definitiva de dados (LGPD)** validada de ponta a ponta contra
Postgres local com as 16 migrations aplicadas em sequência: confirmei via
SQL direto — não só lendo o código — que um usuário com papel `vendedor`
é rejeitado ao tentar chamar `anonymize_contact`/`anonymize_lead`; que um
`admin_gestor` consegue, e os campos pessoais (nome, telefone, e-mail)
saem sobrescritos por um placeholder com `deleted_at` marcado; que
`qualification_answers` do lead é zerado; que o `audit_log` registra quem
executou e o diff antes/depois (confirmando, na prática, a limitação de
retenção documentada acima); e que chamar a função com um id inexistente
levanta um erro claro em vez de falhar silenciosamente. `pnpm typecheck`/
`lint`/`test` (72 testes, sem novos — a lógica de exclusão vive inteira no
Postgres, testada via SQL direto) e o build web (72 rotas) seguem limpos.
Não testado: a tela de confirmação em si contra uma sessão autenticada
real (mesma limitação de todas as fases — sem Supabase real neste
ambiente).

## Decisões e pendências combinadas no briefing

| Item | Decisão |
|---|---|
| Papéis dos 4 usuários | 1 admin_gestor + 2 vendedores + 1 técnico |
| Migração de dados de sistema anterior | Não há — base começa zerada |
| Assinatura eletrônica | Nenhuma paga na v1 — aceite simples (checkbox + IP + timestamp + hash), interface pronta para plugar ZapSign/Clicksign depois |
| Meta Business (Instagram/Facebook) | Ainda não verificada — a Fase 8 entrega a integração real (WhatsApp Cloud API + Instagram/Facebook), mas ela só liga depois da verificação; até lá o app roda no modo mock da Fase 6 (registro manual) |
| LinkedIn | Não implementado — `ChannelProvider` genérico permite plugar depois |
| Telefonia/PABX | Não integrado — apenas discador nativo + registro manual |
| ERP/financeiro | Não integrado — webhooks/API REST documentados para uso futuro via n8n/Zapier/Make |
| Portal do cliente | Versão simples: link público somente-leitura (`implementation_projects.public_token`) |

## Segurança e LGPD

- Nenhuma credencial em código — tudo via variáveis de ambiente (`.env.example` documenta todas).
- Tokens de acesso da Meta (WhatsApp/Instagram/Facebook, Fase 8) só existem
  como Supabase secrets, do lado do servidor — nunca em variável
  `EXPO_PUBLIC_*` nem em qualquer lugar que vá para o bundle do cliente.
  O app só invoca Edge Functions autenticadas; quem fala com a Graph API é
  o servidor.
- RLS habilitado em 100% das tabelas; links públicos (proposta, portal do
  cliente) passam por funções RPC `SECURITY DEFINER` que só devolvem os
  campos necessários, nunca acesso direto às tabelas.
- `audit_log` registra INSERT/UPDATE/DELETE nas entidades com dados
  pessoais/comerciais sensíveis.
- Consentimento LGPD: `contacts.lgpd_opt_in` / `lgpd_opt_in_at`. Direito de
  exclusão via soft delete (`deleted_at`) para o dia a dia, e exclusão
  definitiva (anonimização) sob demanda via `anonymize_contact`/
  `anonymize_lead` (ver "Entregáveis finais" acima) — admin-only, com
  confirmação explícita na UI.
