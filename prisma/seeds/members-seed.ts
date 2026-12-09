import type { PositionCategory, PrismaClient } from "@prisma/client";

const INITIAL_POSITIONS: ReadonlyArray<{
  code: string;
  name: string;
  category: PositionCategory;
  sortOrder: number;
  showInStructure: boolean;
}> = [
  {
    code: "PEMBINA",
    name: "Pembina",
    category: "PEMBINA",
    sortOrder: 10,
    showInStructure: true,
  },
  {
    code: "KETUA",
    name: "Ketua",
    category: "PENGURUS",
    sortOrder: 20,
    showInStructure: true,
  },
  {
    code: "WAKIL_KETUA",
    name: "Wakil Ketua",
    category: "PENGURUS",
    sortOrder: 30,
    showInStructure: true,
  },
  {
    code: "SEKRETARIS",
    name: "Sekretaris",
    category: "PENGURUS",
    sortOrder: 40,
    showInStructure: true,
  },
  {
    code: "BENDAHARA",
    name: "Bendahara",
    category: "PENGURUS",
    sortOrder: 50,
    showInStructure: true,
  },
  {
    code: "PENGAWAS",
    name: "Pengawas",
    category: "PENGAWAS",
    sortOrder: 60,
    showInStructure: true,
  },
  {
    code: "ANGGOTA",
    name: "Anggota",
    category: "ANGGOTA",
    sortOrder: 70,
    showInStructure: false,
  },
];

export async function syncMemberPositions(prisma: PrismaClient): Promise<void> {
  console.log(`-> Menyinkronkan ${INITIAL_POSITIONS.length} master jabatan awal...`);
  for (const pos of INITIAL_POSITIONS) {
    await prisma.memberPosition.upsert({
      where: { code: pos.code },
      update: {},
      create: {
        code: pos.code,
        name: pos.name,
        category: pos.category,
        sortOrder: pos.sortOrder,
        showInStructure: pos.showInStructure,
        isActive: true,
      },
    });
  }
}

export async function syncMemberNumberSequence(prisma: PrismaClient): Promise<void> {
  const existing = await prisma.numberSequence.findFirst({
    where: { scope: "MEMBER", year: null },
    select: { id: true },
  });
  if (!existing) {
    await prisma.numberSequence.create({
      data: {
        scope: "MEMBER",
        year: null,
        prefix: "ANG-",
        nextValue: BigInt(1),
        padLength: 5,
      },
    });
    console.log("   [BARU] Sekuens nomor anggota (ANG-00001) diinisialisasi.");
  }
}

export async function syncKtaFormatSetting(
  prisma: PrismaClient,
  adminUserId: string
): Promise<void> {
  const existing = await prisma.appSetting.findUnique({
    where: { key: "kta_number_format" },
    select: { id: true },
  });
  if (!existing) {
    await prisma.appSetting.create({
      data: {
        key: "kta_number_format",
        value: {
          template: "{PREFIX}{YYYY}-{SEQ}",
          prefix: "KTA-",
          padLength: 5,
          resetYearly: true,
        },
        description: "Format penomoran KTA otomatis saat nomor KTA dikosongkan",
        updatedBy: adminUserId,
      },
    });
    console.log(
      "   [BARU] Pengaturan format nomor KTA default ({PREFIX}{YYYY}-{SEQ}) diinisialisasi."
    );
  }
}
