/**
 * Modela (parcialmente) `GET /wordpress/sites` (backend/src/wordpress/
 * wordpress.service.ts, método `findAll`, releído en M4). El backend
 * también devuelve `url`, `username`, `lastConnection`, `lastSync`,
 * `createdAt`, `updatedAt` -- no modelados aquí porque Inicio solo necesita
 * identificar el sitio y mostrar su nombre.
 */
export interface WordpressSite {
  id: string;
  name: string;
  status: string;
}
