import React, { useEffect, useMemo, useState } from "react";

type Todo = {
  id: string;
  text: string;
  completed: boolean;
  createdAt: number;
  mood?: string;
};

type Filter = "all" | "active" | "completed";

const API_BASE = "/api/todos";

const MOODS = [
  "😀 아주 좋음",
  "🙂 보통",
  "😐 그냥 그럼",
  "😕 살짝 별로",
  "😢 우울함",
] as const;

const formatDateTime = (timestamp: number) =>
  new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));

export const App: React.FC = () => {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const todayLabel = useMemo(
    () =>
      new Intl.DateTimeFormat("ko-KR", {
        dateStyle: "full",
      }).format(new Date()),
    []
  );

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(API_BASE);
        if (!res.ok) {
          throw new Error("불러오기 실패");
        }
        const data = (await res.json()) as Todo[];
        setTodos(data);
      } catch (e) {
        setError("서버에서 할 일을 불러오지 못했습니다.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const visibleTodos = useMemo(() => {
    if (filter === "active") return todos.filter((t) => !t.completed);
    if (filter === "completed") return todos.filter((t) => t.completed);
    return todos;
  }, [todos, filter]);

  const remainingCount = useMemo(
    () => todos.filter((t) => !t.completed).length,
    [todos]
  );

  const handleAdd = async () => {
    const text = input.trim();
    if (!text) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(API_BASE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) {
        throw new Error("추가 실패");
      }
      const created = (await res.json()) as Todo;
      setTodos((prev) => [created, ...prev]);
      setInput("");
    } catch (e) {
      setError("할 일을 추가하지 못했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const toggleTodo = async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/${id}/toggle`, {
        method: "PATCH",
      });
      if (!res.ok) throw new Error("토글 실패");
      const updated = (await res.json()) as Todo;
      setTodos((prev) => prev.map((t) => (t.id === id ? updated : t)));
    } catch {
      setError("상태를 변경하지 못했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const deleteTodo = async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("삭제 실패");
      setTodos((prev) => prev.filter((t) => t.id !== id));
    } catch {
      setError("할 일을 삭제하지 못했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const editTodo = async (id: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) {
      await deleteTodo(id);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
      });
      if (!res.ok) throw new Error("수정 실패");
      const updated = (await res.json()) as Todo;
      setTodos((prev) => prev.map((t) => (t.id === id ? updated : t)));
    } catch {
      setError("할 일을 수정하지 못했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const clearCompleted = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/completed`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("완료 삭제 실패");
      const remaining = (await res.json()) as Todo[];
      setTodos(remaining);
    } catch {
      setError("완료 항목을 삭제하지 못했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const updateMood = async (id: string, mood: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mood }),
      });
      if (!res.ok) throw new Error("기분 변경 실패");
      const updated = (await res.json()) as Todo;
      setTodos((prev) => prev.map((t) => (t.id === id ? updated : t)));
    } catch {
      setError("기분을 변경하지 못했습니다.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-root">
      <header className="app-header">
        <h1>풀스택 TODO</h1>
        <p className="app-subtitle">
          React + Node/Express + REST API 기반 할 일 관리
        </p>
        <p className="app-subtitle-date">{todayLabel}</p>
      </header>

      <main className="app-card">
        <section className="todo-input-section">
          <input
            className="todo-input"
            placeholder="할 일을 입력하고 Enter 또는 추가 버튼을 누르세요"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                void handleAdd();
              }
            }}
            disabled={loading}
          />
          <button
            className="primary-btn"
            onClick={() => void handleAdd()}
            disabled={loading}
          >
            추가
          </button>
        </section>

        <section className="todo-controls">
          <div className="filters">
            {(["all", "active", "completed"] as const).map((f) => (
              <button
                key={f}
                className={`filter-btn ${filter === f ? "active" : ""}`}
                onClick={() => setFilter(f)}
              >
                {f === "all" && "전체"}
                {f === "active" && "진행 중"}
                {f === "completed" && "완료"}
              </button>
            ))}
          </div>
          <button
            className="ghost-btn"
            onClick={() => void clearCompleted()}
            disabled={loading}
          >
            완료 항목 삭제
          </button>
        </section>

        {error && <div className="error-banner">{error}</div>}

        <ul className="todo-list">
          {loading && todos.length === 0 ? (
            <li className="todo-item" style={{ justifyContent: "center" }}>
              서버에서 불러오는 중...
            </li>
          ) : visibleTodos.length === 0 ? (
            <li className="todo-item" style={{ justifyContent: "center" }}>
              표시할 할 일이 없습니다.
            </li>
          ) : (
            visibleTodos.map((todo) => (
              <TodoItem
                key={todo.id}
                todo={todo}
                onToggle={() => void toggleTodo(todo.id)}
                onDelete={() => void deleteTodo(todo.id)}
                onEdit={(text) => void editTodo(todo.id, text)}
                onChangeMood={(m) => void updateMood(todo.id, m)}
              />
            ))
          )}
        </ul>

        <footer className="app-footer">
          <span className="items-left">{remainingCount}개 남음</span>
          <span className="hint">더블 클릭으로 내용을 수정할 수 있어요.</span>
        </footer>
      </main>
    </div>
  );
};

type TodoItemProps = {
  todo: Todo;
  onToggle: () => void;
  onDelete: () => void;
  onEdit: (text: string) => void;
  onChangeMood: (mood: string) => void;
};

const TodoItem: React.FC<TodoItemProps> = ({
  todo,
  onToggle,
  onDelete,
  onEdit,
  onChangeMood,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(todo.text);

  useEffect(() => {
    setDraft(todo.text);
  }, [todo.text]);

  const finishEdit = () => {
    setEditing(false);
    void onEdit(draft);
  };

  const createdLabel = formatDateTime(todo.createdAt);
  const moodLabel = todo.mood ?? "🙂 보통";

  const handleMoodClick = () => {
    const currentIndex = MOODS.indexOf(moodLabel as (typeof MOODS)[number]);
    const nextIndex =
      currentIndex === -1 ? 0 : (currentIndex + 1) % MOODS.length;
    const next = MOODS[nextIndex];
    void onChangeMood(next);
  };

  return (
    <li className={`todo-item ${todo.completed ? "completed" : ""}`}>
      <div className="todo-item-left">
        <button
          className="todo-checkbox"
          aria-label="완료 토글"
          onClick={onToggle}
        >
          <span className="todo-checkbox-inner" />
        </button>
        <div className="todo-text-block">
          {editing ? (
            <input
              className="todo-edit-input"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={finishEdit}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  (e.target as HTMLInputElement).blur();
                } else if (e.key === "Escape") {
                  setEditing(false);
                  setDraft(todo.text);
                }
              }}
              autoFocus
            />
          ) : (
            <span
              className="todo-text"
              onDoubleClick={() => setEditing(true)}
            >
              {todo.text}
            </span>
          )}
          <div className="todo-meta-row">
            <span className="todo-meta">{createdLabel}</span>
            <button
              type="button"
              className="todo-mood-badge"
              onClick={handleMoodClick}
            >
              {moodLabel}
            </button>
          </div>
        </div>
      </div>
      <button className="todo-delete-btn" aria-label="삭제" onClick={onDelete}>
        ✕
      </button>
    </li>
  );
};

