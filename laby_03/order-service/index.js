const express = require("express");
const path = require("path");
const { Sequelize, DataTypes } = require("sequelize");
const auth = require("../shared/auth");

const PORT = 3002;
const BOOKS_URL = "http://localhost:3001";
const USERS_URL = "http://localhost:3003";

const app = express();
app.use(express.json());

const sequelize = new Sequelize({
  dialect: "sqlite",
  storage: path.join(__dirname, "orders.db"),
  logging: false,
});

const Order = sequelize.define(
  "Order",
  {
    userId: { type: DataTypes.INTEGER, allowNull: false },
    bookId: { type: DataTypes.INTEGER, allowNull: false },
    quantity: { type: DataTypes.INTEGER, allowNull: false },
  },
  { tableName: "orders", timestamps: false },
);

async function exists(url) {
  const response = await fetch(url);
  if (response.status === 404) return false;
  if (!response.ok) throw new Error("Błąd serwisu");
  return true;
}

app.get("/api/orders/:userId", async (req, res) => {
  const { userId } = req.params;
  try {
    if (!(await exists(`${USERS_URL}/api/users/${userId}`))) {
      return res.status(404).json({ error: "Użytkownik nie istnieje" });
    }
  } catch (err) {
    return res.status(503).json({ error: "Serwis users jest niedostępny" });
  }

  const orders = await Order.findAll({ where: { userId } });
  res.json(orders);
});

app.post("/api/orders", auth, async (req, res) => {
  const { userId, bookId, quantity } = req.body;

  if (!userId || !bookId || !quantity) {
    return res
      .status(400)
      .json({ error: "Wymagane: userId, bookId, quantity" });
  }

  try {
    if (!(await exists(`${USERS_URL}/api/users/${userId}`))) {
      return res.status(404).json({ error: "Użytkownik nie istnieje" });
    }
  } catch (err) {
    return res.status(503).json({ error: "Serwis users jest niedostępny" });
  }

  try {
    if (!(await exists(`${BOOKS_URL}/api/books/${bookId}`))) {
      return res.status(404).json({ error: "Książka nie istnieje" });
    }
  } catch (err) {
    return res.status(503).json({ error: "Serwis books jest niedostępny" });
  }

  const order = await Order.create({ userId, bookId, quantity });
  res.status(201).json({ id: order.id });
});

app.delete("/api/orders/:orderId", auth, async (req, res) => {
  const deleted = await Order.destroy({ where: { id: req.params.orderId } });
  if (deleted === 0) {
    return res.status(404).json({ error: "Nie ma takiego zamówienia" });
  }
  res.status(204).send();
});

app.patch("/api/orders/:orderId", auth, async (req, res) => {
  const order = await Order.findByPk(req.params.orderId);
  if (!order) {
    return res.status(404).json({ error: "Nie ma takiego zamówienia" });
  }

  const { bookId, quantity } = req.body;

  if (bookId !== undefined) {
    try {
      if (!(await exists(`${BOOKS_URL}/api/books/${bookId}`))) {
        return res.status(404).json({ error: "Książka nie istnieje" });
      }
    } catch (err) {
      return res.status(503).json({ error: "Serwis books jest niedostępny" });
    }
    order.bookId = bookId;
  }
  if (quantity !== undefined) {
    order.quantity = quantity;
  }

  await order.save();
  res.json(order);
});

sequelize.sync().then(() => {
  app.listen(PORT, () =>
    console.log(`Orders service działa na porcie ${PORT}`),
  );
});
