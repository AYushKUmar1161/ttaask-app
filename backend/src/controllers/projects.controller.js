const { PrismaClient } = require('@prisma/client');
const { successResponse, errorResponse } = require('../utils/errors');

const prisma = new PrismaClient();

// Fields to select for public user info (never expose password)
const userSelect = { id: true, name: true, email: true, role: true };

/**
 * GET /api/projects
 * List all projects the authenticated user belongs to
 */
const listProjects = async (req, res) => {
  try {
    const memberships = await prisma.projectMember.findMany({
      where: { userId: req.user.id },
      include: {
        project: {
          include: {
            owner: { select: userSelect },
            _count: { select: { tasks: true, members: true } },
          },
        },
      },
    });

    const projects = memberships.map((m) => ({
      ...m.project,
      myRole: m.role,
    }));

    return successResponse(res, { projects });
  } catch (err) {
    console.error('listProjects error:', err);
    return errorResponse(res, 'Failed to fetch projects', 500);
  }
};

/**
 * POST /api/projects
 * Create a new project; requester becomes ADMIN member
 */
const createProject = async (req, res) => {
  try {
    const { name, description } = req.body;

    const project = await prisma.project.create({
      data: {
        name,
        description,
        ownerId: req.user.id,
        members: {
          create: {
            userId: req.user.id,
            role: 'ADMIN',
          },
        },
      },
      include: {
        owner: { select: userSelect },
        members: { include: { user: { select: userSelect } } },
      },
    });

    return successResponse(res, { project }, 201, 'Project created successfully');
  } catch (err) {
    console.error('createProject error:', err);
    return errorResponse(res, 'Failed to create project', 500);
  }
};

/**
 * GET /api/projects/:id
 * Get project details + members (must be a member)
 */
const getProject = async (req, res) => {
  try {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id },
      include: {
        owner: { select: userSelect },
        members: {
          include: { user: { select: userSelect } },
          orderBy: { createdAt: 'asc' },
        },
        _count: { select: { tasks: true } },
      },
    });

    if (!project) {
      return errorResponse(res, 'Project not found', 404);
    }

    // Attach caller's role
    const myMembership = project.members.find((m) => m.userId === req.user.id);
    if (!myMembership) {
      return errorResponse(res, 'Access denied', 403);
    }

    return successResponse(res, { project: { ...project, myRole: myMembership.role } });
  } catch (err) {
    console.error('getProject error:', err);
    return errorResponse(res, 'Failed to fetch project', 500);
  }
};

/**
 * PATCH /api/projects/:id  (project ADMIN only — checked by middleware)
 */
const updateProject = async (req, res) => {
  try {
    const { name, description } = req.body;

    const project = await prisma.project.update({
      where: { id: req.params.id },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
      },
      include: { owner: { select: userSelect } },
    });

    return successResponse(res, { project }, 200, 'Project updated');
  } catch (err) {
    console.error('updateProject error:', err);
    return errorResponse(res, 'Failed to update project', 500);
  }
};

/**
 * DELETE /api/projects/:id  (project ADMIN only)
 */
const deleteProject = async (req, res) => {
  try {
    await prisma.project.delete({ where: { id: req.params.id } });
    return successResponse(res, null, 200, 'Project deleted');
  } catch (err) {
    console.error('deleteProject error:', err);
    return errorResponse(res, 'Failed to delete project', 500);
  }
};

/**
 * POST /api/projects/:id/members  (project ADMIN only)
 */
const addMember = async (req, res) => {
  try {
    const { userId, role } = req.body;
    const projectId = req.params.id;

    // Verify user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: userSelect,
    });
    if (!user) return errorResponse(res, 'User not found', 404);

    // Check if already a member
    const existing = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } },
    });
    if (existing) return errorResponse(res, 'User is already a member', 409);

    const member = await prisma.projectMember.create({
      data: { projectId, userId, role: role || 'MEMBER' },
      include: { user: { select: userSelect } },
    });

    return successResponse(res, { member }, 201, 'Member added');
  } catch (err) {
    console.error('addMember error:', err);
    return errorResponse(res, 'Failed to add member', 500);
  }
};

/**
 * DELETE /api/projects/:id/members/:userId  (project ADMIN only)
 */
const removeMember = async (req, res) => {
  try {
    const projectId = req.params.id;
    const { userId } = req.params;

    // Prevent removing the project owner
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (project.ownerId === userId) {
      return errorResponse(res, 'Cannot remove project owner', 400);
    }

    await prisma.projectMember.delete({
      where: { projectId_userId: { projectId, userId } },
    });

    return successResponse(res, null, 200, 'Member removed');
  } catch (err) {
    console.error('removeMember error:', err);
    return errorResponse(res, 'Failed to remove member', 500);
  }
};

module.exports = {
  listProjects,
  createProject,
  getProject,
  updateProject,
  deleteProject,
  addMember,
  removeMember,
};
