import { cache } from "react";
import { foundationProfileService } from "./profile.service";

export const getCachedBrandingInfo = cache(
  async (): Promise<{ name: string; logoUrl: string | null }> => {
    return foundationProfileService.getBrandingInfo();
  }
);
