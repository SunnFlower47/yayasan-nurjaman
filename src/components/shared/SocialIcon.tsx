import React from "react";
import { Globe } from "lucide-react";

const PLATFORM_ICON_MAP: Record<string, { src: string; alt: string }> = {
  facebook: {
    src: "/icon/facebook/facebook-new-2019-seeklogo-2.svg",
    alt: "Ikon Facebook",
  },
  fb: {
    src: "/icon/facebook/facebook-new-2019-seeklogo-2.svg",
    alt: "Ikon Facebook",
  },
  instagram: {
    src: "/icon/instagaram/instagram-new-2016-seeklogo.png",
    alt: "Ikon Instagram",
  },
  ig: {
    src: "/icon/instagaram/instagram-new-2016-seeklogo.png",
    alt: "Ikon Instagram",
  },
  tiktok: {
    src: "/icon/tiktok/tiktok-seeklogo.png",
    alt: "Ikon TikTok",
  },
  whatsapp: {
    src: "/icon/whatsapp/whatsapp-icon-seeklogo.svg",
    alt: "Ikon WhatsApp",
  },
  wa: {
    src: "/icon/whatsapp/whatsapp-icon-seeklogo.svg",
    alt: "Ikon WhatsApp",
  },
  youtube: {
    src: "/icon/youtube/youtube-2017-icon-seeklogo-3.svg",
    alt: "Ikon YouTube",
  },
  yt: {
    src: "/icon/youtube/youtube-2017-icon-seeklogo-3.svg",
    alt: "Ikon YouTube",
  },
};

export function SocialIcon({ platform }: { platform: string }) {
  const key = platform.trim().toLowerCase();
  const asset = PLATFORM_ICON_MAP[key];

  if (asset) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={asset.src} alt={asset.alt} className="h-5 w-5 shrink-0 object-contain" />
    );
  }

  return (
    <Globe
      className="h-4 w-4 shrink-0 text-muted-foreground"
      strokeWidth={1.75}
      aria-hidden="true"
    />
  );
}
