const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const { signToken, signAccessToken, signRefreshToken, verifyRefreshToken } = require('../utils/jwt');
const { successResponse, errorResponse } = require('../utils/errors');

const prisma = new PrismaClient();

// ─── Helpers ──────────────────────────────────────────────────────────────────

const COOKIE_OPTIONS = {
  httpOnly: true,          // Not accessible via JS
  secure: process.env.NODE_ENV === 'production', // HTTPS only in prod
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
  path: '/',
};

const issueTokens = (res, userId) => {
  const accessToken = signAccessToken({ userId });
  const refreshToken = signRefreshToken({ userId });
  res.cookie('refreshToken', refreshToken, COOKIE_OPTIONS);
  return accessToken;
};

// ─── Controllers ──────────────────────────────────────────────────────────────

/**
 * POST /api/auth/register
 */
const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return errorResponse(res, 'Email already registered', 409);
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });

    const accessToken = issueTokens(res, user.id);

    return successResponse(res, { user, accessToken }, 201, 'User registered successfully');
  } catch (err) {
    console.error('Register error:', err);
    return errorResponse(res, 'Registration failed', 500);
  }
};

/**
 * POST /api/auth/login
 */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return errorResponse(res, 'Invalid email or password', 401);
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return errorResponse(res, 'Invalid email or password', 401);
    }

    const accessToken = issueTokens(res, user.id);

    const { password: _pw, ...safeUser } = user;

    return successResponse(res, { user: safeUser, accessToken }, 200, 'Login successful');
  } catch (err) {
    console.error('Login error:', err);
    return errorResponse(res, 'Login failed', 500);
  }
};

/**
 * POST /api/auth/refresh
 * Uses the HTTP-only cookie to issue a new access token silently.
 */
const refresh = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) {
      return errorResponse(res, 'No refresh token', 401);
    }

    const decoded = verifyRefreshToken(token);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, name: true, email: true, role: true },
    });

    if (!user) {
      return errorResponse(res, 'User not found', 401);
    }

    // Issue a fresh access token (and optionally rotate refresh token)
    const accessToken = issueTokens(res, user.id);

    return successResponse(res, { accessToken, user }, 200, 'Token refreshed');
  } catch (err) {
    console.error('Refresh error:', err);
    res.clearCookie('refreshToken', { path: '/' });
    return errorResponse(res, 'Invalid or expired refresh token', 401);
  }
};

/**
 * POST /api/auth/logout
 * Clears the HTTP-only refresh token cookie.
 */
const logout = (req, res) => {
  res.clearCookie('refreshToken', { path: '/', httpOnly: true, sameSite: 'lax' });
  return successResponse(res, null, 200, 'Logged out');
};

/**
 * GET /api/auth/me
 */
const getMe = async (req, res) => {
  try {
    return successResponse(res, { user: req.user });
  } catch (err) {
    return errorResponse(res, 'Failed to fetch user', 500);
  }
};

module.exports = { register, login, refresh, logout, getMe };
