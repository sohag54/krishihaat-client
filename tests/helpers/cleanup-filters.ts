import { ObjectId } from "mongodb";

/**
 * Builds strictly scoped MongoDB delete filters using a `$or` filter combining
 * captured test user IDs and exact unique test emails.
 * Never returns an unfiltered `{}` query.
 */
export function buildScopedCleanupFilters(userIds: string[], emails: string[]) {
  const cleanIds = userIds.map((id) => id.trim()).filter(Boolean);
  const cleanEmails = emails.map((e) => e.toLowerCase().trim()).filter(Boolean);

  if (cleanIds.length === 0 && cleanEmails.length === 0) {
    throw new Error("Refusing unfiltered cleanup: no test user IDs or emails provided.");
  }

  const objectIds = cleanIds
    .filter((id) => ObjectId.isValid(id))
    .map((id) => new ObjectId(id));
  const idVariants: Array<string | ObjectId> = [...cleanIds, ...objectIds];

  const orClauses: Array<Record<string, unknown>> = [];
  if (objectIds.length > 0) {
    orClauses.push({ _id: { $in: objectIds } });
  }
  if (cleanEmails.length > 0) {
    orClauses.push({ email: { $in: cleanEmails } });
  }

  const usersFilter = orClauses.length === 1 ? orClauses[0] : { $or: orClauses };

  return {
    usersFilter,
    authChildFilter:
      idVariants.length > 0 ? { userId: { $in: idVariants } } : null,
    verificationFilter:
      cleanEmails.length > 0 ? { identifier: { $in: cleanEmails } } : null,
  };
}
