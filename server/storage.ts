import { 
  type User, type InsertUser, 
  type Store, type InsertStore,
  type Product, type InsertProduct,
  type Order, type InsertOrder,
  type DriverLocation,
  users, stores, products, orders, driverLocations
} from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByReplitId(replitId: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, data: Partial<InsertUser>): Promise<User>;
  listUsers(): Promise<User[]>;
  updateUserStatus(id: string, status: "active" | "blocked"): Promise<User>;
  getStore(id: string): Promise<Store | undefined>;
  listStores(): Promise<Store[]>;
  createStore(store: InsertStore): Promise<Store>;
  updateStore(id: string, store: Partial<InsertStore>): Promise<Store>;
  listProducts(storeId?: string): Promise<Product[]>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: string, product: Partial<InsertProduct>): Promise<Product>;
  deleteProduct(id: string): Promise<void>;
  listOrders(filters?: { userId?: string; role?: string; storeId?: string }): Promise<Order[]>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrderStatus(id: string, status: string): Promise<Order>;
  getOrder(id: string): Promise<Order | undefined>;
  updateDriverLocation(driverId: string, lat: string, lng: string): Promise<void>;
  getDriverLocation(driverId: string): Promise<DriverLocation | undefined>;
  getDriverForOrder(orderId: string): Promise<DriverLocation | undefined>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [u] = await db.select().from(users).where(eq(users.id, id));
    return u;
  }
  async getUserByEmail(email: string): Promise<User | undefined> {
    const [u] = await db.select().from(users).where(eq(users.email, email));
    return u;
  }
  async getUserByReplitId(replitId: string): Promise<User | undefined> {
    const [u] = await db.select().from(users).where(eq(users.replitId, replitId));
    return u;
  }
  async createUser(data: InsertUser): Promise<User> {
    const [u] = await db.insert(users).values(data).returning();
    return u;
  }
  async updateUser(id: string, data: Partial<InsertUser>): Promise<User> {
    const [u] = await db.update(users).set(data as any).where(eq(users.id, id)).returning();
    if (!u) throw new Error("User not found");
    return u;
  }
  async listUsers(): Promise<User[]> {
    return db.select().from(users).orderBy(desc(users.createdAt));
  }
  async updateUserStatus(id: string, status: "active" | "blocked"): Promise<User> {
    const [u] = await db.update(users).set({ status }).where(eq(users.id, id)).returning();
    if (!u) throw new Error("User not found");
    return u;
  }
  async getStore(id: string): Promise<Store | undefined> {
    const [s] = await db.select().from(stores).where(eq(stores.id, id));
    return s;
  }
  async listStores(): Promise<Store[]> {
    return db.select().from(stores).orderBy(desc(stores.createdAt));
  }
  async createStore(data: InsertStore): Promise<Store> {
    const [s] = await db.insert(stores).values(data).returning();
    return s;
  }
  async updateStore(id: string, data: Partial<InsertStore>): Promise<Store> {
    const [s] = await db.update(stores).set(data as any).where(eq(stores.id, id)).returning();
    if (!s) throw new Error("Store not found");
    return s;
  }
  async listProducts(storeId?: string): Promise<Product[]> {
    if (storeId) return db.select().from(products).where(eq(products.storeId, storeId));
    return db.select().from(products);
  }
  async createProduct(data: InsertProduct): Promise<Product> {
    const [p] = await db.insert(products).values(data).returning();
    return p;
  }
  async updateProduct(id: string, data: Partial<InsertProduct>): Promise<Product> {
    const [p] = await db.update(products).set(data as any).where(eq(products.id, id)).returning();
    if (!p) throw new Error("Product not found");
    return p;
  }
  async deleteProduct(id: string): Promise<void> {
    await db.delete(products).where(eq(products.id, id));
  }
  async listOrders(filters?: { userId?: string; role?: string; storeId?: string }): Promise<Order[]> {
    if (filters?.role === "customer" && filters.userId)
      return db.select().from(orders).where(eq(orders.customerId, filters.userId)).orderBy(desc(orders.createdAt));
    if (filters?.role === "driver" && filters.userId)
      return db.select().from(orders).where(eq(orders.driverId, filters.userId)).orderBy(desc(orders.createdAt));
    if (filters?.storeId)
      return db.select().from(orders).where(eq(orders.storeId, filters.storeId)).orderBy(desc(orders.createdAt));
    return db.select().from(orders).orderBy(desc(orders.createdAt));
  }
  async createOrder(data: InsertOrder): Promise<Order> {
    const [o] = await db.insert(orders).values(data).returning();
    return o;
  }
  async updateOrderStatus(id: string, status: string): Promise<Order> {
    const [o] = await db.update(orders).set({ status } as any).where(eq(orders.id, id)).returning();
    if (!o) throw new Error("Order not found");
    return o;
  }
  async getOrder(id: string): Promise<Order | undefined> {
    const [o] = await db.select().from(orders).where(eq(orders.id, id));
    return o;
  }
  async updateDriverLocation(driverId: string, lat: string, lng: string): Promise<void> {
    await db.insert(driverLocations)
      .values({ driverId, lat, lng, updatedAt: new Date() })
      .onConflictDoUpdate({ target: driverLocations.driverId, set: { lat, lng, updatedAt: new Date() } });
  }
  async getDriverLocation(driverId: string): Promise<DriverLocation | undefined> {
    const [loc] = await db.select().from(driverLocations).where(eq(driverLocations.driverId, driverId));
    return loc;
  }
  async getDriverForOrder(orderId: string): Promise<DriverLocation | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, orderId));
    if (!order?.driverId) return undefined;
    return this.getDriverLocation(order.driverId);
  }
}

export const storage = new DatabaseStorage();
