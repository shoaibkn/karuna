import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const locale = v.union(v.literal("en"), v.literal("hi"));

const geoPoint = v.object({ lat: v.number(), lng: v.number() });

const species = v.union(
  v.literal("dog"),
  v.literal("cat"),
  v.literal("cow"),
  v.literal("bird"),
  v.literal("other"),
);

const urgency = v.union(
  v.literal("critical"),
  v.literal("high"),
  v.literal("medium"),
  v.literal("low"),
);

const caseStatus = v.union(
  v.literal("open"),
  v.literal("assigned"),
  v.literal("in_progress"),
  v.literal("rescued"),
  v.literal("closed_unresolved"),
  v.literal("closed_duplicate"),
);

const targetType = v.union(
  v.literal("case"),
  v.literal("post"),
  v.literal("tip"),
  v.literal("animal"),
  v.literal("org"),
  v.literal("user"),
);

export default defineSchema({
  users: defineTable({
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    image: v.optional(v.string()),
    handle: v.optional(v.string()),
    bio: v.optional(v.string()),
    locale: v.optional(locale),
    homeCityId: v.optional(v.id("cities")),
    carePoints: v.optional(v.number()),
    role: v.optional(
      v.union(v.literal("member"), v.literal("moderator"), v.literal("admin")),
    ),
    onboardedAt: v.optional(v.number()),
  })
    .index("by_handle", ["handle"])
    .index("by_email", ["email"])
    .index("by_homeCity", ["homeCityId"]),

  cities: defineTable({
    name: v.string(),
    state: v.string(),
    center: geoPoint,
    bounds: v.object({ ne: geoPoint, sw: geoPoint }),
    ward: v.optional(v.string()),
  }).index("by_name", ["name"]),

  organizations: defineTable({
    name: v.string(),
    slug: v.string(),
    kind: v.union(
      v.literal("ngo"),
      v.literal("shelter"),
      v.literal("clinic"),
      v.literal("collective"),
    ),
    about: v.string(),
    logoId: v.optional(v.id("_storage")),
    contact: v.string(),
    website: v.optional(v.string()),
    cityIds: v.array(v.id("cities")),
    verifiedAt: v.optional(v.number()),
    createdBy: v.id("users"),
  })
    .index("by_slug", ["slug"])
    .index("by_verifiedAt", ["verifiedAt"]),

  orgMembers: defineTable({
    orgId: v.id("organizations"),
    userId: v.id("users"),
    role: v.union(
      v.literal("owner"),
      v.literal("admin"),
      v.literal("responder"),
      v.literal("member"),
    ),
    status: v.union(v.literal("invited"), v.literal("active")),
  })
    .index("by_org", ["orgId"])
    .index("by_user", ["userId"])
    .index("by_org_and_user", ["orgId", "userId"]),

  cases: defineTable({
    title: v.string(),
    description: v.string(),
    species,
    condition: v.union(
      v.literal("injured"),
      v.literal("sick"),
      v.literal("starving"),
      v.literal("abandoned"),
      v.literal("trapped"),
      v.literal("abuse"),
    ),
    urgency,
    photoIds: v.array(v.id("_storage")),
    geo: geoPoint,
    geoFuzzed: geoPoint,
    address: v.string(),
    cityId: v.optional(v.id("cities")),
    landmark: v.optional(v.string()),
    reporterId: v.id("users"),
    anonymous: v.boolean(),
    status: caseStatus,
    assignedOrgId: v.optional(v.id("organizations")),
    assignedUserId: v.optional(v.id("users")),
    animalId: v.optional(v.id("animals")),
    duplicateOf: v.optional(v.id("cases")),
    resolvedAt: v.optional(v.number()),
  })
    .index("by_status_and_urgency", ["status", "urgency"])
    .index("by_reporter", ["reporterId"])
    .index("by_city_and_status", ["cityId", "status"])
    .index("by_assignedOrg", ["assignedOrgId"]),

  caseUpdates: defineTable({
    caseId: v.id("cases"),
    authorId: v.id("users"),
    kind: v.union(
      v.literal("note"),
      v.literal("status_change"),
      v.literal("photo"),
      v.literal("vet_visit"),
      v.literal("expense"),
      v.literal("release"),
      v.literal("adoption"),
    ),
    body: v.optional(v.string()),
    photoIds: v.optional(v.array(v.id("_storage"))),
    statusFrom: v.optional(caseStatus),
    statusTo: v.optional(caseStatus),
  }).index("by_case", ["caseId"]),

  caseCommitments: defineTable({
    caseId: v.id("cases"),
    userId: v.id("users"),
    kind: v.union(
      v.literal("rescue"),
      v.literal("foster"),
      v.literal("transport"),
      v.literal("funding"),
      v.literal("medical"),
      v.literal("feeding"),
    ),
    note: v.optional(v.string()),
    status: v.union(
      v.literal("offered"),
      v.literal("accepted"),
      v.literal("declined"),
      v.literal("fulfilled"),
    ),
  })
    .index("by_case", ["caseId"])
    .index("by_user", ["userId"])
    .index("by_case_and_user", ["caseId", "userId"]),

  animals: defineTable({
    name: v.optional(v.string()),
    species,
    breed: v.optional(v.string()),
    sex: v.union(v.literal("male"), v.literal("female"), v.literal("unknown")),
    approxAgeMonths: v.optional(v.number()),
    size: v.union(v.literal("small"), v.literal("medium"), v.literal("large")),
    photos: v.array(v.id("_storage")),
    description: v.string(),
    sterilized: v.optional(v.boolean()),
    vaccinated: v.optional(v.boolean()),
    medicalNotes: v.optional(v.string()),
    status: v.union(
      v.literal("shelter"),
      v.literal("foster"),
      v.literal("adopted"),
      v.literal("released"),
      v.literal("deceased"),
    ),
    guardianUserId: v.optional(v.id("users")),
    guardianOrgId: v.optional(v.id("organizations")),
    originCaseId: v.optional(v.id("cases")),
  })
    .index("by_status", ["status"])
    .index("by_guardianOrg", ["guardianOrgId"])
    .index("by_guardianUser", ["guardianUserId"]),

  adoptions: defineTable({
    animalId: v.id("animals"),
    applicantId: v.id("users"),
    orgId: v.optional(v.id("organizations")),
    status: v.union(
      v.literal("submitted"),
      v.literal("reviewing"),
      v.literal("home_check"),
      v.literal("approved"),
      v.literal("rejected"),
      v.literal("completed"),
    ),
    answers: v.record(v.string(), v.string()),
    decidedBy: v.optional(v.id("users")),
    decidedAt: v.optional(v.number()),
  })
    .index("by_animal", ["animalId"])
    .index("by_applicant", ["applicantId"])
    .index("by_org_and_status", ["orgId", "status"]),

  tips: defineTable({
    title: v.string(),
    slug: v.string(),
    species,
    category: v.string(),
    bodyMd: v.string(),
    coverId: v.optional(v.id("_storage")),
    authorId: v.id("users"),
    orgId: v.optional(v.id("organizations")),
    vetReviewedAt: v.optional(v.number()),
    locale,
    publishedAt: v.optional(v.number()),
  })
    .index("by_slug", ["slug"])
    .index("by_species_and_category", ["species", "category"])
    .searchIndex("search_body", { searchField: "bodyMd", filterFields: ["species", "locale"] }),

  posts: defineTable({
    authorId: v.id("users"),
    orgId: v.optional(v.id("organizations")),
    kind: v.union(
      v.literal("update"),
      v.literal("story"),
      v.literal("alert"),
      v.literal("thanks"),
    ),
    body: v.string(),
    photoIds: v.optional(v.array(v.id("_storage"))),
    caseId: v.optional(v.id("cases")),
    animalId: v.optional(v.id("animals")),
    cityId: v.optional(v.id("cities")),
    visibility: v.union(v.literal("public"), v.literal("followers")),
  })
    .index("by_author", ["authorId"])
    .index("by_org", ["orgId"])
    .index("by_city", ["cityId"]),

  comments: defineTable({
    targetType,
    targetId: v.string(),
    authorId: v.id("users"),
    body: v.string(),
    parentId: v.optional(v.id("comments")),
  })
    .index("by_target", ["targetType", "targetId"])
    .index("by_author", ["authorId"]),

  reactions: defineTable({
    userId: v.id("users"),
    targetType,
    targetId: v.string(),
    kind: v.union(v.literal("care"), v.literal("helpful"), v.literal("thanks")),
  })
    .index("by_target", ["targetType", "targetId"])
    .index("by_user_and_target", ["userId", "targetType", "targetId"]),

  follows: defineTable({
    followerId: v.id("users"),
    targetType,
    targetId: v.string(),
  })
    .index("by_follower", ["followerId"])
    .index("by_target", ["targetType", "targetId"]),

  alertSubscriptions: defineTable({
    userId: v.id("users"),
    center: geoPoint,
    radiusKm: v.number(),
    species: v.optional(v.array(species)),
    minUrgency: urgency,
    channels: v.object({ push: v.boolean(), email: v.boolean() }),
    active: v.boolean(),
  }).index("by_user", ["userId"]),

  pushTokens: defineTable({
    userId: v.id("users"),
    token: v.string(),
    platform: v.union(v.literal("ios"), v.literal("android")),
    lastSeenAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_token", ["token"]),

  notifications: defineTable({
    userId: v.id("users"),
    kind: v.string(),
    title: v.string(),
    body: v.string(),
    link: v.optional(v.string()),
    readAt: v.optional(v.number()),
  }).index("by_user", ["userId"]),

  contentReports: defineTable({
    targetType,
    targetId: v.string(),
    reporterId: v.id("users"),
    reason: v.string(),
    detail: v.optional(v.string()),
    status: v.union(v.literal("open"), v.literal("actioned"), v.literal("dismissed")),
    handledBy: v.optional(v.id("users")),
  })
    .index("by_status", ["status"])
    .index("by_target", ["targetType", "targetId"]),

  moderationActions: defineTable({
    actorId: v.id("users"),
    action: v.string(),
    targetType,
    targetId: v.string(),
    note: v.optional(v.string()),
  }).index("by_target", ["targetType", "targetId"]),
});
