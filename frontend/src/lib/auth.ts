import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google") {
        try {
          // Intercambiar el código de Google por nuestro JWT del backend
          const response = await fetch(
            `${process.env.NEXT_PUBLIC_API_URL}/api/auth/google/callback`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                code: account.id_token,
                redirect_uri: `${process.env.NEXTAUTH_URL}/api/auth/callback/google`,
              }),
            }
          );
          if (response.ok) {
            const data = await response.json();
            (user as any).backendToken = data.access_token;
          }
        } catch (error) {
          console.error("Error al conectar con el backend:", error);
        }
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.backendToken = (user as any).backendToken;
      }
      return token;
    },
    async session({ session, token }) {
      session.backendToken = token.backendToken as string;
      return session;
    },
  },
});