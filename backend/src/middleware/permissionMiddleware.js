/**
 * Permission middleware — checks that the authenticated user holds a specific permission.
 *
 * Supports both the legacy single `role` field and the new multi-role `roles` array.
 * After running the migration endpoint (POST /api/admin/migrate-roles) every user
 * will have a populated `roles` array and the legacy `role` field becomes unused.
 *
 * Admin shortcut: any role named 'admin' anywhere in the user's roles bypasses
 * every permission check — admins can do everything.
 */
export const hasPermission = (permission) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(403).json({ message: 'Forbidden: Not authenticated.' });
      }

      // Collect all populated role objects from both fields.
      // roles[] is the new field; role is the legacy single-role field.
      const allRoles = [
        ...(Array.isArray(req.user.roles) ? req.user.roles : []),
        ...(req.user.role ? [req.user.role] : []),
      ].filter(Boolean);

      if (allRoles.length === 0) {
        return res.status(403).json({ message: 'Forbidden: No role assigned.' });
      }

      // Admin bypass — any role named 'admin' grants full access.
      if (allRoles.some(r => r.name === 'admin')) {
        return next();
      }

      // Check if at least one role carries the required permission.
      const granted = allRoles.some(
        r => Array.isArray(r.permissions) && r.permissions.includes(permission)
      );

      if (granted) {
        return next();
      }

      return res.status(403).json({
        message: `Forbidden: You do not have the '${permission}' permission.`,
      });
    } catch (error) {
      console.error('[permissionMiddleware] Error:', error);
      return res.status(500).json({ message: 'Server error during permission check.' });
    }
  };
};
