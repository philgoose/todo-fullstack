const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 4000;

// Local learning server; same-origin Vite proxy uses /api.\napp.use(cors({origin:["http://localhost:5173","http://127.0.0.1:5173"]}));
app.use(express.json({limit:"128kb"}));

const DATA_FILE = path.join(__dirname, "todos-data.json");

let todos = [];

function loadTodos() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf-8");
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        todos = parsed.map((t) => ({
          ...t,
          mood:
            typeof t.mood === "string" && t.mood.trim()
              ? t.mood
              : "🙂 보통",
        }));
      }
    } else {
      todos = [];
    }
  } catch (e) {
    console.error("Failed to load todos:", e);
    todos = [];
  }
}

function saveTodos() {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(todos, null, 2), "utf-8");
  } catch (e) {
    console.error("Failed to save todos:", e);
  }
}

function createId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

loadTodos();

// 전체 목록 조회
app.get("/api/todos", (req, res) => {
  const normalized = todos.map((t) => ({
    ...t,
    mood:
      typeof t.mood === "string" && t.mood.trim() ? t.mood : "🙂 보통",
  }));
  res.json(normalized);
});

// 새 TODO 추가
app.post("/api/todos", (req, res) => {
  const text = (req.body && req.body.text ? String(req.body.text) : "").trim();
  if (!text) {
    return res.status(400).json({ message: "text is required" });
  }
  const mood =
    req.body && typeof req.body.mood === "string"
      ? req.body.mood
      : "🙂 보통";
  const todo = {
    id: createId(),
    text,
    completed: false,
    createdAt: Date.now(),
    mood,
  };
  todos.unshift(todo);
  saveTodos();
  res.status(201).json(todo);
});

// TODO 텍스트 수정
app.patch("/api/todos/:id", (req, res) => {
  const { id } = req.params;
  const text =
    req.body && typeof req.body.text === "string"
      ? req.body.text.trim()
      : undefined;
  const mood =
    req.body && typeof req.body.mood === "string" ? req.body.mood : undefined;

  const idx = todos.findIndex((t) => t.id === id);
  if (idx === -1) {
    return res.status(404).json({ message: "not found" });
  }

  if (text !== undefined) {
    if (!text) {
      return res.status(400).json({message:"text is required"});
    }
    todos[idx] = { ...todos[idx], text };
  }

  if (mood !== undefined) {
    todos[idx] = { ...todos[idx], mood };
  }

  saveTodos();
  res.json(todos[idx]);
});

// 완료 토글
app.patch("/api/todos/:id/toggle", (req, res) => {
  const { id } = req.params;
  const idx = todos.findIndex((t) => t.id === id);
  if (idx === -1) {
    return res.status(404).json({ message: "not found" });
  }
  todos[idx] = { ...todos[idx], completed: !todos[idx].completed };
  saveTodos();
  res.json(todos[idx]);
});

// 완료 항목 일괄 삭제
app.delete("/api/todos/completed", (req, res) => {
  todos = todos.filter((t) => !t.completed);
  saveTodos();
  res.json(todos);
});

// 개별 삭제
app.delete("/api/todos/:id", (req, res) => {
  const { id } = req.params;
  const prevLen = todos.length;
  todos = todos.filter((t) => t.id !== id);
  if (todos.length === prevLen) {
    return res.status(404).json({ message: "not found" });
  }
  saveTodos();
  res.status(204).send();
});

app.listen(PORT, "127.0.0.1", () => {
  console.log(`TODO backend listening on http://localhost:${PORT}`);
});

