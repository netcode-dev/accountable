import type { components } from "./schema";

type Schemas = components["schemas"];

export type Organization = Schemas["Organization"];
export type OrganizationDetail = Schemas["OrganizationDetail"];
export type Contact = Schemas["Contact"];
export type ContactDetail = Schemas["ContactDetail"];
export type Deal = Schemas["Deal"];
export type DealDetail = Schemas["DealDetail"];
export type Activity = Schemas["Activity"];
export type Me = Schemas["Me"];
export type SearchResults = Schemas["SearchResults"];
export type Dashboard = Schemas["Dashboard"];

export type OrganizationInput = Schemas["OrganizationCreate"];
export type ContactInput = Schemas["ContactCreate"];
export type DealInput = Schemas["DealCreate"];
export type ActivityInput = Schemas["ActivityCreate"];
export type ActivityChanges = Schemas["ActivityUpdate"];
export type DealMove = Schemas["DealMove"];

export type Stage = Deal["stage"];
export type Status = Contact["status"];
export type ActivityType = Activity["type"];
export type Resource = "organizations" | "contacts" | "deals" | "activities";
