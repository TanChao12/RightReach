import { useEffect, useRef, useState } from "react";
import { type ActionPlan } from "../../domain/extraction";
import { changeSaved, readTasks, type Task } from "../../storage/tasks";

export function Tasks({ items }: { items: ActionPlan["items"] }) {
  const [tasks, setTasks] = useState<Task[]>([]),
    [saved, setSaved] = useState<Set<string>>(new Set()),
    [label, setLabel] = useState(""),
    [message, setMessage] = useState(""),
    [working, setWorking] = useState(true);
  const lock = useRef(false);
  useEffect(() => {
    let active = true;
    readTasks()
      .then((rows) => {
        if (active) {
          setTasks(rows);
          setSaved(new Set(rows.map((t) => t.id)));
        }
      })
      .catch(() => {
        if (active)
          setMessage(
            "Local storage is unavailable. You can still keep a checklist in this tab.",
          );
      })
      .finally(() => {
        if (active) setWorking(false);
      });
    return () => {
      active = false;
    };
  }, []);
  async function write(operation: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setWorking(true);
    try {
      await operation();
    } catch {
      setMessage(
        "Storage could not be updated. Try again before closing this tab.",
      );
    } finally {
      lock.current = false;
      setWorking(false);
    }
  }
  function add(
    text: string,
    origin: Task["origin"],
    deadline: string | null,
    condition: string | null = null,
  ) {
    const value = text.trim();
    if (!value || value.length > 500) return;
    setTasks((t) => [
      ...t,
      {
        id: crypto.randomUUID(),
        label: value,
        origin,
        deadline,
        condition,
        done: false,
      },
    ]);
    setMessage("Task added to this tab.");
  }
  async function update(task: Task) {
    if (saved.has(task.id)) await changeSaved(task);
    setTasks((rows) => rows.map((t) => (t.id === task.id ? task : t)));
  }
  return (
    <section className="sheet tasks" aria-labelledby="tasks-title">
      <p className="source-label">Action plan</p>
      <h2 id="tasks-title">Your checklist</h2>
      {items.map((item, i) => (
        <details key={i + item.quote} open>
          <summary>
            {item.kind === "document"
              ? "Supporting document"
              : "Suggested action"}{" "}
            · {item.label}
          </summary>
          <blockquote>{item.quote}</blockquote>
          {item.condition && <p>Condition: {item.condition}</p>}
          <p>
            {item.deadline
              ? "Date to confirm: " + item.deadline
              : "No explicit deadline verified."}
          </p>
          <button
            disabled={working}
            onClick={() =>
              add(item.label, "Reviewed notice", item.deadline, item.condition)
            }
          >
            Confirm and add task
          </button>
        </details>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          add(label, "Manual", null);
          setLabel("");
        }}
      >
        <label>
          Add a task yourself
          <input
            maxLength={500}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <button disabled={working || !label.trim()}>Add task</button>
      </form>
      {tasks.length > 0 && (
        <p>
          {tasks.filter((t) => t.done).length} of {tasks.length} complete
        </p>
      )}
      <ul className="task-list">
        {tasks.map((t) => (
          <li key={t.id}>
            <label>
              <input
                type="checkbox"
                checked={t.done}
                disabled={working}
                onChange={() =>
                  void write(() => update({ ...t, done: !t.done }))
                }
              />
              {t.label}
            </label>
            {t.condition && <p>Condition: {t.condition}</p>}
            <small>
              {t.origin}
              {t.deadline ? " · " + t.deadline : ""} ·{" "}
              {saved.has(t.id) ? "Saved" : "This tab"}
            </small>
            <details>
              <summary>Edit task</summary>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const text = String(
                    new FormData(e.currentTarget).get("label") ?? "",
                  ).trim();
                  if (text)
                    void write(() =>
                      update({ ...t, label: text, origin: "Manual" }),
                    );
                }}
              >
                <label>
                  Task wording
                  <input
                    name="label"
                    defaultValue={t.label}
                    required
                    maxLength={500}
                    autoComplete="off"
                    spellCheck={false}
                  />
                </label>
                <button disabled={working}>Apply edit</button>
              </form>
            </details>
          </li>
        ))}
      </ul>
      <p>
        Saving keeps confirmed tasks on this device. Other people using this
        browser can read them.
      </p>
      <button
        disabled={working || tasks.every((t) => saved.has(t.id))}
        onClick={() =>
          void write(async () => {
            for (const t of tasks.filter((t) => !saved.has(t.id))) {
              await changeSaved(t);
              setSaved((old) => new Set([...old, t.id]));
            }
            setMessage("Checklist saved on this device.");
          })
        }
      >
        Save confirmed tasks
      </button>
      <button
        disabled={working}
        onClick={() =>
          void write(async () => {
            await changeSaved("clear");
            setTasks([]);
            setSaved(new Set());
            setLabel("");
            setMessage("Saved checklist cleared.");
          })
        }
      >
        Clear checklist
      </button>
      <p aria-live="polite">{message}</p>
    </section>
  );
}
