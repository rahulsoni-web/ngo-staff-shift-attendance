const { PrismaClient } = require('@prisma/client');

// Reuse a single PrismaClient instance across modules to avoid extra DB connections.
const prisma = new PrismaClient();

module.exports = prisma;
