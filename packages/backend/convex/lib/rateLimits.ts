import { RateLimiter } from "@convex-dev/rate-limiter";

import { components } from "../_generated/api";

export const rateLimiter = new RateLimiter(components.rateLimiter, {
  caseReport: { kind: "token bucket", rate: 5, period: 60 * 60 * 1000, capacity: 5 },
  caseUpdate: { kind: "token bucket", rate: 30, period: 60 * 60 * 1000, capacity: 10 },
  commitmentCreate: { kind: "token bucket", rate: 20, period: 60 * 60 * 1000, capacity: 10 },
  postCreate: { kind: "token bucket", rate: 10, period: 60 * 60 * 1000, capacity: 5 },
  commentCreate: { kind: "token bucket", rate: 30, period: 60 * 60 * 1000, capacity: 15 },
  contentReport: { kind: "token bucket", rate: 10, period: 60 * 60 * 1000, capacity: 5 },
});
