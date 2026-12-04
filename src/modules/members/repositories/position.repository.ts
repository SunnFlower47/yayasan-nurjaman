import { db } from "@/lib/db";
import type { UpsertPositionInput } from "../schemas/member-schemas";
import type { MemberPositionItem } from "../types";

export class PositionRepository {
  async listPositions(activeOnly = false): Promise<MemberPositionItem[]> {
    return db.memberPosition.findMany({
      ...(activeOnly ? { where: { isActive: true } } : {}),
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        code: true,
        name: true,
        category: true,
        sortOrder: true,
        showInStructure: true,
        isActive: true,
      },
    });
  }

  async findById(id: string): Promise<MemberPositionItem | null> {
    return db.memberPosition.findUnique({
      where: { id },
      select: {
        id: true,
        code: true,
        name: true,
        category: true,
        sortOrder: true,
        showInStructure: true,
        isActive: true,
      },
    });
  }

  async upsertPosition(input: UpsertPositionInput): Promise<MemberPositionItem> {
    if (input.id) {
      return db.memberPosition.update({
        where: { id: input.id },
        data: {
          code: input.code,
          name: input.name,
          category: input.category,
          sortOrder: input.sortOrder,
          showInStructure: input.showInStructure,
          isActive: input.isActive,
        },
        select: {
          id: true,
          code: true,
          name: true,
          category: true,
          sortOrder: true,
          showInStructure: true,
          isActive: true,
        },
      });
    }

    return db.memberPosition.create({
      data: {
        code: input.code,
        name: input.name,
        category: input.category,
        sortOrder: input.sortOrder,
        showInStructure: input.showInStructure,
        isActive: input.isActive,
      },
      select: {
        id: true,
        code: true,
        name: true,
        category: true,
        sortOrder: true,
        showInStructure: true,
        isActive: true,
      },
    });
  }
}

export const positionRepository = new PositionRepository();
