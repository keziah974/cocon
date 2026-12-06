import type { UserDto } from '@cocon/shared';
import type { UserRow } from '../../db/schema';
import type { AuthUser } from '../../plugins/request-context';

export function toAuthUser(row: UserRow): AuthUser {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    onboardingDone: row.onboardingDone,
    createdAt: row.createdAt,
  };
}

/** Ne renvoie que les champs publics : jamais le hash ni les compteurs de sécurité. */
export function toUserDto(user: AuthUser): UserDto {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    onboardingDone: user.onboardingDone,
    createdAt: user.createdAt.toISOString(),
  };
}
