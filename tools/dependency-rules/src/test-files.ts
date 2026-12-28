const TEST_FILE_SUFFIXES = /\.(test|test-support)\.tsx?$/;
// A package's top-level `scripts/` runs at build time on the developer's machine (generating
// tokens.css, say), never inside the package's consumers, so it is held to the test-file rules.
const TEST_FOLDERS = new Set(["testing", "test-support"]);
const BUILD_SCRIPTS_FOLDER = "scripts";

/** Whether a file, given relative to its package folder, holds tests, their helpers or a
 * build script. */
export const isTestFile = (pathInPackage: string): boolean => {
  if (TEST_FILE_SUFFIXES.test(pathInPackage)) {
    return true;
  }
  if (pathInPackage.split("/")[0] === BUILD_SCRIPTS_FOLDER) {
    return true;
  }
  const folders = pathInPackage.split("/").slice(0, -1);
  return folders.some((folder) => TEST_FOLDERS.has(folder));
};
