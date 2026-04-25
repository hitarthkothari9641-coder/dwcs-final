import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const DYNASTIES = [
  { name: 'Roman Empire', house: 'A', dynastySymbol: 'account_balance', hiddenAgenda: 'Control at least 2 alliances simultaneously' },
  { name: 'Mughal Dynasty', house: 'A', dynastySymbol: 'mosque', hiddenAgenda: 'Ensure one specific dynasty never reaches final' },
  { name: 'Byzantine Empire', house: 'A', dynastySymbol: 'church', hiddenAgenda: 'Be part of every major decision round' },
  { name: 'Ottoman Sultanate', house: 'A', dynastySymbol: 'stars', hiddenAgenda: 'Betray at least one alliance at a critical moment' },
  { name: 'Han Dynasty', house: 'B', dynastySymbol: 'temple_buddhist', hiddenAgenda: 'Ensure no single ruler is declared' },
  { name: 'Mongol Khanate', house: 'B', dynastySymbol: 'military_tech', hiddenAgenda: 'Secretly support the weakest team to top 2' },
  { name: 'Persian Achaemenids', house: 'B', dynastySymbol: 'globe_asia', hiddenAgenda: 'Survive till final without strongest influence score' },
  { name: 'Maurya Empire', house: 'B', dynastySymbol: 'spa', hiddenAgenda: 'Manipulate a team into self-destruction' },
  { name: 'British Empire', house: 'C', dynastySymbol: 'castle', hiddenAgenda: 'Control at least 2 alliances simultaneously' },
  { name: 'French Kingdom', house: 'C', dynastySymbol: 'diamond', hiddenAgenda: 'Be part of every major decision round' },
  { name: 'Spanish Armada', house: 'C', dynastySymbol: 'sailing', hiddenAgenda: 'Betray at least one alliance' },
  { name: 'Holy Roman Empire', house: 'C', dynastySymbol: 'shield', hiddenAgenda: 'Ensure no single ruler is declared' },
  { name: 'Aztec Civilization', house: 'D', dynastySymbol: 'sunny', hiddenAgenda: 'Secretly support the weakest team to top 2' },
  { name: 'Inca Empire', house: 'D', dynastySymbol: 'landscape', hiddenAgenda: 'Survive till final without strongest influence score' },
  { name: 'Egyptian Pharaohs', house: 'D', dynastySymbol: 'architecture', hiddenAgenda: 'Manipulate a team into self-destruction' },
  { name: 'Greek City-States', house: 'D', dynastySymbol: 'school', hiddenAgenda: 'Control at least 2 alliances simultaneously' },
  { name: 'Viking Norsemen', house: 'A', dynastySymbol: 'waves', hiddenAgenda: 'Betray at least one alliance at a critical moment' },
  { name: 'Samurai Shogunate', house: 'B', dynastySymbol: 'sports_martial_arts', hiddenAgenda: 'Ensure no single ruler is declared' },
  { name: 'Zulu Kingdom', house: 'C', dynastySymbol: 'diversity_3', hiddenAgenda: 'Secretly support the weakest team to top 2' },
  { name: 'Maori Confederation', house: 'D', dynastySymbol: 'forest', hiddenAgenda: 'Survive till final without strongest influence score' },
] as const;

async function main() {
  console.log('🌱 Seeding Dynasty Wars database...');

  // Create admin user
  const adminHash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'admin123', 10);
  await prisma.user.upsert({
    where: { email: 'admin@dwcs.live' },
    create: { name: 'Game Master', email: 'admin@dwcs.live', passwordHash: adminHash, role: 'ADMIN' },
    update: { passwordHash: adminHash },
  });

  // Create judges
  const judgeCredentials = [
    { name: 'Judge Alpha', email: 'judge1@dwcs.live' },
    { name: 'Judge Beta', email: 'judge2@dwcs.live' },
    { name: 'Judge Gamma', email: 'judge3@dwcs.live' },
  ];

  for (const j of judgeCredentials) {
    const hash = await bcrypt.hash('judge123', 10);
    await prisma.user.upsert({
      where: { email: j.email },
      create: { ...j, passwordHash: hash, role: 'JUDGE' },
      update: { passwordHash: hash },
    });
  }

  // Create 20 teams
  for (const d of DYNASTIES) {
    await prisma.team.upsert({
      where: { name: d.name },
      create: {
        name: d.name,
        house: d.house,
        dynastySymbol: d.dynastySymbol,
        hiddenAgenda: d.hiddenAgenda,
        influence: Math.floor(Math.random() * 30),
      },
      update: {},
    });
  }

  // Initialize game state
  await prisma.gameState.upsert({
    where: { id: 'global' },
    create: { id: 'global', currentRound: 1, gamePhase: 'SETUP', displayMode: 'LEADERBOARD' },
    update: {},
  });

  console.log('\n✅ Seed complete!');
  console.log('👑 Admin:  admin@dwcs.live / admin123');
  console.log('⚖️  Judge1: judge1@dwcs.live / judge123');
  console.log('⚖️  Judge2: judge2@dwcs.live / judge123');
  console.log('⚖️  Judge3: judge3@dwcs.live / judge123');
  console.log(`🏰 Created ${DYNASTIES.length} dynasties across 4 houses\n`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
