import { z } from "zod";
export const taskSchema = z.strictObject({
  id: z.uuid(),
  label: z.string().trim().min(1).max(500),
  condition: z.string().max(500).nullable().optional(),
  done: z.boolean(),
  origin: z.enum(["Manual", "Reviewed notice"]),
  deadline: z.string().max(60).nullable(),
});
export type Task = z.infer<typeof taskSchema>;
let connection: Promise<IDBDatabase> | undefined;
function open() {
  if (!connection)
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(
        location.pathname === "/private.html"
          ? "rightreach-private-tasks"
          : "rightreach-sample-tasks",
        1,
      );
      request.onupgradeneeded = () =>
        request.result.createObjectStore("tasks", { keyPath: "id" });
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          connection = undefined;
        };
        resolve(db);
      };
      request.onerror = () => {
        connection = undefined;
        reject(new Error("Storage unavailable"));
      };
    });
  return connection;
}
export async function readTasks(): Promise<Task[]> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const request = db.transaction("tasks").objectStore("tasks").getAll();
    request.onsuccess = () => {
      const result = taskSchema.array().safeParse(request.result);
      if (result.success) resolve(result.data);
      else reject(new Error("Saved tasks could not be read"));
    };
    request.onerror = () => reject(new Error("Read failed"));
  });
}
export async function changeSaved(task: Task | "clear") {
  const db = await open();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction("tasks", "readwrite");
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(new Error("Write failed"));
    const store = tx.objectStore("tasks");
    if (task === "clear") store.clear();
    else store.put(taskSchema.parse(task));
  });
}
