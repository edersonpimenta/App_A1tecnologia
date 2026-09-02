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

## Pendente (próximas fases — ver seção 8 do briefing)

- Automações/dashboards, WhatsApp Cloud API e integração real de
  Instagram/Facebook (Fases 7–8)

## Validado nesta fase

`pnpm install`, `pnpm lint`, `pnpm typecheck` e `pnpm test` (agora com 54
testes — inclui os 5 novos casos de `calculateSlaStatus`) rodam limpos em
todo o monorepo. `pnpm build:windows` exporta as 62 rotas estáticas sem
erro, incluindo `/inbox`, `/inbox/[id]` e `/inbox/nova`. Testei com
Playwright a tela de login (sem erros de console). As telas da caixa de
entrada exigem sessão autenticada contra um Supabase real — não testadas
neste ambiente por depender de credenciais que não tenho aqui, mesma
limitação já registrada nas fases anteriores. Não testado: fluxo completo
de conversa ponta a ponta (criar conversa → responder → SLA mudando de cor
com o tempo real passando → vincular a negócio) contra um Supabase real, e
o envio de WhatsApp de fato criando/atualizando a conversa (o código está
lá, mas só roda de verdade com `wa.me` acessível e sessão real).
Recomendo validar os limiares de SLA com a operação da Antena1 antes de
divulgar a caixa de entrada como fonte de cobrança de tempo de resposta.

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
