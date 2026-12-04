import { PrismaClient } from "@prisma/client";

export async function syncFoundationProfile(
  prisma: PrismaClient,
  adminUserId: string
): Promise<void> {
  console.log("-> Menyinkronkan profil yayasan (singleton id=1)...");
  const existing = await prisma.foundationProfile.findUnique({
    where: { id: 1 },
  });

  if (!existing) {
    await prisma.foundationProfile.create({
      data: {
        id: 1,
        name: "Yayasan Nurjaman Bongas Purwakarta",
        shortName: "Yayasan Nurjaman",
        tagline: "[Belum Diisi — Slogan Resmi Yayasan]",
        description:
          "[Belum Diisi — Deskripsi resmi profil Yayasan Nurjaman Bongas Purwakarta]",
        history: "[Belum Diisi — Sejarah pendirian yayasan]",
        vision: "[Belum Diisi — Pernyataan visi jangka panjang yayasan]",
        address:
          "Kp. Bongas, Desa Cibatu, Kec. Cibatu, Kabupaten Purwakarta, Jawa Barat 41182",
        mapUrl: null,
        phone: "[Belum Diisi — Telepon Resmi]",
        email: "info@yayasannurjaman.org",
        deedNo: "[Belum Diisi — Nomor Akta Notaris]",
        deedDate: null,
        decreeNo: "[Belum Diisi — Nomor SK Kemenkumham]",
        decreeDate: null,
        letterheadNote: "[Belum Diisi — Catatan Kop Surat]",
        version: 1,
        updatedBy: adminUserId,
      },
    });
    console.log("   [BARU] Profil default yayasan berhasil dibuat.");
  } else {
    console.log("   [LEWATI] Profil yayasan sudah ada.");
  }
}

export async function syncDefaultMissions(prisma: PrismaClient): Promise<void> {
  const count = await prisma.foundationMission.count();
  if (count === 0) {
    await prisma.foundationMission.createMany({
      data: [
        {
          text: "[Belum Diisi — Misi 1: Pendidikan & Keagamaan]",
          sortOrder: 1,
          isActive: true,
        },
        {
          text: "[Belum Diisi — Misi 2: Sosial & Pemberdayaan Masyarakat]",
          sortOrder: 2,
          isActive: true,
        },
      ],
    });
    console.log("   [BARU] Misi bawaan yayasan berhasil dibuat.");
  }
}

export async function syncDefaultSocialLinks(prisma: PrismaClient): Promise<void> {
  const count = await prisma.foundationSocialLink.count();
  if (count === 0) {
    await prisma.foundationSocialLink.createMany({
      data: [
        {
          platform: "Facebook",
          url: "https://facebook.com/yayasannurjaman",
          sortOrder: 1,
          isActive: true,
        },
        {
          platform: "Instagram",
          url: "https://instagram.com/yayasannurjaman",
          sortOrder: 2,
          isActive: true,
        },
      ],
    });
    console.log("   [BARU] Tautan media sosial bawaan berhasil dibuat.");
  }
}
