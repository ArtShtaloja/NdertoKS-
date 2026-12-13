import { describe, expect, it, vi } from "vitest";
import { EventBus } from "./EventBus.js";

describe("EventBus", () => {
  it("always returns the same instance (Singleton)", () => {
    expect(EventBus.getInstance()).toBe(EventBus.getInstance());
  });

  it("gives a published event to the handlers of its type only", async () => {
    const bus = EventBus.getInstance();
    const onSubmitted = vi.fn();
    const onApproved = vi.fn();
    bus.subscribe("PhaseSubmitted", onSubmitted);
    bus.subscribe("PhaseApproved", onApproved);

    await bus.publish({ type: "PhaseSubmitted", phaseId: 1, projectId: 7 });

    expect(onSubmitted).toHaveBeenCalledWith({ type: "PhaseSubmitted", phaseId: 1, projectId: 7 });
    expect(onApproved).not.toHaveBeenCalled();
  });

  it("keeps going when a handler fails, and never throws", async () => {
    const bus = EventBus.getInstance();
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const afterFailure = vi.fn();
    bus.subscribe("CorrectionRequested", () => {
      throw new Error("handler broke");
    });
    bus.subscribe("CorrectionRequested", afterFailure);

    await expect(
      bus.publish({ type: "CorrectionRequested", phaseId: 2, projectId: 7, comment: "Fix the wall" }),
    ).resolves.toBeUndefined();

    expect(afterFailure).toHaveBeenCalledOnce();
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
});
