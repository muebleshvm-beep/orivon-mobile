/**
 * Modela `GET /organizations/:id` (backend/src/organizations/mappers/
 * organization.mapper.ts, releído en M4). Solo se tipan los campos que
 * Inicio realmente consume (`name`) -- el backend además devuelve `slug`,
 * `email`, `phone`, `website`, `logo`, `status`, `createdAt`, `updatedAt`,
 * no modelados aquí a propósito porque nada de M4 los usa.
 */
export interface Organization {
  id: string;
  name: string;
}
