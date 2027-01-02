import "server-only";

import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth, { type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";

import { NATIVE_GOOGLE_PROVIDER_ID } from "@/lib/auth/provider-ids";
import { prisma } from "@/lib/db/prisma";
import { signInWithGoogleIdToken } from "@/lib/services/native-google-sign-in-service";

const authConfig: NextAuthConfig = {
  // Stores users and their linked Google accounts in Postgres.
  adapter: PrismaAdapter(prisma),

  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET
    }),
    // For the Android app: Google blocks its web sign-in page inside embedded web views.
    Credentials({
      id: NATIVE_GOOGLE_PROVIDER_ID,
      name: "Google (Android app)",
      credentials: { idToken: {} },
      authorize: signInWithGoogleIdToken
    })
  ],

  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60
  },

  callbacks:{
    signIn: async ({ user, account, profile }) => {
      if (account?.provider === "google" || account?.provider === NATIVE_GOOGLE_PROVIDER_ID) {
        return true;
      }
      return false;
    },
    jwt: async ({ token, user }) => {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    session: async ({ session, token }) => {
      if (token && session.user) {
        session.user.id = token.id as string;
      }
      return session;
    },
    redirect: async ({ url, baseUrl }) => {
      if (url.startsWith("/") && !url.startsWith("//")) {
        return `${baseUrl}${url}`;
      }
      return baseUrl;
    }
  },

  // TODO: set AUTH_SECRET in .env. Auth.js refuses to run in production without it.
  secret: process.env.AUTH_SECRET
};

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig);
