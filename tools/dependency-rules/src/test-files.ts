const TEST_FILE_SUFFIXES = /\.(test|test-support)\.tsx?$/;
const TEST_FOLDERS = new Set(["testing", "test-support"]);

/** Whether a file, given relative to its package folder, holds tests or their helpers. */
export const isTestFile = (pathInPackage: string): boolean => {
  if (TEST_FILE_SUFFIXES.test(pathInPackage)) {
    return true;
  }
  const folders = pathInPackage.split("/").slice(0, -1);
  return folders.some((folder) => TEST_FOLDERS.has(folder));
};
