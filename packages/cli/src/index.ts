import { run } from "./program.js";

// The `keel` binary. All command wiring lives in program.ts so it can be reused
// as a library (see @keel/cli's exports and the create-keel wrapper).
void run();
