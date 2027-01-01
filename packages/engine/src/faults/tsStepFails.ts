import type { Fault, FaultFacts } from "./types.js";

export const tsStepFailsFault: Fault = {
  id: "ts-step-fails",
  name: "Task sequence step always fails",
  category: "osd",
  difficulty: "hard",
  symptom: "A new task sequence deployment to 'All Unknown Computers' is failing on the 'Join Domain' step. smsts.log shows 'Domain join failed: account lacks rights'.",
  description: "The TS has a variable `_failDomainJoin` set to 'true' in its initial variables, simulating a bad domain join account. The fix is to edit the TS run's variables or re-run with corrected variables.",
  hints: [
    "Open the TS run details in OSD > Task Sequences > Runs.",
    "Look at the variables on the run.",
    "The variable `_failDomainJoin` is forcing the failure. The fix in real SCCM would be to correct the domain join account; here, set the variable to 'false' or delete it.",
  ],
  verify: (facts: FaultFacts): boolean => {
    const runSucceeded = (facts.tsRunSucceeded as boolean) ?? false;
    return runSucceeded;
  },
};