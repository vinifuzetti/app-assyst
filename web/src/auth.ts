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

        // Formato 1: Action injetando claim simples → { roles: ["admin"] }
        // Formato 2: nativo Zitadel → { "urn:zitadel:iam:org:project:roles": { "admin": {...} } }
        const rolesNative = userInfo["urn:zitadel:iam:org:project:roles"]
        if (userInfo.roles) {
          token.roles = Array.isArray(userInfo.roles) ? userInfo.roles : Object.keys(userInfo.roles)
        } else if (rolesNative) {
          token.roles = Object.keys(rolesNative)
        } else {
          token.roles = []
        }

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