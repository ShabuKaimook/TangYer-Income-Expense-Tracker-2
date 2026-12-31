import type { TokenScope } from "@/constants/token";
import type { TokenRepository } from "@/repositories/table/token.repository";
import type { UserRepository } from "@/repositories/table/user.repository";
import type { AuthContext } from "@/utils/auth-context";
import { AppError, notFound } from "@/utils/errors";

type Needs = {
  tokenRepository: TokenRepository;
  userRepository: UserRepository;
  /** Someone who may not sign in any more cannot use an old token either. */
  isAllowed: (email: string) => boolean;
};

const hashOf = (secret: string) => new Bun.CryptoHasher("sha256").update(secret).digest("hex");

/** 32 random bytes, so nobody can guess one, and a plain hash is enough to keep it safe. */
const createSecret = (scope: TokenScope) =>
  `tangyer_${scope}_${Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url")}`;

export const createTokenService = ({ tokenRepository, userRepository, isAllowed }: Needs) => {
  const list = ({ userId }: AuthContext) => tokenRepository.list(userId);

  /** The secret is returned once. Only its hash is saved. */
  const create = async (authContext: AuthContext, values: { name: string; scope: TokenScope }) => {
    const { userId } = authContext;
    const name = values.name.trim();
    if (!name) throw new AppError("invalid", "The name is required");
    const secret = createSecret(values.scope);
    const token = await tokenRepository.create({ userId, name, scope: values.scope, tokenHash: hashOf(secret) });
    return { token, secret };
  };

  const remove = async (authContext: AuthContext, id: string) => {
    const { userId } = authContext;
    if (!(await tokenRepository.remove(userId, id))) throw notFound("Token");
  };

  /** Who has this token, or null when it is wrong, removed, or made for something else. */
  const findOwner = async (secret: string, scope: TokenScope): Promise<AuthContext | null> => {
    const token = await tokenRepository.findByHash(hashOf(secret));
    if (!token || token.scope !== scope) return null;
    const user = await userRepository.find(token.userId);
    if (!user || !isAllowed(user.email)) return null;
    await tokenRepository.setLastUsed(user.id, token.id, new Date());
    return { userId: user.id, name: user.name, email: user.email };
  };

  return { list, create, remove, findOwner };
};

export type TokenService = ReturnType<typeof createTokenService>;
