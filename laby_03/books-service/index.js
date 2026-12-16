const express = require("express");
const path = require("path");
const { Sequelize, DataTypes } = require("sequelize");

const PORT = 3001;
const app = express();
app.use(express.json());
const auth = require("../shared/auth");

const sequelize = new Sequelize({
  dialect: "sqlite",
  storage: path.join(__dirname, "books.db"),
  logging: false,
});

const Book = sequelize.define(
  "Book",
  {
    title: { type: DataTypes.STRING, allowNull: false },
    author: { type: DataTypes.STRING, allowNull: false },
    year: { type: DataTypes.INTEGER },
  },
  { tableName: "books", timestamps: false },
);

app.get("/api/books", async (req, res) => {
  const books = await Book.findAll();
  res.json(books);
});

app.get("/api/books/:bookId", async (req, res) => {
  const book = await Book.findByPk(req.params.bookId);
  if (!book) {
    return res.status(404).json({ error: "Nie ma takiej książki" });
  }
  res.json(book);
});

app.post("/api/books", auth, async (req, res) => {
  const { title, author, year } = req.body;
  if (!title || !author) {
    return res.status(400).json({ error: "Pola title i author są wymagane" });
  }
  const book = await Book.create({ title, author, year });
  res.status(201).json({ id: book.id });
});

app.delete("/api/books/:bookId", auth, async (req, res) => {
  const deleted = await Book.destroy({ where: { id: req.params.bookId } });
  if (deleted === 0) {
    return res.status(404).json({ error: "Nie ma takiej książki" });
  }
  res.status(204).send();
});

sequelize.sync().then(() => {
  app.listen(PORT, () => console.log(`Books service działa na porcie ${PORT}`));
});
