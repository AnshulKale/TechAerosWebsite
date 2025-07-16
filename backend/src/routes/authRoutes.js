import express from 'express';
import passport from 'passport';
import { registerUser, loginUser, refresh, googleAuthSuccess, googleAuthFailure } from '../controllers/authController.js';

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/refresh', refresh);

// Google OAuth routes
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

router.get(
  '/google/callback',
  passport.authenticate('google', {
    session: false,
    failureRedirect: '/api/auth/google/failure',
  }),
  googleAuthSuccess
);

router.get('/google/failure', googleAuthFailure);

export { router as authRoutes };
