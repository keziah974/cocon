/** Erreur applicative typée : le message est destiné à l'utilisateur, jamais un détail interne. */
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const Errors = {
  badRequest: (message = 'Requête invalide', details?: unknown) =>
    new AppError(400, 'BAD_REQUEST', message, details),
  unauthorized: (message = 'Authentification requise') => new AppError(401, 'UNAUTHORIZED', message),
  forbidden: (message = 'Accès refusé') => new AppError(403, 'FORBIDDEN', message),
  notFound: (message = 'Ressource introuvable') => new AppError(404, 'NOT_FOUND', message),
  conflict: (message: string) => new AppError(409, 'CONFLICT', message),
  unsupportedMedia: (message: string) => new AppError(415, 'UNSUPPORTED_MEDIA', message),
  badGateway: (message: string) => new AppError(502, 'BAD_GATEWAY', message),
};
