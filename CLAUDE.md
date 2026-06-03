# Projeto: App com AuthServer próprio (Zitadel + Next.js + Mobile)

## Contexto do projeto

Projeto pessoal de aprendizado técnico. O objetivo principal é aprender
a construir e consumir um AuthServer real, implementando todo o fluxo de
AuthN e AuthZ do lado do desenvolvedor — não apenas como arquiteto/especificador.

O dono do projeto é Senior IT Engineering Manager com especialidade em CIAM/IAM.
Já conhece os protocolos (OAuth 2.0, OIDC, PKCE, token exchange) do lado de
quem arquiteta e consome. O aprendizado aqui é do lado de quem **constrói e configura**.

Qualquer dúvida de escopo, decisão de arquitetura ou evolução do projeto
deve ser discutida no chat original antes de implementar.

---

## Stack escolhida

| Camada | Tecnologia | Motivo |
|---|---|---|
| AuthServer | Zitadel v2.54.3 (self-hosted, Docker) | Open source, API-first, versão estável com login UI v1 |
| App web | Next.js 16 (App Router, TypeScript) | Ponto de partida antes de evoluir para mobile |
| Auth client web | next-auth v5 (beta) | Suporte nativo a OIDC, integra bem com App Router |
| Auth flow | Authorization Code + PKCE | Obrigatório para apps públicos; sem client secret |
| App mobile | React Native + Expo | Cross-platform, Android físico via Expo Go |
| Auth client mobile | expo-auth-session | Abstração PKCE para Expo |
| Banco (Zitadel) | PostgreSQL 16 (Docker) | Requisito do Zitadel |

## Ambiente de desenvolvimento

- Máquina: MacBook
- Celular pessoal: Android (testes mobile via Expo Go e depois emulador Android Studio)
- Node.js instalado via nvm

## Estrutura de pastas

```
meu-app/
├── CLAUDE.md
├── infra/
│   └── docker-compose.yml       # Zitadel + PostgreSQL
├── web/                         # Next.js app
│   ├── src/
│   │   ├── app/
│   │   │   ├── api/auth/[...nextauth]/route.ts
│   │   │   ├── (authenticated)/
│   │   │   │   ├── layout.tsx
│   │   │   │   ├── dashboard/page.tsx
│   │   │   │   └── admin/page.tsx
│   │   │   ├── unauthorized/page.tsx
│   │   │   └── page.tsx
│   │   ├── auth.ts
│   │   ├── middleware.ts
│   │   ├── lib/
│   │   │   └── auth-helpers.ts
│   │   └── types/
│   │       └── next-auth.d.ts
│   ├── .env.local
│   └── package.json
└── mobile/                      # Expo app (Fase 4+)
    ├── app/
    ├── .env.local
    └── package.json
```

---

## Roadmap completo

| Fase | Foco | Status |
|---|---|---|
| 1 | Zitadel local + Next.js + login/logout com PKCE | ✅ Concluída |
| 2 | Roles, claims customizados, AuthZ por role | ✅ Concluída |
| 3 | Conteúdo do app + home/dashboard pós-login | ✅ Concluída |
| 4 | Mobile com React Native/Expo + mesmo Zitadel | A fazer |
| 5 | Android nativo com AppAuth (comparativo) | A fazer |

---

## Fase 1 — Fundação ✅ Concluída

### Lições aprendidas durante a execução

- A masterkey do Zitadel deve ter exatamente 32 bytes. Gerar com:
  `openssl rand -base64 24 | tr -d '=+/' | cut -c1-32`
- Usar imagem fixada `ghcr.io/zitadel/zitadel:v2.54.3` — versões mais recentes
  apresentam bug no login UI v2 em modo localhost sem TLS
- A pasta da route handler deve ser exatamente `[...nextauth]` com colchetes
- No next-auth v5 o `profile` no callback `jwt` pode vir undefined — buscar
  userinfo diretamente via `/oidc/v1/userinfo` com o access_token

### Infraestrutura (infra/docker-compose.yml)

```yaml
services:
  zitadel:
    image: ghcr.io/zitadel/zitadel:v2.54.3
    command: start-from-init --masterkey "SUA_MASTERKEY_32_CHARS" --tlsMode disabled
    environment:
      ZITADEL_DATABASE_POSTGRES_HOST: db
      ZITADEL_DATABASE_POSTGRES_PORT: 5432
      ZITADEL_DATABASE_POSTGRES_DATABASE: zitadel
      ZITADEL_DATABASE_POSTGRES_USER_USERNAME: zitadel
      ZITADEL_DATABASE_POSTGRES_USER_PASSWORD: zitadel
      ZITADEL_DATABASE_POSTGRES_USER_SSL_MODE: disable
      ZITADEL_DATABASE_POSTGRES_ADMIN_USERNAME: postgres
      ZITADEL_DATABASE_POSTGRES_ADMIN_PASSWORD: postgres
      ZITADEL_DATABASE_POSTGRES_ADMIN_SSL_MODE: disable
      ZITADEL_EXTERNALSECURE: "false"
      ZITADEL_EXTERNALPORT: 8080
      ZITADEL_EXTERNALDOMAIN: localhost
    depends_on:
      db:
        condition: service_healthy
    ports:
      - "8080:8080"

  db:
    image: postgres:16
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      timeout: 5s
      retries: 5
    volumes:
      - zitadel_db:/var/lib/postgresql/data

volumes:
  zitadel_db:
```

### Configuração do Zitadel (feita manualmente no console)

- Console: http://localhost:8080/ui/console
- Credenciais: `zitadel-admin@zitadel.localhost` / `Password1!`
- Projeto criado: `meu-app`
- Application criada dentro do projeto:
  - Nome: `web`
  - Tipo: Web
  - Auth Method: PKCE (sem client secret)
  - Redirect URI: `http://localhost:3000/api/auth/callback/zitadel`
  - Post Logout URI: `http://localhost:3000`

### web/.env.local

```env
AUTH_SECRET="gerado-com-openssl-rand-base64-32"
AUTH_ZITADEL_ID="client-id-copiado-do-console"
AUTH_ZITADEL_ISSUER="http://localhost:8080"
```

### Código da Fase 1

**`src/auth.ts`** — versão corrigida com fetch de userinfo:
```typescript
import NextAuth from "next-auth"
import Zitadel from "next-auth/providers/zitadel"

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Zitadel({
      clientId: process.env.AUTH_ZITADEL_ID!,
      issuer: process.env.AUTH_ZITADEL_ISSUER!,
    }),
  ],
  callbacks: {
    async jwt({ token, account }) {
      if (account) {
        token.accessToken = account.access_token
        token.idToken = account.id_token

        // Buscar userinfo diretamente do Zitadel
        // Necessário pois o profile no callback jwt pode vir undefined no next-auth v5
        const userInfo = await fetch(
          `${process.env.AUTH_ZITADEL_ISSUER}/oidc/v1/userinfo`,
          { headers: { Authorization: `Bearer ${account.access_token}` } }
        ).then((r) => r.json())

        token.name = userInfo.name
        token.email = userInfo.email
        token.picture = userInfo.picture
      }
      return token
    },
    async session({ session, token }) {
      session.accessToken = token.accessToken as string
      session.user.name = token.name as string
      session.user.email = token.email as string
      session.user.image = token.picture as string
      return session
    },
  },
})
```

**`src/app/api/auth/[...nextauth]/route.ts`:**
```typescript
import { handlers } from "@/auth"
export const { GET, POST } = handlers
```

**`src/middleware.ts`:**
```typescript
export { auth as middleware } from "@/auth"

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
}
```

**`src/types/next-auth.d.ts`:**
```typescript
import { DefaultSession } from "next-auth"

declare module "next-auth" {
  interface Session {
    accessToken?: string
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    accessToken?: string
    idToken?: string
  }
}
```

**`src/app/page.tsx`:**
```typescript
import { auth, signIn, signOut } from "@/auth"

export default async function Home() {
  const session = await auth()

  if (!session) {
    return (
      <main>
        <h1>Bem-vindo</h1>
        <form
          action={async () => {
            "use server"
            await signIn("zitadel")
          }}
        >
          <button type="submit">Entrar com Zitadel</button>
        </form>
      </main>
    )
  }

  return (
    <main>
      <h1>Olá, {session.user?.name}</h1>
      <p>{session.user?.email}</p>
      <form
        action={async () => {
          "use server"
          await signOut()
        }}
      >
        <button type="submit">Sair</button>
      </form>
    </main>
  )
}
```

### Checkpoint da Fase 1 ✅

- [x] Zitadel acessível em http://localhost:8080
- [x] Next.js rodando em http://localhost:3000
- [x] Fluxo completo: login → redirect Zitadel → callback → sessão → logout
- [x] Nome e email do usuário visíveis após login

---

## Fase 2 — Autorização por roles

### Objetivo

Implementar AuthZ real: usuários com roles diferentes têm acesso a
recursos diferentes. O Zitadel emite roles no token; o Next.js valida.

### Conceitos envolvidos

- Roles e grants no Zitadel (por projeto e por usuário)
- Actions do Zitadel: JavaScript hooks que enriquecem o JWT com claims customizados
- Validação de roles no middleware e nas Server Actions do Next.js
- Proteção granular: rota `/admin` apenas para role `admin`

### Tarefas

#### No Zitadel (feito manualmente no console)

1. Criar roles no projeto `meu-app`:
   - Console → Projects → meu-app → Roles → Add Role
   - Criar: `admin` e `user`

2. Atribuir role ao usuário:
   - Console → Projects → meu-app → Authorizations → Add
   - Selecionar usuário e atribuir role

3. Criar Action para injetar roles no token:
   - Console → Actions → New Action
   - Nome: `addRolesToToken`
   - Trigger: `Pre Userinfo creation` e `Pre access token creation`

```javascript
function addRolesToToken(ctx, api) {
  const grants = ctx.grants;
  if (!grants) return;

  const roles = grants.reduce((acc, grant) => {
    return acc.concat(grant.roles);
  }, []);

  api.v1.claims.setClaim("roles", roles);
}
```

#### No Next.js (Claude Code executa)

4. Atualizar `src/auth.ts` para capturar roles via userinfo:

```typescript
import NextAuth from "next-auth"
import Zitadel from "next-auth/providers/zitadel"

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Zitadel({
      clientId: process.env.AUTH_ZITADEL_ID!,
      issuer: process.env.AUTH_ZITADEL_ISSUER!,
    }),
  ],
  callbacks: {
    async jwt({ token, account }) {
      if (account) {
        token.accessToken = account.access_token
        token.idToken = account.id_token

        const userInfo = await fetch(
          `${process.env.AUTH_ZITADEL_ISSUER}/oidc/v1/userinfo`,
          { headers: { Authorization: `Bearer ${account.access_token}` } }
        ).then((r) => r.json())

        token.name = userInfo.name
        token.email = userInfo.email
        token.picture = userInfo.picture
        token.roles = userInfo.roles ?? []
      }
      return token
    },
    async session({ session, token }) {
      session.accessToken = token.accessToken as string
      session.user.name = token.name as string
      session.user.email = token.email as string
      session.user.image = token.picture as string
      session.roles = token.roles as string[]
      return session
    },
  },
})
```

5. Atualizar `src/types/next-auth.d.ts`:

```typescript
import { DefaultSession } from "next-auth"

declare module "next-auth" {
  interface Session {
    accessToken?: string
    roles?: string[]
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    accessToken?: string
    idToken?: string
    roles?: string[]
  }
}
```

6. Criar `src/lib/auth-helpers.ts`:

```typescript
import { auth } from "@/auth"
import { redirect } from "next/navigation"

export async function requireRole(role: string) {
  const session = await auth()
  if (!session) redirect("/")
  if (!session.roles?.includes(role)) redirect("/unauthorized")
  return session
}
```

7. Criar `src/app/(authenticated)/admin/page.tsx`:

```typescript
import { requireRole } from "@/lib/auth-helpers"

export default async function AdminPage() {
  const session = await requireRole("admin")

  return (
    <main>
      <h1>Área Admin</h1>
      <p>Logado como: {session.user?.email}</p>
      <p>Roles: {session.roles?.join(", ")}</p>
    </main>
  )
}
```

8. Criar `src/app/unauthorized/page.tsx`:

```typescript
export default function UnauthorizedPage() {
  return (
    <main>
      <h1>Acesso negado</h1>
      <p>Você não tem permissão para acessar esta página.</p>
    </main>
  )
}
```

### Lições aprendidas durante a execução

- O Zitadel **nunca** emite roles como `"roles": [...]` de forma nativa — usa chave namespaced:
  `"urn:zitadel:iam:org:project:roles": { "admin": { "orgId": "orgName" } }`
- O valor de cada role é um objeto `{ orgId: orgName }`, não string — extrair com `Object.keys()`
- Para ativar a emissão nativa de roles (sem Action):
  - Projects → meu-app → General → ativar **"Assert Roles on Authentication"**
  - Projects → meu-app → Application web → Token Settings → ativar **"User roles inside ID Token"**
- O token JWT em cache (cookie) não é atualizado automaticamente — fazer logout + login para
  o callback `jwt` com `account` executar novamente e buscar roles atualizadas
- O callback `jwt` com `account` só executa **no momento do login**, não em requests subsequentes

### Checkpoint da Fase 2 ✅

- [x] Roles `admin` e `user` criadas no Zitadel
- [x] "Assert Roles on Authentication" e "User roles inside ID Token" ativados no projeto
- [x] Token contém claim `urn:zitadel:iam:org:project:roles` após login
- [x] Rota `/admin` acessível apenas para role `admin`
- [x] Rota `/unauthorized` exibida para usuários sem permissão

---

## Fase 3 — Home e conteúdo do app

### Objetivo

Definir o propósito/conteúdo do app e construir o dashboard pós-login.
O escopo de conteúdo será decidido durante o desenvolvimento.

### Importante

Ao iniciar a Fase 3, perguntar ao usuário:
"Qual o conteúdo/propósito do app que vamos construir no dashboard?
Consulte o chat original para decidirmos juntos antes de implementar."

### Tarefas base (independem do conteúdo)

1. Criar layout autenticado `src/app/(authenticated)/layout.tsx`:
   - Header com nome, avatar e botão de logout
   - Sidebar com navegação condicionada por roles
   - Área de conteúdo principal

2. Criar componente de perfil:
   - Nome, email, avatar (`session.user.image`)
   - Roles atribuídas visíveis

3. Criar página de configurações com link para conta no Zitadel:
   - `http://localhost:8080/ui/console`

4. Refinar middleware para separar rotas:
   - Públicas: `/`, `/unauthorized`
   - Autenticadas: tudo dentro de `/(authenticated)`
   - Admin: `/(authenticated)/admin/*`

### Conteúdo implementado

- Propósito: **Assistente Pessoal** — painel modular de vida pessoal
- Módulo ativo: **Estudos** (programação semanal + materiais do curso)
- Módulos planejados: Gastos e Atividade Física (UI mockada, "em breve")
- Dados: mockados em `estudos/page.tsx` — substituir por persistência real na fase futura

### Lições aprendidas durante a execução

- **Tailwind v4 + Next.js 16 em dev mode:** usar `@source "../**/*.{ts,tsx}"` no `globals.css`
  (relativo ao arquivo CSS em `src/app/`). O scan `"../../"` é amplo demais — causa delay no
  primeiro request e o browser cacheia CSS vazio. Sintoma: styles só aparecem após Ctrl+Shift+R.
  Após mudar o `@source`, apagar `.next/` e reiniciar o servidor.
- **Next.js é a versão 16** (não 14 como planejado originalmente) — APIs e convenções podem diferir.
  Ler `node_modules/next/dist/docs/` antes de implementar features novas.
- O dark mode automático via `@media (prefers-color-scheme: dark)` no `globals.css` torna o
  `body` preto quando o sistema está em dark mode — removido para manter tema claro consistente.

### Checkpoint da Fase 3 ✅

- [x] Layout autenticado com sidebar escura e perfil do usuário
- [x] Dashboard com saudação, grade semanal e cards de módulos
- [x] Módulo Estudos com progresso, programação e materiais (dados mockados)
- [x] Navegação condicionada por roles (Admin visível apenas para role `admin`)
- [x] Logout funcionando a partir da sidebar

---

## Fase 4 — Mobile com React Native + Expo

### Objetivo

Implementar o mesmo fluxo OIDC + PKCE no mobile usando Expo.
Usar o mesmo Zitadel com um novo client configurado para Native.
Testar no Android físico via Expo Go.

### Conceitos novos em relação à web

- Custom URL Scheme para redirect URI (`meuapp://callback`)
- `expo-auth-session` gerenciando PKCE nativamente
- Secure storage de tokens via `expo-secure-store`
- Chrome Custom Tabs obrigatório — nunca WebView embutida (RFC 8252)
- `localhost` não funciona no mobile — usar IP da máquina na rede local

### Configurar novo client no Zitadel (feito manualmente)

1. Dentro do projeto `meu-app`, criar nova Application:
   - Nome: `mobile`
   - Tipo: **Native**
   - Auth Method: **PKCE**
   - Redirect URI: `assistente://`  ← scheme definido no app.json
   - Post Logout URI: `assistente://`
2. Copiar o novo Client ID
3. IP local do Mac (já identificado): `192.168.15.6`

Obter IP local do Mac:
```bash
ipconfig getifaddr en0
```

### Projeto Expo criado ✅

- SDK: 56.0.0
- Dependências instaladas: `expo-auth-session`, `expo-crypto`, `expo-secure-store`, `expo-web-browser`
- Scheme configurado em `app.json`: `assistente`

### Configurar scheme no `app.json`

```json
{
  "expo": {
    "name": "Assistente Pessoal",
    "slug": "assistente-pessoal",
    "scheme": "assistente",
    ...
  }
}
```

### Criar `mobile/.env.local`

```env
EXPO_PUBLIC_ZITADEL_CLIENT_ID="client-id-do-client-mobile"
EXPO_PUBLIC_ZITADEL_ISSUER="http://SEU-IP-LOCAL:8080"
EXPO_PUBLIC_REDIRECT_URI="meuapp://callback"
```

### Implementar `mobile/app/index.tsx`

```typescript
import { useEffect, useState } from "react"
import { View, Text, Button, StyleSheet } from "react-native"
import * as AuthSession from "expo-auth-session"
import * as SecureStore from "expo-secure-store"
import * as WebBrowser from "expo-web-browser"

WebBrowser.maybeCompleteAuthSession()

const ISSUER = process.env.EXPO_PUBLIC_ZITADEL_ISSUER!
const CLIENT_ID = process.env.EXPO_PUBLIC_ZITADEL_CLIENT_ID!
const REDIRECT_URI = AuthSession.makeRedirectUri({ scheme: "meuapp" })

export default function App() {
  const [session, setSession] = useState<{ name?: string; email?: string } | null>(null)

  const discovery = AuthSession.useAutoDiscovery(ISSUER)

  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: CLIENT_ID,
      redirectUri: REDIRECT_URI,
      scopes: ["openid", "profile", "email"],
      usePKCE: true,
    },
    discovery
  )

  useEffect(() => {
    if (response?.type === "success") {
      const { code } = response.params
      exchangeCode(code, request!.codeVerifier!)
    }
  }, [response])

  async function exchangeCode(code: string, codeVerifier: string) {
    const tokenResponse = await AuthSession.exchangeCodeAsync(
      {
        clientId: CLIENT_ID,
        redirectUri: REDIRECT_URI,
        code,
        extraParams: { code_verifier: codeVerifier },
      },
      discovery!
    )

    await SecureStore.setItemAsync("accessToken", tokenResponse.accessToken)
    await SecureStore.setItemAsync("idToken", tokenResponse.idToken ?? "")

    const userInfo = await fetch(`${ISSUER}/oidc/v1/userinfo`, {
      headers: { Authorization: `Bearer ${tokenResponse.accessToken}` },
    }).then((r) => r.json())

    setSession({ name: userInfo.name, email: userInfo.email })
  }

  async function logout() {
    await SecureStore.deleteItemAsync("accessToken")
    await SecureStore.deleteItemAsync("idToken")
    setSession(null)
  }

  if (!session) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Bem-vindo</Text>
        <Button title="Entrar com Zitadel" onPress={() => promptAsync()} disabled={!request} />
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Olá, {session.name}</Text>
      <Text>{session.email}</Text>
      <Button title="Sair" onPress={logout} />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  title: { fontSize: 22, fontWeight: "500", marginBottom: 8 },
})
```

### Rodar no Android físico

```bash
cd mobile
npx expo start
```

Escanear o QR code com o app Expo Go instalado no Android.

### Comparativo web vs mobile

| Aspecto | Web (Next.js) | Mobile (Expo) |
|---|---|---|
| Redirect URI | `http://localhost:3000/...` | `meuapp://callback` |
| Browser | Nativo do SO | Chrome Custom Tabs |
| Token storage | Cookie HttpOnly (server) | SecureStore (Keychain/Keystore) |
| Userinfo | Fetch no servidor (Next.js) | Fetch no cliente após token exchange |
| Refresh token | Gerenciado pelo next-auth | Manual com `refreshAsync` |
| Logout | Invalidar sessão server | Apagar tokens do SecureStore |

### Checkpoint da Fase 4

- [ ] Client `mobile` configurado no Zitadel com scheme `meuapp://`
- [ ] App Expo rodando no Android físico via Expo Go
- [ ] Fluxo: botão → Chrome Custom Tabs → Zitadel → callback → token armazenado
- [ ] Nome e email exibidos após login
- [ ] Tokens salvos no SecureStore (não em AsyncStorage)
- [ ] Logout funcionando e limpando o storage

---

## Fase 5 — Android nativo com AppAuth (comparativo)

### Objetivo

Implementar o mesmo fluxo OIDC + PKCE usando AppAuth diretamente
no Android nativo (Kotlin). Comparar com Expo e entender o que cada
camada abstrai.

### Conceitos novos em relação ao Expo

- Discovery manual via `AuthorizationServiceConfiguration.fetchFromIssuer`
- Chrome Custom Tabs explícito via Intent
- Android Keystore para armazenamento seguro de tokens
- App Links com `assetlinks.json` (alternativa ao Custom Scheme)
- `onActivityResult` para receber o callback

### Pré-requisitos (feito manualmente)

- Android Studio instalado no Mac
- JDK 17+
- Projeto Android criado: Empty Activity, Kotlin, API 26+

### Configurar AppAuth no `build.gradle`

```gradle
dependencies {
    implementation "net.openid:appauth:0.11.1"
}
```

### Configurar redirect no `AndroidManifest.xml`

```xml
<activity android:name="net.openid.appauth.RedirectUriReceiverActivity">
  <intent-filter>
    <action android:name="android.intent.action.VIEW"/>
    <category android:name="android.intent.category.DEFAULT"/>
    <category android:name="android.intent.category.BROWSABLE"/>
    <data android:scheme="meuapp" android:host="callback"/>
  </intent-filter>
</activity>
```

### Fluxo AppAuth em Kotlin

```kotlin
private lateinit var authService: AuthorizationService
private val RC_AUTH = 100

fun startAuth() {
    AuthorizationServiceConfiguration.fetchFromIssuer(
        Uri.parse("http://SEU-IP:8080")
    ) { config, ex ->
        if (config == null) return@fetchFromIssuer

        val authRequest = AuthorizationRequest.Builder(
            config,
            CLIENT_ID,
            ResponseTypeValues.CODE,
            Uri.parse("meuapp://callback")
        )
            .setScopes("openid", "profile", "email")
            .build()

        authService = AuthorizationService(this)
        val intent = authService.getAuthorizationRequestIntent(authRequest)
        startActivityForResult(intent, RC_AUTH)
    }
}

override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
    super.onActivityResult(requestCode, resultCode, data)
    if (requestCode == RC_AUTH) {
        val response = AuthorizationResponse.fromIntent(data!!)
        val ex = AuthorizationException.fromIntent(data)

        if (response != null) {
            authService.performTokenRequest(
                response.createTokenExchangeRequest()
            ) { tokenResponse, tokenEx ->
                val accessToken = tokenResponse?.accessToken
                // Buscar userinfo e salvar no Keystore
            }
        }
    }
}
```

### Comparativo Expo vs AppAuth nativo

| Aspecto | Expo (expo-auth-session) | AppAuth nativo (Kotlin) |
|---|---|---|
| PKCE | Automático | Automático |
| Discovery | Automático | Manual (fetchFromIssuer) |
| Chrome Custom Tabs | Abstraído | Explícito via Intent |
| Token storage | expo-secure-store | Android Keystore |
| App Links | Não configurado | Configurável com assetlinks.json |
| Complexidade | Baixa | Alta |
| Controle | Limitado | Total |

### Checkpoint da Fase 5

- [ ] Projeto Android nativo criado no Android Studio
- [ ] AppAuth integrado com PKCE funcionando
- [ ] Chrome Custom Tabs abrindo o Zitadel
- [ ] Token salvo no Keystore nativo
- [ ] Comparativo documentado com diferenças observadas vs Expo

---

## Comandos úteis de operação

```bash
# Subir o Zitadel
cd infra && docker compose up -d

# Parar o Zitadel (mantém dados)
cd infra && docker compose down

# Ver logs do Zitadel
cd infra && docker compose logs zitadel --tail=50

# Resetar tudo (apaga dados)
cd infra && docker compose down -v

# Rodar o app web
cd web && npm run dev

# Rodar o app mobile
cd mobile && npx expo start
```

---

## Notas gerais para o Claude Code

- Verificar o status da fase anterior antes de iniciar a próxima
- Corrigir erros de TypeScript antes de avançar
- Erros de `redirect_uri_mismatch`: verificar Redirect URIs no console do Zitadel
- Erros de CORS no mobile: verificar se o IP local está configurado no Zitadel
- Não modificar estrutura de pastas sem consultar o usuário
- Manter o Zitadel rodando via Docker antes de qualquer teste de auth
- Dúvidas de escopo, produto ou arquitetura: pedir ao usuário para consultar o chat original
- O usuário tem expertise profunda em CIAM/IAM — em dúvidas de protocolo, perguntar diretamente
- Ao iniciar a Fase 3, perguntar ao usuário qual o conteúdo/propósito do dashboard antes de implementar
