import "server-only";

import type { GoogleProfile } from "@/lib/auth/google-id-token";
import { prisma } from "@/lib/db/prisma";

// Must match what the Auth.js adapter stores for web sign-ins, so both find the same user.
const GOOGLE_PROVIDER = "google";

export class UserRepository {
  async findByGoogleAccountId(googleAccountId: string) {
    const account = await prisma.account.findUnique({
      where: {
        provider_providerAccountId: {
          provider: GOOGLE_PROVIDER,
          providerAccountId: googleAccountId,
        },
      },
      include: { user: true },
    });

    return account?.user ?? null;
  }

  async createWithGoogleAccount(profile: GoogleProfile) {
    return prisma.user.create({
      data: {
        name: profile.name,
        email: profile.email,
        image: profile.image,
        accounts: {
          create: {
            type: "oidc",
            provider: GOOGLE_PROVIDER,
            providerAccountId: profile.googleAccountId,
          },
        },
      },
    });
  }
}

export const userRepository = new UserRepository();
