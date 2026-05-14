/**
 * Seed script — creates 2 users, 1 project, and 5 tasks
 * Run: npm run seed
 */
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Clean existing seed data
  await prisma.task.deleteMany();
  await prisma.projectMember.deleteMany();
  await prisma.project.deleteMany();
  await prisma.user.deleteMany({
    where: { email: { in: ['admin@demo.com', 'member@demo.com'] } },
  });

  // Create users
  const adminPassword = await bcrypt.hash('admin123', 12);
  const memberPassword = await bcrypt.hash('member123', 12);

  const admin = await prisma.user.create({
    data: {
      name: 'Alice Admin',
      email: 'admin@demo.com',
      password: adminPassword,
      role: 'ADMIN',
    },
  });

  const member = await prisma.user.create({
    data: {
      name: 'Bob Member',
      email: 'member@demo.com',
      password: memberPassword,
      role: 'MEMBER',
    },
  });

  console.log('✅ Users created:', admin.email, member.email);

  // Create project
  const project = await prisma.project.create({
    data: {
      name: 'Launch Website Redesign',
      description: 'Complete overhaul of the company website with new branding and features.',
      ownerId: admin.id,
      members: {
        create: [
          { userId: admin.id, role: 'ADMIN' },
          { userId: member.id, role: 'MEMBER' },
        ],
      },
    },
  });

  console.log('✅ Project created:', project.name);

  // Create tasks
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const nextWeek = new Date(now);
  nextWeek.setDate(nextWeek.getDate() + 7);
  const nextMonth = new Date(now);
  nextMonth.setDate(nextMonth.getDate() + 30);

  const tasks = await Promise.all([
    prisma.task.create({
      data: {
        title: 'Design system setup',
        description: 'Set up design tokens, colors, and typography in Figma.',
        status: 'DONE',
        priority: 'HIGH',
        projectId: project.id,
        assigneeId: admin.id,
        createdById: admin.id,
        dueDate: yesterday,
      },
    }),
    prisma.task.create({
      data: {
        title: 'Build navigation component',
        description: 'Create responsive navbar with mobile hamburger menu.',
        status: 'IN_REVIEW',
        priority: 'MEDIUM',
        projectId: project.id,
        assigneeId: member.id,
        createdById: admin.id,
        dueDate: nextWeek,
      },
    }),
    prisma.task.create({
      data: {
        title: 'Implement authentication flow',
        description: 'JWT-based login and registration with protected routes.',
        status: 'IN_PROGRESS',
        priority: 'URGENT',
        projectId: project.id,
        assigneeId: admin.id,
        createdById: admin.id,
        dueDate: yesterday, // Overdue
      },
    }),
    prisma.task.create({
      data: {
        title: 'Write unit tests',
        description: 'Add Jest tests for all API controllers.',
        status: 'TODO',
        priority: 'LOW',
        projectId: project.id,
        assigneeId: member.id,
        createdById: admin.id,
        dueDate: nextMonth,
      },
    }),
    prisma.task.create({
      data: {
        title: 'SEO optimization',
        description: 'Add meta tags, structured data, and sitemap.xml.',
        status: 'TODO',
        priority: 'MEDIUM',
        projectId: project.id,
        assigneeId: null,
        createdById: admin.id,
        dueDate: nextMonth,
      },
    }),
  ]);

  console.log(`✅ ${tasks.length} tasks created`);
  console.log('\n🎉 Seed complete!');
  console.log('\nDemo credentials:');
  console.log('  Admin → admin@demo.com / admin123');
  console.log('  Member → member@demo.com / member123');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
