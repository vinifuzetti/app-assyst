import { useEffect, useState } from "react"
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native"
import * as AuthSession from "expo-auth-session"
import * as SecureStore from "expo-secure-store"
import * as WebBrowser from "expo-web-browser"
import { StatusBar } from "expo-status-bar"

// Necessário para fechar o browser após o callback no Android
WebBrowser.maybeCompleteAuthSession()

const ISSUER = process.env.EXPO_PUBLIC_ZITADEL_ISSUER!
const CLIENT_ID = process.env.EXPO_PUBLIC_ZITADEL_CLIENT_ID!

// Gera a URI de redirect baseada no scheme "assistente" definido no app.json
const REDIRECT_URI = AuthSession.makeRedirectUri({ scheme: "assistente" })

type UserSession = {
  name: string
  email: string
  roles: string[]
}

export default function App() {
  const [session, setSession] = useState<UserSession | null>(null)
  const [loading, setLoading] = useState(true)

  // Busca o discovery document do Zitadel automaticamente via /.well-known/openid-configuration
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

  // Ao iniciar, verifica se já há tokens salvos no SecureStore
  useEffect(() => {
    async function restoreSession() {
      try {
        const accessToken = await SecureStore.getItemAsync("accessToken")
        if (accessToken) {
          const userInfo = await fetchUserInfo(accessToken)
          if (userInfo) setSession(userInfo)
        }
      } catch {
        // Token expirado ou inválido — ignora e exige novo login
      } finally {
        setLoading(false)
      }
    }
    restoreSession()
  }, [])

  // Processa a resposta do browser após o redirect de volta ao app
  useEffect(() => {
    if (response?.type === "success") {
      const { code } = response.params
      exchangeCode(code, request!.codeVerifier!)
    } else if (response?.type === "error") {
      console.error("Erro na autenticação:", response.error)
      setLoading(false)
    }
  }, [response])

  async function exchangeCode(code: string, codeVerifier: string) {
    setLoading(true)
    try {
      const tokenResponse = await AuthSession.exchangeCodeAsync(
        {
          clientId: CLIENT_ID,
          redirectUri: REDIRECT_URI,
          code,
          extraParams: { code_verifier: codeVerifier },
        },
        discovery!
      )

      // Persiste tokens no SecureStore (Keychain iOS / Keystore Android)
      await SecureStore.setItemAsync("accessToken", tokenResponse.accessToken)
      if (tokenResponse.idToken) {
        await SecureStore.setItemAsync("idToken", tokenResponse.idToken)
      }

      const userInfo = await fetchUserInfo(tokenResponse.accessToken)
      if (userInfo) setSession(userInfo)
    } catch (err) {
      console.error("Erro ao trocar código por token:", err)
    } finally {
      setLoading(false)
    }
  }

  async function fetchUserInfo(accessToken: string): Promise<UserSession | null> {
    const res = await fetch(`${ISSUER}/oidc/v1/userinfo`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    if (!res.ok) return null
    const data = await res.json()

    // Extrai roles do formato namespaced do Zitadel
    const rolesRaw = data["urn:zitadel:iam:org:project:roles"] ?? {}
    const roles = Object.keys(rolesRaw)

    return {
      name: data.name ?? data.preferred_username ?? "Usuário",
      email: data.email ?? "",
      roles,
    }
  }

  async function logout() {
    await SecureStore.deleteItemAsync("accessToken")
    await SecureStore.deleteItemAsync("idToken")
    setSession(null)
  }

  // --- Telas ---

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    )
  }

  if (!session) {
    return (
      <View style={styles.centered}>
        <StatusBar style="dark" />
        <Text style={styles.emoji}>🤖</Text>
        <Text style={styles.title}>Assistente Pessoal</Text>
        <Text style={styles.subtitle}>Faça login para continuar</Text>

        <TouchableOpacity
          style={[styles.button, !request && styles.buttonDisabled]}
          onPress={() => {
            setLoading(true)
            promptAsync()
          }}
          disabled={!request}
        >
          <Text style={styles.buttonText}>Entrar com Zitadel</Text>
        </TouchableOpacity>

        <Text style={styles.hint}>Redirect URI: {REDIRECT_URI}</Text>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {session.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
          </Text>
        </View>
        <View style={styles.headerInfo}>
          <Text style={styles.headerName}>{session.name}</Text>
          <Text style={styles.headerEmail}>{session.email}</Text>
        </View>
      </View>

      {/* Conteúdo */}
      <View style={styles.content}>
        <Text style={styles.sectionLabel}>MÓDULOS</Text>

        <View style={styles.card}>
          <Text style={styles.cardEmoji}>📚</Text>
          <View style={styles.cardInfo}>
            <Text style={styles.cardTitle}>Estudos</Text>
            <Text style={styles.cardSub}>Programação semanal e materiais</Text>
          </View>
          <Text style={styles.cardArrow}>›</Text>
        </View>

        <View style={[styles.card, styles.cardDisabled]}>
          <Text style={styles.cardEmoji}>💰</Text>
          <View style={styles.cardInfo}>
            <Text style={[styles.cardTitle, styles.cardTitleDisabled]}>Gastos</Text>
            <Text style={styles.cardSub}>Em breve</Text>
          </View>
        </View>

        <View style={[styles.card, styles.cardDisabled]}>
          <Text style={styles.cardEmoji}>🏃</Text>
          <View style={styles.cardInfo}>
            <Text style={[styles.cardTitle, styles.cardTitleDisabled]}>Atividade Física</Text>
            <Text style={styles.cardSub}>Em breve</Text>
          </View>
        </View>

        {session.roles.length > 0 && (
          <Text style={styles.roles}>Roles: {session.roles.join(", ")}</Text>
        )}
      </View>

      {/* Logout */}
      <TouchableOpacity style={styles.logoutButton} onPress={logout}>
        <Text style={styles.logoutText}>Sair</Text>
      </TouchableOpacity>
    </View>
  )
}

const INDIGO = "#4F46E5"
const SLATE = "#1E293B"

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },

  // Login
  emoji: { fontSize: 56, marginBottom: 16 },
  title: { fontSize: 22, fontWeight: "600", color: SLATE, marginBottom: 8 },
  subtitle: { fontSize: 14, color: "#64748B", marginBottom: 40 },
  button: {
    backgroundColor: INDIGO,
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
    width: "100%",
    alignItems: "center",
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: "#fff", fontWeight: "600", fontSize: 15 },
  hint: { marginTop: 24, fontSize: 11, color: "#94A3B8", textAlign: "center" },

  // Header
  header: {
    backgroundColor: SLATE,
    paddingTop: 60,
    paddingBottom: 24,
    paddingHorizontal: 24,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: INDIGO,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  headerInfo: { flex: 1 },
  headerName: { color: "#fff", fontWeight: "600", fontSize: 16 },
  headerEmail: { color: "#94A3B8", fontSize: 12, marginTop: 2 },

  // Content
  content: { flex: 1, padding: 24 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#94A3B8",
    letterSpacing: 1,
    marginBottom: 12,
    marginTop: 8,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardDisabled: { opacity: 0.45 },
  cardEmoji: { fontSize: 24 },
  cardInfo: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: "600", color: SLATE },
  cardTitleDisabled: { color: "#94A3B8" },
  cardSub: { fontSize: 12, color: "#64748B", marginTop: 2 },
  cardArrow: { fontSize: 20, color: "#CBD5E1" },
  roles: { fontSize: 12, color: "#94A3B8", marginTop: 8 },

  // Logout
  logoutButton: {
    margin: 24,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    backgroundColor: "#fff",
  },
  logoutText: { color: "#64748B", fontWeight: "500", fontSize: 15 },
})
