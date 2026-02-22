import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, decimal, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  password: text("password").notNull(),
  role: text("role").notNull().default("customer"),
  status: text("status").notNull().default("active"),
  avatar: text("avatar"),
  storeId: varchar("store_id"),
  replitId: text("replit_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const stores = pgTable("stores", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en"),
  category: text("category").notNull(),
  address: text("address"),
  lat: decimal("lat", { precision: 12, scale: 8 }),
  lng: decimal("lng", { precision: 12, scale: 8 }),
  rating: decimal("rating", { precision: 3, scale: 2 }).default("4.5"),
  deliveryTime: text("delivery_time").default("30-45"),
  deliveryFee: decimal("delivery_fee", { precision: 10, scale: 2 }).default("5"),
  isOpen: boolean("is_open").default(true),
  ownerId: varchar("owner_id").references(() => users.id),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const products = pgTable("products", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en"),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  description: text("description"),
  category: text("category"),
  storeId: varchar("store_id").references(() => stores.id, { onDelete: "cascade" }),
  available: boolean("available").default(true),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const orders = pgTable("orders", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  customerId: varchar("customer_id").references(() => users.id),
  storeId: varchar("store_id").references(() => stores.id),
  storeName: text("store_name"),
  total: decimal("total", { precision: 10, scale: 2 }).notNull(),
  status: text("status").notNull().default("pending"),
  address: text("address"),
  note: text("note"),
  driverId: varchar("driver_id").references(() => users.id),
  items: jsonb("items"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const driverLocations = pgTable("driver_locations", {
  driverId: varchar("driver_id")
    .primaryKey()
    .references(() => users.id),
  lat: decimal("lat", { precision: 12, scale: 8 }).notNull(),
  lng: decimal("lng", { precision: 12, scale: 8 }).notNull(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true, createdAt: true, status: true,
}).extend({
  phone: z.string().optional(),
  role: z.enum(["customer", "store", "driver", "admin"]).default("customer"),
});

export const insertStoreSchema = createInsertSchema(stores).omit({ id: true, createdAt: true });
export const insertProductSchema = createInsertSchema(products).omit({ id: true, createdAt: true });
export const insertOrderSchema = createInsertSchema(orders).omit({ id: true, createdAt: true });

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Store = typeof stores.$inferSelect;
export type InsertStore = z.infer<typeof insertStoreSchema>;
export type Product = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type DriverLocation = typeof driverLocations.$inferSelect;
