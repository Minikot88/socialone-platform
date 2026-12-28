export function legalRobots(
  status: string,
  sectionCount: number,
): string | undefined {
  return status === "success" && sectionCount > 0 ? undefined : "noindex";
}
