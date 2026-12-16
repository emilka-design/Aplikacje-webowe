const express = require("express");
const path = require("path");
const { Sequelize, DataTypes } = require("sequelize");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("../shared/config");

const PORT = 3003;
const app = express();
app.use(express.json());

const sequelize = new Sequelize({
  dialect: "sqlite",
  storage: path.join(__dirname, "users.db"),
  logging: false,
});

const User = sequelize.define(
  "User",
  {
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
    password: { type: DataTypes.STRING, allowNull: false },
  },
  { tableName: "users", timestamps: false },
);

app.post("/api/register", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email i hasło są wymagane" });
  }

  const existing = await User.findOne({ where: { email } });
  if (existing) {
    return res.status(409).json({ error: "Ten email jest już zajęty" });
  }

  const hash = await bcrypt.hash(password, 10);
  const user = await User.create({ email, password: hash });
  res.status(201).json({ id: user.id });
});

app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ where: { email } });

  if (!user) {
    return res.status(401).json({ error: "Nieprawidłowy email lub hasło" });
  }

  const passwordOk = await bcrypt.compare(password, user.password);
  if (!passwordOk) {
    return res.status(401).json({ error: "Nieprawidłowy email lub hasło" });
  }

  const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, {
    expiresIn: "1h",
  });
  res.json({ token });
});

app.get("/api/users/:userId", async (req, res) => {
  const user = await User.findByPk(req.params.userId, {
    attributes: ["id", "email"],
  });
  if (!user) {
    return res.status(404).json({ error: "Nie ma takiego użytkownika" });
  }
  res.json(user);
});

sequelize.sync().then(() => {
  app.listen(PORT, () => console.log(`Users service działa na porcie ${PORT}`));
});
