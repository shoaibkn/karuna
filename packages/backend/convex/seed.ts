import { v } from "convex/values";

import { internalMutation } from "./_generated/server";
import { indexCase } from "./lib/caseIndex";
import { fuzzGeo } from "@karuna/shared";

const CITIES = [
  { name: "Bengaluru", state: "Karnataka", lat: 12.9716, lng: 77.5946 },
  { name: "Mumbai", state: "Maharashtra", lat: 19.076, lng: 72.8777 },
];

const CASE_TEMPLATES = [
  {
    title: "Injured street dog near the market",
    description:
      "Limping badly on the front left leg, appears to have been hit by a vehicle. Friendly but scared, will let you approach with food.",
    species: "dog",
    condition: "injured",
    urgency: "critical",
    landmark: "Behind the vegetable market",
  },
  {
    title: "Kitten stuck in a drain",
    description:
      "Small kitten wedged in a storm drain, crying for the last few hours. Too deep to reach by hand.",
    species: "cat",
    condition: "trapped",
    urgency: "critical",
    landmark: "Storm drain at the corner of 5th cross",
  },
  {
    title: "Malnourished cow tied near the highway",
    description:
      "Skin and bones, no water in sight, tied with a short rope in the sun. Owner not present.",
    species: "cow",
    condition: "starving",
    urgency: "high",
    landmark: "Service road, opposite the petrol pump",
  },
  {
    title: "Injured pigeon on the footpath",
    description:
      "Wing looks broken, cannot fly. Sitting still on the pavement. Needs a rescue box and a vet.",
    species: "bird",
    condition: "injured",
    urgency: "medium",
    landmark: "Near the bus stop",
  },
  {
    title: "Mother dog with newborn puppies under a car",
    description:
      "Litter of four newborns under a parked car. Mother is nervous. Needs a safe space and food for the mother.",
    species: "dog",
    condition: "abandoned",
    urgency: "high",
    landmark: "Residential lane, under a white car",
  },
  {
    title: "Old dog with a skin infection",
    description:
      "Patchy fur, open sores on the back, very thin. Has been in the area a while, needs treatment.",
    species: "dog",
    condition: "sick",
    urgency: "medium",
    landmark: "Temple steps",
  },
  {
    title: "Cat with a wounded paw",
    description:
      "Deep cut on the front paw, bleeding slightly. Hiding under a parked two-wheeler.",
    species: "cat",
    condition: "injured",
    urgency: "high",
    landmark: "Outside the tea stall",
  },
  {
    title: "Abandoned puppy in a cardboard box",
    description:
      "Someone left a puppy in a box on the roadside. Looks around four weeks old, dehydrated.",
    species: "dog",
    condition: "abandoned",
    urgency: "critical",
    landmark: "Bus shelter",
  },
];

/**
 * Dev fixtures so the map is never empty while the UI is being built.
 * Run with: npx convex run seed:run
 */
export const run = internalMutation({
  args: { casesPerCity: v.optional(v.number()), reset: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    const perCity = args.casesPerCity ?? 6;

    if (args.reset) {
      const existing = await ctx.db.query("cases").collect();
      for (const row of existing) await ctx.db.delete(row._id);
      const existingCities = await ctx.db.query("cities").collect();
      for (const row of existingCities) await ctx.db.delete(row._id);
    }

    const seededUsers = await ctx.db.query("users").collect();
    let reporter = seededUsers[0];
    if (reporter === undefined) {
      const reporterId = await ctx.db.insert("users", {
        name: "Karuna Seed Volunteer",
        handle: "karuna-seed",
        locale: "en",
        carePoints: 0,
        role: "admin",
      });
      reporter = (await ctx.db.get(reporterId))!;
    }

    let created = 0;
    const now = Date.now();

    for (const city of CITIES) {
      const existingCity = await ctx.db
        .query("cities")
        .withIndex("by_name", (q) => q.eq("name", city.name))
        .unique();

      const cityId =
        existingCity?._id ??
        (await ctx.db.insert("cities", {
          name: city.name,
          state: city.state,
          center: { lat: city.lat, lng: city.lng },
          bounds: {
            ne: { lat: city.lat + 0.25, lng: city.lng + 0.25 },
            sw: { lat: city.lat - 0.25, lng: city.lng - 0.25 },
          },
        }));

      for (let i = 0; i < perCity; i++) {
        const template = CASE_TEMPLATES[(i + city.name.length) % CASE_TEMPLATES.length]!;

        // Spread points a few km around the city centre.
        const jitterLat = (Math.sin(i * 2.3 + city.lat) * 0.05);
        const jitterLng = (Math.cos(i * 1.7 + city.lng) * 0.05);
        const geo = { lat: city.lat + jitterLat, lng: city.lng + jitterLng };

        const caseId = await ctx.db.insert("cases", {
          title: template.title,
          description: template.description,
          species: template.species as "dog" | "cat" | "cow" | "bird" | "other",
          condition: template.condition as
            | "injured"
            | "sick"
            | "starving"
            | "abandoned"
            | "trapped"
            | "abuse",
          urgency: template.urgency as "critical" | "high" | "medium" | "low",
          photoIds: [],
          geo,
          geoFuzzed: fuzzGeo(geo),
          address: `${city.name}, ${city.state}`,
          landmark: template.landmark,
          cityId,
          reporterId: reporter._id,
          anonymous: false,
          status: i % 3 === 0 ? "in_progress" : "open",
        });

        const doc = await ctx.db.get(caseId);
        if (doc !== null) await indexCase(ctx, doc);
        created++;
      }
    }

    return { created, at: now };
  },
});
