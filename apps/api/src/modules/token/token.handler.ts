import type { TokenScope } from "@/constants/token";
import type { TokenService } from "@/modules/token/token.service";
import type { Token } from "@/repositories/table/token.repository";
import type { WithAuth, WithId } from "@/utils/http";

/** Never the hash. */
const toResponse = ({ id, name, scope, createdAt, lastUsedAt }: Token) => ({ id, name, scope, createdAt, lastUsedAt });

export const createTokenHandler = (tokenService: TokenService) => {
  const list = async ({ authContext }: WithAuth) => (await tokenService.list(authContext)).map(toResponse);

  const create = async ({ authContext, body }: WithAuth & { body: { name: string; scope: TokenScope } }) => {
    const { token, secret } = await tokenService.create(authContext, body);
    return { token: toResponse(token), secret };
  };

  const remove = async ({ authContext, params }: WithId) => {
    await tokenService.remove(authContext, params.id);
    return new Response(null, { status: 204 });
  };

  return { list, create, remove };
};

export type TokenHandler = ReturnType<typeof createTokenHandler>;
