# Fast Tennis OS

Sistema operacional interno da **Fast Tennis USA** para inteligência de mercado e seleção de sites (Phase 1 MVP).

A interface executiva está em português do Brasil. Unidades de mercado seguem o padrão americano: **USD**, **acres** e **sq ft**.

## Stack

- Next.js 16 (App Router) + TypeScript + Tailwind CSS
- Supabase Auth, Postgres/PostGIS e Row Level Security
- Leaflet + React Leaflet (OpenStreetMap / CARTO)
- Lucide icons
- Zod nas rotas de ingestão

## Views

| Rota | Função |
| --- | --- |
| `/login` | Entrar com e-mail e senha de uma conta já criada no Supabase Auth |
| `/` | Mapa interativo dos EUA, com atalho para DFW / Texas |
| `/terrenos` | Pipeline de `land_listings` |
| `/quadras` | Inventário de `tennis_facilities` |
| `/mercados` | Ranking de `cities` + `market_scores` |
| `/agentes` | Monitoramento de `agent_runs` |

No Next.js 16, a proteção de rotas usa `proxy.ts` (sucessor do `middleware.ts`). Visitantes sem sessão são redirecionados para `/login`. As rotas `/api/ingest/*` usam `Authorization: Bearer <INGEST_API_KEY>`.

## Setup local

1. Copie o exemplo de ambiente:

```bash
cp .env.example .env.local
```

2. Preencha as variáveis. A URL e a chave publicável do projeto **Fast Tennis OS** (`nawzndifhmcezdceqxer`) vêm do dashboard do Supabase. **Não commite** `.env.local` nem qualquer secret.

```bash
SUPABASE_URL=https://nawzndifhmcezdceqxer.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
NEXT_PUBLIC_SUPABASE_URL=        # fallback local se SUPABASE_URL não estiver definido
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
NEXT_PUBLIC_SUPABASE_ANON_KEY=   # fallback legado, opcional se a publishable key existir
SUPABASE_SERVICE_ROLE_KEY=       # somente servidor, rotas de ingestão
INGEST_API_KEY=                  # segredo compartilhado com agentes e scripts
```

3. Instale e rode:

```bash
npm install
npm run dev
```

4. No Supabase Auth, mantenha `http://localhost:3000/auth/callback` (e a URL de produção) na lista de Redirect URLs.

## Banco de dados

O schema PostGIS já está aplicado no projeto Supabase. Os arquivos em [`supabase/migrations/`](supabase/migrations/) espelham esse schema para o repositório permanecer sincronizado.

Tabelas em `public`:

- `cities`
- `tennis_facilities`
- `land_listings`
- `market_scores`
- `agent_runs`
- `score_settings`
- `approved_users`

RLS está ativo. Só contas listadas em `approved_users` leem as tabelas de negócio e podem inserir/atualizar `tennis_facilities`, `land_listings` e `score_settings`. Cada usuário autenticado pode ler apenas a própria linha em `approved_users`.

## Como os dados entram

As tabelas começam vazias. A UI mostra estados vazios com orientação até a ingestão rodar.

1. **Census** popula `cities`.
2. **USTA / OSM / Google Places** populam `tennis_facilities`.
3. **Agentes de busca de terrenos** (Grok Bot) e scripts chamam as rotas abaixo.
4. Um job de scoring grava `market_scores`.
5. Cada execução deve registrar `agent_runs`.

Cadastros manuais de terrenos e quadras também podem ser feitos nas telas **Terrenos** e **Quadras**.

### `POST /api/ingest/listings`

```bash
curl -X POST "$APP_URL/api/ingest/listings" \
  -H "Authorization: Bearer $INGEST_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "listings": [
      {
        "source": "loopnet",
        "source_url": "https://example.com/listing/123",
        "title": "3.2 acre commercial pad",
        "city": "Plano",
        "state_code": "TX",
        "acres": 3.2,
        "monthly_price_usd": 12000,
        "latitude": 33.0198,
        "longitude": -96.6989
      }
    ],
    "run": {
      "agent_name": "dfw-land-scout",
      "run_type": "land_search",
      "region": "DFW",
      "status": "completed",
      "summary": "Lote DFW upserted"
    }
  }'
```

O upsert usa conflito em `source_url`, atualiza `last_seen_at` e grava `location` PostGIS quando latitude/longitude existem. A rota usa `SUPABASE_SERVICE_ROLE_KEY` no servidor.

### `POST /api/ingest/runs`

Cria um run (sem `id`) ou atualiza um run existente (com `id`):

```bash
curl -X POST "$APP_URL/api/ingest/runs" \
  -H "Authorization: Bearer $INGEST_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "agent_name": "census-sync",
    "run_type": "census_sync",
    "region": "US",
    "status": "running"
  }'
```

## Scripts

```bash
npm run lint
npm run build
npm run start
```

## Segurança

- Nunca exponha `SUPABASE_SERVICE_ROLE_KEY` ou `INGEST_API_KEY` no browser.
- A chave publicável / anon é pública por desenho e depende de RLS.
- Contas autenticadas que não estão em `approved_users` são recusadas no login e nas rotas internas.
- Redirects pós-login aceitam apenas caminhos internos.
