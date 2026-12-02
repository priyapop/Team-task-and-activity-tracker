"use client";

import { useCallback, useEffect, useState, FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import type {
  PaginatedResponse,
  Task,
  TaskStatus,
  TaskPriority,
} from "@/types/task";
import type { ProjectDetails } from "@/types/project";

const PAGE_SIZE = 10;

export function TasksView() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const projectId = Number(params.id);

  const [project, setProject] = useState<ProjectDetails | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("MEDIUM");
  const [dueDate, setDueDate] = useState("");
  const [assigneeId, setAssigneeId] = useState("");

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "">("");
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | "">("");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [loading, setLoading] = useState(true);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [error, setError] = useState("");
  const [listError, setListError] = useState("");

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    async function loadProject() {
      if (!Number.isInteger(projectId) || projectId <= 0) {
        router.replace("/dashboard");
        return;
      }

      if (!localStorage.getItem("token")) {
        router.replace("/login");
        return;
      }

      try {
        setError("");
        const projectData = await apiRequest<ProjectDetails>(
          `/projects/${projectId}`,
          {},
          true,
        );
        setProject(projectData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load project");
      } finally {
        setLoading(false);
      }
    }

    loadProject();
  }, [projectId, router]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!Number.isInteger(projectId) || projectId <= 0) return;
    if (!localStorage.getItem("token")) return;

    let ignore = false;

    async function loadTasks() {
      const query = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
      });
      if (statusFilter) query.set("status", statusFilter);
      if (priorityFilter) query.set("priority", priorityFilter);
      if (debouncedSearch) query.set("search", debouncedSearch);

      try {
        setTasksLoading(true);
        setListError("");

        const result = await apiRequest<PaginatedResponse<Task>>(
          `/projects/${projectId}/tasks?${query.toString()}`,
          {},
          true,
        );

        if (ignore) return;

        if (result.meta.totalPages > 0 && page > result.meta.totalPages) {
          setPage(result.meta.totalPages);
          return;
        }

        setTasks(result.data);
        setTotal(result.meta.total);
        setTotalPages(result.meta.totalPages);
      } catch (err) {
        if (ignore) return;
        setListError(
          err instanceof Error ? err.message : "Could not load tasks",
        );
      } finally {
        if (!ignore) setTasksLoading(false);
      }
    }

    loadTasks();

    return () => {
      ignore = true;
    };
  }, [
    projectId,
    page,
    statusFilter,
    priorityFilter,
    debouncedSearch,
    reloadKey,
  ]);

  async function createTask(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Task title is required");
      return;
    }

    try {
      await apiRequest<Task>(
        `/projects/${projectId}/tasks`,
        {
          method: "POST",
          body: JSON.stringify({
            title: title.trim(),
            description,
            priority,
            ...(dueDate && { dueDate }),
            ...(assigneeId && {
              assigneeId: Number(assigneeId),
            }),
          }),
        },
        true,
      );

      setTitle("");
      setDescription("");
      setPriority("MEDIUM");
      setDueDate("");
      setAssigneeId("");
      setPage(1);
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create task");
    }
  }

  async function updateStatus(taskId: number, status: TaskStatus) {
    setError("");

    try {
      await apiRequest<Task>(
        `/projects/${projectId}/tasks/${taskId}`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        },
        true,
      );

      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update status");
    }
  }

  async function updateAssignee(taskId: number, newAssigneeId: string) {
    setError("");

    try {
      await apiRequest<Task>(
        `/projects/${projectId}/tasks/${taskId}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            assigneeId: newAssigneeId ? Number(newAssigneeId) : null,
          }),
        },
        true,
      );

      reload();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not change assignee",
      );
    }
  }

  async function editTask(task: Task) {
    const newTitle = window.prompt("Task title:", task.title);

    if (newTitle === null || !newTitle.trim()) return;

    const newDescription = window.prompt(
      "Description:",
      task.description ?? "",
    );

    if (newDescription === null) return;

    setError("");

    try {
      await apiRequest<Task>(
        `/projects/${projectId}/tasks/${task.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            title: newTitle.trim(),
            description: newDescription,
          }),
        },
        true,
      );

      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not edit task");
    }
  }

  async function deleteTask(taskId: number) {
    if (!window.confirm("Delete this task?")) return;

    setError("");

    try {
      await apiRequest<void>(
        `/projects/${projectId}/tasks/${taskId}`,
        { method: "DELETE" },
        true,
      );

      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete task");
    }
  }

  if (loading) {
    return <p className="p-8">Loading tasks...</p>;
  }

  return (
    <main className="min-h-screen bg-gray-100 p-6">
      <div className="mx-auto max-w-5xl">
        <button
          onClick={() => router.push("/dashboard")}
          className="mb-4 text-blue-600 underline"
        >
          ← Back to projects
        </button>

        <h1 className="mb-6 text-2xl font-bold">
          {project?.name ?? "Project Tasks"}
        </h1>

        <section className="mb-6 rounded bg-white p-6 shadow">
          <h2 className="mb-4 text-lg font-semibold">Create Task</h2>

          <form onSubmit={createTask} className="space-y-3">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Task title"
              className="w-full rounded border p-2"
            />

            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description"
              className="w-full rounded border p-2"
            />

            <div className="flex flex-wrap gap-3">
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="rounded border p-2"
              >
                <option value="LOW">Low priority</option>
                <option value="MEDIUM">Medium priority</option>
                <option value="HIGH">High priority</option>
              </select>

              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="rounded border p-2"
              />

              <select
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="rounded border p-2"
              >
                <option value="">Unassigned</option>

                {project?.members.map((member) => (
                  <option key={member.user.id} value={member.user.id}>
                    {member.user.name} ({member.role})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="rounded bg-blue-600 px-4 py-2 text-white"
            >
              Create Task
            </button>
          </form>
        </section>

        {error && (
          <p className="mb-4 rounded bg-red-100 p-3 text-red-700">{error}</p>
        )}

        <section className="mb-5 flex flex-wrap gap-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks..."
            className="rounded border bg-white p-2"
          />

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as TaskStatus | "");
              setPage(1);
            }}
            className="rounded border bg-white p-2"
          >
            <option value="">All statuses</option>
            <option value="TODO">To do</option>
            <option value="IN_PROGRESS">In progress</option>
            <option value="DONE">Done</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value as TaskPriority | "");
              setPage(1);
            }}
            className="rounded border bg-white p-2"
          >
            <option value="">All priorities</option>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
          </select>
        </section>

        <h2 className="mb-3 text-lg font-semibold">Tasks ({total})</h2>

        {listError && (
          <p className="mb-4 rounded bg-red-100 p-3 text-red-700">
            {listError}
          </p>
        )}

        {tasks.length === 0 ? (
          <p className="rounded bg-white p-6 text-gray-500">
            {tasksLoading ? "Loading tasks..." : "No tasks found."}
          </p>
        ) : (
          <div className={`space-y-3 ${tasksLoading ? "opacity-60" : ""}`}>
            {tasks.map((task) => (
              <div
                key={task.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded bg-white p-5 shadow"
              >
                <div>
                  <h3 className="font-semibold">{task.title}</h3>

                  <p className="text-sm text-gray-600">
                    {task.description || "No description"}
                  </p>

                  <p className="mt-1 text-sm">Priority: {task.priority}</p>

                  <p className="text-sm">
                    Assignee: {task.assignee?.name ?? "Unassigned"}
                  </p>

                  {project?.myRole === "ADMIN" && (
                    <select
                      value={task.assigneeId?.toString() ?? ""}
                      onChange={(e) => updateAssignee(task.id, e.target.value)}
                      className="mt-2 rounded border p-2 text-sm"
                    >
                      <option value="">Unassigned</option>

                      {project.members.map((member) => (
                        <option key={member.user.id} value={member.user.id}>
                          {member.user.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={task.status}
                    onChange={(e) =>
                      updateStatus(task.id, e.target.value as TaskStatus)
                    }
                    className="rounded border p-2"
                  >
                    <option value="TODO">To do</option>
                    <option value="IN_PROGRESS">In progress</option>
                    <option value="DONE">Done</option>
                  </select>

                  <button
                    onClick={() => editTask(task)}
                    className="rounded bg-yellow-500 px-3 py-2 text-white"
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => deleteTask(task.id)}
                    className="rounded bg-red-600 px-3 py-2 text-white"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-5 flex items-center justify-between">
            <button
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1 || tasksLoading}
              className="rounded bg-white px-4 py-2 shadow disabled:opacity-50"
            >
              Previous
            </button>

            <span className="text-sm text-gray-600">
              Page {page} of {totalPages}
            </span>

            <button
              onClick={() => setPage((current) => current + 1)}
              disabled={page >= totalPages || tasksLoading}
              className="rounded bg-white px-4 py-2 shadow disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
