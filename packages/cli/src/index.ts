import { run } from "./program.js";

// The `lockstep` binary. All command wiring lives in program.ts so it can be reused
// as a library (see @lockstep/cli's exports and the create-lockstep wrapper).
void run();
