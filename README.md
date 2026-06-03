# Assistente Pessoal — AuthServer próprio com Zitadel

Projeto pessoal de aprendizado técnico focado em construir e consumir um **AuthServer real** (Zitadel), implementando os fluxos de AuthN e AuthZ do lado de quem **constrói e configura** — não apenas arquiteta.

> **Contexto:** O autor tem expertise em CIAM/IAM como arquiteto. O objetivo aqui é ganhar experiência prática na implementação de protocolos como OAuth 2.0, OIDC e PKCE em uma stack real, de ponta a ponta.

---

## Stack

| Camada | Tecnologia | Versão |
|---|---|---|
| Auth Server | [Zitadel](https://zitadel.com/) (self-hosted, Docker) | v2.54.3 |
| App Web | [Next.js](https://nextjs.org/) (App Router, TypeScript) | 16.2.6 |
| Auth Client Web | [next-auth](https://authjs.dev/) | v5 (beta) |
| Auth Flow | Authorization Code + PKCE | — |
| App Mobile | [React Native](https://reactnative.dev/) + [Expo](https://expo.dev/) | SDK 56 |
| Auth Client Mobile | [expo-auth-session](https://docs.expo.dev/versions/v56.0.0/sdk/auth-session/) | SDK 56 |
| Banco (Zitadel) | PostgreSQL | 16 |
| Infra | Docker Compose | — |

---

## Arquitetura

```
┌─────────────────────────────────────────────────────────────┐
│                        Zitadel v2.54.3                       │
│              Auth Server self-hosted (Docker)                │
│                   http://localhost:8080                      │
│                                                             │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │  Project:   │  │  Client:     │  │  Client:         │  │
│  │  meu-app    │  │  web (PKCE)  │  │  mobile (PKCE)   │  │
│  │  Roles:     │  │  Redirect:   │  │  Redirect:       │  │
│  │  admin/user │  │  localhost   │  │  assistente://   │  │
│  └─────────────┘  └──────────────┘  └──────────────────┘  │
└─────────────────────────────────────────────────────────────┘
           │ OIDC / PKCE                    │ OIDC / PKCE
           ▼                                ▼
┌────────────────────┐          ┌────────────────────────┐
│   Next.js 16       │          │   Expo SDK 56          │
│   App Router       │          │   React Native         │
│   next-auth v5     │          │   expo-auth-session    │
│                    │          │                        │
│  /dashboard        │          │  Tela de login         │
│  /estudos          │          │  Chrome Custom Tabs     │
│  /admin (role)     │          │  SecureStore (tokens)  │
│  /unauthorized     │          │                        │
│  localhost:3000    │          │  Android físico        │
│                    │          │  via Expo Go           │
└────────────────────┘          └────────────────────────┘
```

---

## Estrutura do projeto

```
app-assyst/
├── README.md
├── CLAUDE.md                    # Instruções e contexto para o Claude Code
├── infra/
│   └── docker-compose.yml       # Zitadel + PostgreSQL
├── web/                         # Next.js app
│   ├── src/
│   │   ├── app/
│   │   │   ├── (authenticated)/
│   │   │   │   ├── layout.tsx       # Layout com sidebar e perfil
│   │   │   │   ├── dashboard/       # Painel principal
│   │   │   │   ├── estudos/         # Módulo de estudos
│   │   │   │   └── admin/           # Área restrita (role: admin)
│   │   │   ├── api/auth/[...nextauth]/
│   │   │   ├── unauthorized/
│   │   │   └── page.tsx             # Login
│   │   ├── auth.ts                  # Configuração next-auth + roles
│   │   ├── proxy.ts                 # Auth proxy (Next.js 16)
│   │   ├── lib/
│   │   │   └── auth-helpers.ts      # requireRole()
│   │   └── types/
│   │       └── next-auth.d.ts       # Tipos de sessão com roles
│   └── package.json
└── mobile/                      # Expo app
    ├── App.tsx                   # Fluxo PKCE + telas
    ├── app.json                  # Scheme: assistente://
    └── package.json
```

---

## Pré-requisitos

- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- [Node.js](https://nodejs.org/) (via [nvm](https://github.com/nvm-sh/nvm) recomendado)
- [Expo Go](https://expo.dev/go) instalado no Android (para testes mobile)

---

## Como rodar

### 1. Infra — Zitadel + PostgreSQL

```bash
cd infra
docker compose up -d

# Aguardar ~30s e verificar:
curl http://localhost:8080/debug/healthz
```

Console admin: http://localhost:8080/ui/console
Credenciais iniciais: `zitadel-admin@zitadel.localhost` / `Password1!`

### 2. Web

```bash
cd web
cp .env.local.example .env.local   # preencher as variáveis
npm install
npm run dev
```

Acesse: http://localhost:3000

### 3. Mobile

```bash
cd mobile
# preencher .env.local com CLIENT_ID e IP local
npx expo start
```

Escanear o QR code com o Expo Go no Android (mesma rede Wi-Fi).

---

## Variáveis de ambiente

### `web/.env.local`

```env
AUTH_SECRET="gerar com: openssl rand -base64 32"
AUTH_ZITADEL_ID="client-id-do-console-zitadel"
AUTH_ZITADEL_ISSUER="http://localhost:8080"
```

### `mobile/.env.local`

```env
EXPO_PUBLIC_ZITADEL_CLIENT_ID="client-id-do-client-mobile"
EXPO_PUBLIC_ZITADEL_ISSUER="http://SEU-IP-LOCAL:8080"
# IP local: ipconfig getifaddr en0
```

---

## Configuração do Zitadel

### Client Web
- Tipo: **Web** | Auth Method: **PKCE**
- Redirect URI: `http://localhost:3000/api/auth/callback/zitadel`
- Roles: ativar **"Assert Roles on Authentication"** e **"User roles inside ID Token"**

### Client Mobile
- Tipo: **Native** | Auth Method: **PKCE**
- Redirect URI: `assistente://`

### Roles
Criar no projeto `meu-app` → Roles: `admin`, `user`
Atribuir via: Projects → meu-app → Authorizations

---

## Roadmap

| Fase | Foco | Status |
|---|---|---|
| 1 | Zitadel self-hosted + Next.js + login/logout PKCE | ✅ Concluída |
| 2 | Roles, claims customizados, AuthZ por role | ✅ Concluída |
| 3 | Dashboard pessoal — módulo de Estudos | ✅ Concluída |
| 4 | Mobile com React Native/Expo + mesmo Zitadel | 🔄 Em andamento |
| 5 | Android nativo com AppAuth SDK (comparativo) | A fazer |

---

## Conceitos praticados

- **OAuth 2.0 Authorization Code Flow + PKCE** — sem client secret, seguro para apps públicos
- **OIDC Discovery** — configuração automática via `/.well-known/openid-configuration`
- **Claims customizados** — roles via `urn:zitadel:iam:org:project:roles`
- **AuthZ granular** — proteção de rotas por role no servidor (Server Components)
- **Secure token storage** — cookies HttpOnly (web) vs SecureStore/Keystore (mobile)
- **Custom URL Scheme** — deep linking para redirect PKCE no mobile (`assistente://`)
- **Chrome Custom Tabs** — RFC 8252: nunca WebView embutida para auth flows

---

## Lições aprendidas

- **Zitadel roles** nunca chegam como `roles: [...]` — o formato é `urn:zitadel:iam:org:project:roles: { "admin": { orgId } }`. Extrair com `Object.keys()`.
- **next-auth v5** — o callback `jwt` com `account` só executa **no momento do login**, não em requests subsequentes. Token em cache não se atualiza automaticamente.
- **Tailwind v4 + Next.js 16** em dev mode: usar `@source "../**/*.{ts,tsx}"` no `globals.css`. Scan amplo demais causa delay e browser cacheia CSS vazio.
- **Next.js 16** renomeou `middleware.ts` → `proxy.ts` e o export `middleware` → `proxy`.
- **Mobile vs Web auth:** o maior aprendizado prático é o redirect de volta — enquanto na web é uma URL HTTP simples, no mobile é um custom URL scheme que exige configuração no sistema operacional.

---

## Licença

Projeto pessoal de aprendizado — sem licença formal.
