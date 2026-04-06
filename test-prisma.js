const { PrismaClient } = require('@prisma/client');
try {
  const prisma = new PrismaClient({
    datasourceUrl: process.env.DATABASE_URL
  });
  console.log("Success with datasourceUrl");
} catch (e) {
  console.log(e.message);
}

try {
  const prisma2 = new PrismaClient({
     datasources: { db: { url: process.env.DATABASE_URL } }
  });
  console.log("Success with datasources");
} catch (e) {
  console.log(e.message);
}
