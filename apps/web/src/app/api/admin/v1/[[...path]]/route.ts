import { handleAdminRequest } from '@/server/admin/admin-door';
import { ADMIN_ENDPOINTS } from '@/server/admin/endpoints';

/**
 * The admin API, for the server of the admin panel and nobody else (docs/engineering/admin-api.md).
 * One route for all of it, so nothing under this path can be reached past the door.
 */
const handle = (request: Request) => handleAdminRequest(request, ADMIN_ENDPOINTS);

export {
  handle as DELETE,
  handle as GET,
  handle as HEAD,
  handle as OPTIONS,
  handle as PATCH,
  handle as POST,
  handle as PUT,
};
