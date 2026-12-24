export interface CollectionMember {
  deviceId?: number;
  userId?: number;
}

export function evaluateDirectRules(
  existing: CollectionMember[],
  directDeviceIds: number[],
  directUserIds: number[],
): CollectionMember[] {
  const result = [...existing];

  for (const deviceId of directDeviceIds) {
    if (!result.some((m) => m.deviceId === deviceId)) {
      result.push({ deviceId });
    }
  }

  for (const userId of directUserIds) {
    if (!result.some((m) => m.userId === userId)) {
      result.push({ userId });
    }
  }

  return result;
}