import Role from '../models/roleModel.js';
import User from '../models/userModel.js';

export const hasPermission = (permission) => {
    return async (req, res, next) => {
        try {
            // If user is not attached to request or has no role, deny access
            if (!req.user || !req.user.role) {
                return res.status(403).json({ message: 'Forbidden: No role assigned' });
            }

            // --- NEW LOGIC ---
            // If the user's role is 'admin', they can do anything. Skip further checks.
            if (req.user.role.name === 'admin') {
                return next();
            }
            // --- END NEW LOGIC ---

            // Check if the user's role has the required permission
            if (req.user.role.permissions && req.user.role.permissions.includes(permission)) {
                next(); // Permission granted
            } else {
                res.status(403).json({ message: `Forbidden: You do not have the required '${permission}' permission.` });
            }
        } catch (error) {
            console.error('Permission check error:', error);
            res.status(500).json({ message: 'Server error during permission check' });
        }
    };
};