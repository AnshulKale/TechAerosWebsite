import asyncHandler from 'express-async-handler';
import User from '../models/userModel.js';

// This is a middleware generator. You pass it the permission you need,
// and it returns a middleware function that checks for that permission.
const hasPermission = (requiredPermission) => {
  return asyncHandler(async (req, res, next) => {
    // We assume the 'protect' middleware has already run and attached the user.
    if (!req.user || !req.user.role) {
      res.status(403);
      throw new Error('Not authorized, no role found');
    }

    // req.user.role is now a populated Role object from our auth middleware
    if (req.user.role.permissions.includes(requiredPermission)) {
      next(); // User has the permission, proceed.
    } else {
      res.status(403);
      throw new Error(`Not authorized, requires permission: ${requiredPermission}`);
    }
  });
};

export { hasPermission };