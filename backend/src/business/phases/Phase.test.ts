import { describe, expect, it } from "vitest";
import { InvalidTransitionError } from "./InvalidTransitionError.js";
import { Phase } from "./Phase.js";
import { PhaseStatus } from "./PhaseStatus.js";

const data = { id: 1, projectId: 7, name: "Themelet", order: 1, plannedStart: "2026-12-01", plannedEnd: "2026-12-20" };
const phaseIn = (status: PhaseStatus) => new Phase(data, status);

type Action = "start" | "submit" | "approve" | "requestCorrection";
const { NOT_STARTED, IN_PROGRESS, AWAITING_APPROVAL, CORRECTION_REQUESTED, APPROVED } = PhaseStatus;

// The table from DDD §1.2 T: the state each action leads to, or null when the action is refused.
const transitions: Record<PhaseStatus, Record<Action, PhaseStatus | null>> = {
  [NOT_STARTED]: { start: IN_PROGRESS, submit: null, approve: null, requestCorrection: null },
  [IN_PROGRESS]: { start: null, submit: AWAITING_APPROVAL, approve: null, requestCorrection: null },
  [AWAITING_APPROVAL]: { start: null, submit: null, approve: APPROVED, requestCorrection: CORRECTION_REQUESTED },
  [CORRECTION_REQUESTED]: { start: null, submit: AWAITING_APPROVAL, approve: null, requestCorrection: null },
  [APPROVED]: { start: null, submit: null, approve: null, requestCorrection: null },
};

describe("Phase transitions (DDD §1.2 T)", () => {
  for (const [from, row] of Object.entries(transitions) as [PhaseStatus, Record<Action, PhaseStatus | null>][]) {
    for (const [action, to] of Object.entries(row) as [Action, PhaseStatus | null][]) {
      it(`${action} from ${from} → ${to ?? "refused"}`, () => {
        const phase = phaseIn(from);
        if (to) {
          phase[action]();
          expect(phase.getStatus()).toBe(to);
        } else {
          expect(() => phase[action]()).toThrow(InvalidTransitionError);
          expect(phase.getStatus()).toBe(from);
        }
      });
    }
  }
});

describe("Phase reports", () => {
  it("allows reports only while the work is going on", () => {
    expect(phaseIn(NOT_STARTED).canAddReport()).toBe(false);
    expect(phaseIn(IN_PROGRESS).canAddReport()).toBe(true);
    expect(phaseIn(AWAITING_APPROVAL).canAddReport()).toBe(false);
    expect(phaseIn(CORRECTION_REQUESTED).canAddReport()).toBe(true);
    expect(phaseIn(APPROVED).canAddReport()).toBe(false);
  });
});

describe("Phase from the database", () => {
  it("refuses a status text it does not know", () => {
    expect(() => new Phase(data, "FINISHED")).toThrow("Unknown phase status");
  });

  it("follows the whole correction loop", () => {
    const phase = phaseIn(NOT_STARTED);
    phase.start();
    phase.submit();
    phase.requestCorrection();
    phase.submit();
    phase.approve();
    expect(phase.getStatus()).toBe(APPROVED);
  });
});

describe("Phase as JSON", () => {
  it("sends the status as text, not the state object", () => {
    const phase = phaseIn(NOT_STARTED);
    phase.start();
    expect(JSON.parse(JSON.stringify(phase))).toEqual({ ...data, status: IN_PROGRESS });
  });
});
