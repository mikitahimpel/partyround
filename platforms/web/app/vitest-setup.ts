import * as matchers from "@testing-library/jest-dom/matchers";
import type {} from "@testing-library/jest-dom/vitest";
import { expect } from "vitest";

// The package's `jest-dom/vitest` entry extends the `expect` it resolves itself, which under
// vite-plus is not the runner's instance and breaks `rejects.toThrow`.
expect.extend(matchers);
