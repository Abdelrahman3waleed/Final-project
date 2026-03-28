import express, { NextFunction, Request, Response } from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type Role = "admin" | "customer";
type OrderStatus = "pending" | "shipped" | "complete";

interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  phone?: string;
}

interface Category {
  id: string;
  name: string;
  slug: string;
  image: string;
  description: string;
  parentId: string | null;
}

interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  images: string[];
  stockCount: number;
  colors: string[];
  sizes: string[];
  price: number;
  featured: boolean;
}

interface CartItem {
  productId: string;
  quantity: number;
}

interface Order {
  id: string;
  userId: string;
  items: CartItem[];
  total: number;
  status: OrderStatus;
  shippingAddress: string;
  createdAt: string;
}

type AuthRequest = Request & { user?: User };

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-key";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  const outerwearCategoryId = crypto.randomUUID();
  const topsCategoryId = crypto.randomUUID();
  const pantsCategoryId = crypto.randomUUID();

  const categories: Category[] = [
    {
      id: outerwearCategoryId,
      name: "Outerwear",
      slug: "outerwear",
      image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?q=80&w=1200&auto=format&fit=crop",
      description: "Jackets and layers for all seasons.",
      parentId: null,
    },
    {
      id: topsCategoryId,
      name: "Tops",
      slug: "tops",
      image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=1200&auto=format&fit=crop",
      description: "Premium shirts, tees, and knitwear.",
      parentId: null,
    },
    {
      id: pantsCategoryId,
      name: "Pants",
      slug: "pants",
      image: "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?q=80&w=1200&auto=format&fit=crop",
      description: "Tailored and casual bottoms for every look.",
      parentId: null,
    },
  ];

  const products: Product[] = [
    {
      id: crypto.randomUUID(),
      name: "Premium Denim Jacket",
      slug: "premium-denim-jacket",
      description: "A durable denim jacket with timeless fit.",
      categoryId: outerwearCategoryId,
      images: [
        "https://images.unsplash.com/photo-1551537482-f2075a1d41f2?q=80&w=1000&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1521223890158-f9f7c3d5d504?q=80&w=1000&auto=format&fit=crop",
      ],
      stockCount: 20,
      colors: ["blue", "black"],
      sizes: ["S", "M", "L", "XL"],
      price: 120,
      featured: true,
    },
    {
      id: crypto.randomUUID(),
      name: "Minimal Cotton Overshirt",
      slug: "minimal-cotton-overshirt",
      description: "Lightweight overshirt in crisp cotton for smart casual styling.",
      categoryId: topsCategoryId,
      images: [
        "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?q=80&w=1000&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?q=80&w=1000&auto=format&fit=crop",
      ],
      stockCount: 35,
      colors: ["white", "olive", "charcoal"],
      sizes: ["S", "M", "L", "XL"],
      price: 74,
      featured: true,
    },
    {
      id: crypto.randomUUID(),
      name: "Relaxed Fit Linen Shirt",
      slug: "relaxed-fit-linen-shirt",
      description: "Breathable linen shirt tailored for warm days and clean silhouettes.",
      categoryId: topsCategoryId,
      images: [
        "https://images.unsplash.com/photo-1490114538077-0a7f8cb49891?q=80&w=1000&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1516826957135-700dedea698c?q=80&w=1000&auto=format&fit=crop",
      ],
      stockCount: 28,
      colors: ["beige", "white", "sky blue"],
      sizes: ["M", "L", "XL"],
      price: 68,
      featured: true,
    },
    {
      id: crypto.randomUUID(),
      name: "Tailored Wool Trousers",
      slug: "tailored-wool-trousers",
      description: "Sharp wool trousers with refined drape for formal and elevated looks.",
      categoryId: pantsCategoryId,
      images: [
        "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?q=80&w=1000&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1506629905607-45b6f0f95f6c?q=80&w=1000&auto=format&fit=crop",
      ],
      stockCount: 22,
      colors: ["black", "gray"],
      sizes: ["S", "M", "L", "XL"],
      price: 96,
      featured: true,
    },
    {
      id: crypto.randomUUID(),
      name: "Urban Cargo Pants",
      slug: "urban-cargo-pants",
      description: "Modern cargo pants with clean pocket design and all-day comfort.",
      categoryId: pantsCategoryId,
      images: [
        "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=1000&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1475178626620-a4d074967452?q=80&w=1000&auto=format&fit=crop",
      ],
      stockCount: 30,
      colors: ["khaki", "black", "stone"],
      sizes: ["S", "M", "L", "XL"],
      price: 82,
      featured: false,
    },
    {
      id: crypto.randomUUID(),
      name: "Quilted Puffer Jacket",
      slug: "quilted-puffer-jacket",
      description: "Insulated puffer jacket with a clean urban silhouette for cold days.",
      categoryId: outerwearCategoryId,
      images: [
        "https://images.unsplash.com/photo-1548883354-94bcfe321cbb?q=80&w=1000&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=1000&auto=format&fit=crop",
      ],
      stockCount: 26,
      colors: ["black", "olive", "brown"],
      sizes: ["M", "L", "XL"],
      price: 129,
      featured: true,
    },
    {
      id: crypto.randomUUID(),
      name: "Classic Knit Polo",
      slug: "classic-knit-polo",
      description: "Soft knit polo with modern fit for polished everyday styling.",
      categoryId: topsCategoryId,
      images: [
        "https://images.unsplash.com/photo-1603252109303-2751441dd157?q=80&w=1000&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?q=80&w=1000&auto=format&fit=crop",
      ],
      stockCount: 31,
      colors: ["cream", "black", "navy"],
      sizes: ["S", "M", "L", "XL"],
      price: 79,
      featured: false,
    },
    {
      id: crypto.randomUUID(),
      name: "Straight Fit Chino",
      slug: "straight-fit-chino",
      description: "Crisp straight-fit chino made for smart casual outfits all week.",
      categoryId: pantsCategoryId,
      images: [
        "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?q=80&w=1000&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1593032465171-8bd3e5f0f845?q=80&w=1000&auto=format&fit=crop",
      ],
      stockCount: 29,
      colors: ["beige", "stone", "black"],
      sizes: ["S", "M", "L", "XL"],
      price: 88,
      featured: true,
    },
  ];

  const users: User[] = [];
  const carts: Record<string, CartItem[]> = {};
  const wishlists: Record<string, string[]> = {};
  const orders: Order[] = [];

  // Seed one admin account.
  users.push({
    id: crypto.randomUUID(),
    name: "Admin",
    email: "admin@store.com",
    passwordHash: await bcrypt.hash("Admin123!", 10),
    role: "admin",
  });

  const buildToken = (user: User) =>
    jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: "7d" });

  const auth = (req: AuthRequest, res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Missing token" });
    }

    try {
      const token = header.split(" ")[1];
      const payload = jwt.verify(token, JWT_SECRET) as { userId: string };
      const user = users.find((u) => u.id === payload.userId);
      if (!user) return res.status(401).json({ message: "Invalid token" });
      req.user = user;
      return next();
    } catch {
      return res.status(401).json({ message: "Invalid token" });
    }
  };

  const permit = (...roles: Role[]) => (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Forbidden" });
    }
    return next();
  };

  const productTotal = (items: CartItem[]) =>
    items.reduce((sum, item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return sum;
      return sum + product.price * item.quantity;
    }, 0);

  const publicUser = (user: User) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
  });

  // Authentication
  app.post("/api/auth/register", async (req, res) => {
    const { name, email, password, role } = req.body as {
      name?: string;
      email?: string;
      password?: string;
      role?: Role;
    };

    if (!name || !email || !password) {
      return res.status(400).json({ message: "name, email, password are required" });
    }

    if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const user: User = {
      id: crypto.randomUUID(),
      name,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      role: role === "admin" ? "admin" : "customer",
    };
    users.push(user);
    carts[user.id] = [];
    wishlists[user.id] = [];

    return res.status(201).json({
      message: "User registered successfully",
      user: publicUser(user),
    });
  });

  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) return res.status(400).json({ message: "email and password are required" });

    const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!user) return res.status(401).json({ message: "Invalid credentials" });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ message: "Invalid credentials" });

    return res.json({ token: buildToken(user), user: publicUser(user) });
  });

  app.get("/api/auth/me", auth, (req: AuthRequest, res) => {
    return res.json({ user: publicUser(req.user!) });
  });

  app.patch("/api/auth/profile", auth, (req: AuthRequest, res) => {
    const { name, phone } = req.body as { name?: string; phone?: string };
    if (name) req.user!.name = name;
    if (phone) req.user!.phone = phone;
    return res.json({ message: "Profile updated", user: publicUser(req.user!) });
  });

  // Categories
  app.get("/api/categories", (_req, res) => res.json(categories));

  app.post("/api/categories", auth, permit("admin"), (req, res) => {
    const { name, slug, image, description, parentId } = req.body as Partial<Category>;
    if (!name || !slug || !image || !description) {
      return res.status(400).json({ message: "name, slug, image, description are required" });
    }
    if (categories.some((c) => c.slug === slug)) {
      return res.status(409).json({ message: "Category slug already exists" });
    }
    if (parentId && !categories.some((c) => c.id === parentId)) {
      return res.status(400).json({ message: "Invalid parent category" });
    }

    const category: Category = {
      id: crypto.randomUUID(),
      name,
      slug,
      image,
      description,
      parentId: parentId ?? null,
    };
    categories.push(category);
    return res.status(201).json(category);
  });

  app.get("/api/admin/categories", auth, permit("admin"), (_req, res) => {
    return res.json(categories);
  });

  app.patch("/api/admin/categories/:id", auth, permit("admin"), (req, res) => {
    const category = categories.find((c) => c.id === req.params.id);
    if (!category) return res.status(404).json({ message: "Category not found" });

    const { name, slug, image, description, parentId } = req.body as Partial<Category>;
    if (slug && categories.some((c) => c.id !== category.id && c.slug === slug)) {
      return res.status(409).json({ message: "Category slug already exists" });
    }
    if (parentId && !categories.some((c) => c.id === parentId)) {
      return res.status(400).json({ message: "Invalid parent category" });
    }

    if (name) category.name = name;
    if (slug) category.slug = slug;
    if (image) category.image = image;
    if (description) category.description = description;
    if (typeof parentId !== "undefined") category.parentId = parentId;

    return res.json({ message: "Category updated", category });
  });

  app.delete("/api/admin/categories/:id", auth, permit("admin"), (req, res) => {
    const categoryIndex = categories.findIndex((c) => c.id === req.params.id);
    if (categoryIndex === -1) return res.status(404).json({ message: "Category not found" });
    if (products.some((p) => p.categoryId === req.params.id)) {
      return res.status(400).json({ message: "Cannot delete category linked to products" });
    }

    categories.splice(categoryIndex, 1);
    return res.json({ message: "Category deleted" });
  });

  // Products
  app.get("/api/products", (req, res) => {
    const categoryId = req.query.categoryId?.toString();
    if (!categoryId) return res.json(products);
    return res.json(products.filter((p) => p.categoryId === categoryId));
  });

  app.get("/api/products/:id", (req, res) => {
    const product = products.find((p) => p.id === req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    return res.json(product);
  });

  app.post("/api/products", auth, permit("admin"), (req, res) => {
    const { name, slug, description, categoryId, images, stockCount, colors, sizes, price, featured } =
      req.body as Partial<Product>;

    if (!name || !slug || !description || !categoryId || !images || !colors || !sizes || price == null || stockCount == null) {
      return res.status(400).json({ message: "Missing required product fields" });
    }
    if (!categories.some((c) => c.id === categoryId)) {
      return res.status(400).json({ message: "Invalid categoryId" });
    }

    const product: Product = {
      id: crypto.randomUUID(),
      name,
      slug,
      description,
      categoryId,
      images,
      stockCount,
      colors,
      sizes,
      price,
      featured: Boolean(featured),
    };
    products.push(product);
    return res.status(201).json(product);
  });

  app.get("/api/admin/products", auth, permit("admin"), (_req, res) => {
    return res.json(products);
  });

  app.patch("/api/admin/products/:id", auth, permit("admin"), (req, res) => {
    const product = products.find((p) => p.id === req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    const { name, slug, description, categoryId, images, stockCount, colors, sizes, price, featured } =
      req.body as Partial<Product>;

    if (slug && products.some((p) => p.id !== product.id && p.slug === slug)) {
      return res.status(409).json({ message: "Product slug already exists" });
    }
    if (categoryId && !categories.some((c) => c.id === categoryId)) {
      return res.status(400).json({ message: "Invalid categoryId" });
    }

    if (name) product.name = name;
    if (slug) product.slug = slug;
    if (description) product.description = description;
    if (categoryId) product.categoryId = categoryId;
    if (images && images.length) product.images = images;
    if (typeof stockCount === "number") product.stockCount = stockCount;
    if (colors && colors.length) product.colors = colors;
    if (sizes && sizes.length) product.sizes = sizes;
    if (typeof price === "number") product.price = price;
    if (typeof featured === "boolean") product.featured = featured;

    return res.json({ message: "Product updated", product });
  });

  app.delete("/api/admin/products/:id", auth, permit("admin"), (req, res) => {
    const productIndex = products.findIndex((p) => p.id === req.params.id);
    if (productIndex === -1) return res.status(404).json({ message: "Product not found" });

    const productId = products[productIndex].id;
    products.splice(productIndex, 1);

    for (const userId of Object.keys(carts)) {
      carts[userId] = carts[userId].filter((item) => item.productId !== productId);
    }
    for (const userId of Object.keys(wishlists)) {
      wishlists[userId] = wishlists[userId].filter((id) => id !== productId);
    }

    return res.json({ message: "Product deleted" });
  });

  // Cart
  app.get("/api/cart", auth, permit("customer"), (req: AuthRequest, res) => {
    const items = carts[req.user!.id] ?? [];
    return res.json({ items, total: productTotal(items) });
  });

  app.post("/api/cart", auth, permit("customer"), (req: AuthRequest, res) => {
    const { productId, quantity } = req.body as { productId?: string; quantity?: number };
    if (!productId || !quantity || quantity < 1) {
      return res.status(400).json({ message: "productId and quantity>=1 are required" });
    }
    const product = products.find((p) => p.id === productId);
    if (!product) return res.status(404).json({ message: "Product not found" });
    if (product.stockCount < quantity) return res.status(400).json({ message: "Insufficient stock" });

    const userCart = carts[req.user!.id] ?? [];
    const existing = userCart.find((i) => i.productId === productId);
    if (existing) existing.quantity += quantity;
    else userCart.push({ productId, quantity });

    carts[req.user!.id] = userCart;
    return res.json({ message: "Added to cart", items: userCart, total: productTotal(userCart) });
  });

  // Wishlist
  app.get("/api/wishlist", auth, permit("customer"), (req: AuthRequest, res) => {
    const ids = wishlists[req.user!.id] ?? [];
    return res.json(products.filter((p) => ids.includes(p.id)));
  });

  app.post("/api/wishlist", auth, permit("customer"), (req: AuthRequest, res) => {
    const { productId } = req.body as { productId?: string };
    if (!productId) return res.status(400).json({ message: "productId is required" });
    if (!products.some((p) => p.id === productId)) {
      return res.status(404).json({ message: "Product not found" });
    }

    const current = wishlists[req.user!.id] ?? [];
    if (!current.includes(productId)) current.push(productId);
    wishlists[req.user!.id] = current;
    return res.json({ message: "Added to wishlist", ids: current });
  });

  // Orders
  app.post("/api/orders", auth, permit("customer"), (req: AuthRequest, res) => {
    const { shippingAddress } = req.body as { shippingAddress?: string };
    const items = carts[req.user!.id] ?? [];

    if (!shippingAddress) return res.status(400).json({ message: "shippingAddress is required" });
    if (!items.length) return res.status(400).json({ message: "Cart is empty" });

    for (const item of items) {
      const product = products.find((p) => p.id === item.productId);
      if (!product || product.stockCount < item.quantity) {
        return res.status(400).json({ message: "One or more items are out of stock" });
      }
    }

    items.forEach((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (product) product.stockCount -= item.quantity;
    });

    const order: Order = {
      id: crypto.randomUUID(),
      userId: req.user!.id,
      items: [...items],
      total: productTotal(items),
      status: "pending",
      shippingAddress,
      createdAt: new Date().toISOString(),
    };
    orders.push(order);
    carts[req.user!.id] = [];

    return res.status(201).json(order);
  });

  app.get("/api/orders/my", auth, permit("customer"), (req: AuthRequest, res) => {
    return res.json(orders.filter((o) => o.userId === req.user!.id));
  });

  app.get("/api/orders/:id/track", auth, (req: AuthRequest, res) => {
    const order = orders.find((o) => o.id === req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (req.user!.role !== "admin" && req.user!.id !== order.userId) {
      return res.status(403).json({ message: "Forbidden" });
    }
    return res.json({ id: order.id, status: order.status, createdAt: order.createdAt });
  });

  // Admin controls
  app.get("/api/admin/orders", auth, permit("admin"), (_req, res) => res.json(orders));

  app.patch("/api/admin/orders/:id/status", auth, permit("admin"), (req, res) => {
    const { status } = req.body as { status?: OrderStatus };
    const order = orders.find((o) => o.id === req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (!status || !["pending", "shipped", "complete"].includes(status)) {
      return res.status(400).json({ message: "status must be pending | shipped | complete" });
    }
    order.status = status;
    return res.json(order);
  });

  app.get("/api/admin/users", auth, permit("admin"), (_req, res) => {
    return res.json(users.map(publicUser));
  });

  app.post("/api/admin/users", auth, permit("admin"), async (req, res) => {
    const { name, email, password, role, phone, isVerified } = req.body as {
      name?: string;
      email?: string;
      password?: string;
      role?: Role;
      phone?: string;
      isVerified?: boolean;
    };

    if (!name || !email || !password) {
      return res.status(400).json({ message: "name, email, password are required" });
    }
    if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      return res.status(409).json({ message: "Email already exists" });
    }

    const user: User = {
      id: crypto.randomUUID(),
      name,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      role: role === "admin" ? "admin" : "customer",
      phone,
    };
    users.push(user);
    carts[user.id] = [];
    wishlists[user.id] = [];

    return res.status(201).json({ message: "User created", user: publicUser(user) });
  });

  app.patch("/api/admin/users/:id/role", auth, permit("admin"), (req, res) => {
    const user = users.find((u) => u.id === req.params.id);
    const { role } = req.body as { role?: Role };
    if (!user) return res.status(404).json({ message: "User not found" });
    if (!role || !["admin", "customer"].includes(role)) {
      return res.status(400).json({ message: "role must be admin | customer" });
    }
    user.role = role;
    return res.json({ message: "Role updated", user: publicUser(user) });
  });

  app.patch("/api/admin/users/:id", auth, permit("admin"), async (req, res) => {
    const user = users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const { name, email, role, phone, isVerified, password } = req.body as {
      name?: string;
      email?: string;
      role?: Role;
      phone?: string;
      isVerified?: boolean;
      password?: string;
    };

    if (email && users.some((u) => u.id !== user.id && u.email.toLowerCase() === email.toLowerCase())) {
      return res.status(409).json({ message: "Email already exists" });
    }

    if (name) user.name = name;
    if (email) user.email = email;
    if (role && ["admin", "customer"].includes(role)) user.role = role;
    if (typeof phone !== "undefined") user.phone = phone;
    if (password) user.passwordHash = await bcrypt.hash(password, 10);

    return res.json({ message: "User updated", user: publicUser(user) });
  });

  app.delete("/api/admin/users/:id", auth, permit("admin"), (req: AuthRequest, res) => {
    const index = users.findIndex((u) => u.id === req.params.id);
    if (index === -1) return res.status(404).json({ message: "User not found" });
    if (req.user?.id === req.params.id) {
      return res.status(400).json({ message: "You cannot delete your own account" });
    }

    const removed = users[index];
    users.splice(index, 1);
    delete carts[removed.id];
    delete wishlists[removed.id];

    for (let i = orders.length - 1; i >= 0; i--) {
      if (orders[i].userId === removed.id) orders.splice(i, 1);
    }

    return res.json({ message: "User deleted" });
  });

  // Compatibility endpoint for old frontend checkout.
  app.post("/api/checkout", auth, permit("customer"), (req: AuthRequest, res) => {
    const shippingAddress = (req.body?.shippingAddress as string | undefined) ?? "Not provided";
    const items = carts[req.user!.id] ?? [];
    if (!items.length) return res.status(400).json({ message: "Cart is empty" });

    const order: Order = {
      id: crypto.randomUUID(),
      userId: req.user!.id,
      items: [...items],
      total: productTotal(items),
      status: "pending",
      shippingAddress,
      createdAt: new Date().toISOString(),
    };
    orders.push(order);
    carts[req.user!.id] = [];
    return res.status(201).json({ message: "Order placed successfully!", orderId: order.id });
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
