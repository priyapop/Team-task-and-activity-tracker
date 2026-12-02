"use client";

import { useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import type { User } from "@/types/auth";
import type { Project } from "@/types/project";

interface ProjectMember {
  role: "ADMIN" | "MEMBER";
  joinedAt: string;
  user: {
    id: number;
    name: string;
    email: string;
  };
}

interface ProjectDetails extends Project {
  members: ProjectMember[];
  myRole: "ADMIN" | "MEMBER";
}

export default function DashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedProject, setSelectedProject] = useState<ProjectDetails | null>(
    null,
  );
  const [memberUserId, setMemberUserId] = useState("");
  const [memberLoading, setMemberLoading] = useState(false);
  const [memberError, setMemberError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      const token = localStorage.getItem("token");

      if (!token) {
        router.replace("/login");
        return;
      }

      try {
        const userResult = await apiRequest<{
          status: string;
          data: { user: User };
        }>("/auth/me", {}, true);

        setUser(userResult.data.user);

        const projectResult = await apiRequest<Project[]>(
          "/projects",
          {},
          true,
        );

        setProjects(projectResult);
      } catch {
        localStorage.removeItem("token");
        router.replace("/login");
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, [router]);

  // Create project
  async function createProject(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Project name is required");
      return;
    }

    try {
      const project = await apiRequest<Project>(
        "/projects",
        {
          method: "POST",
          body: JSON.stringify({ name, description }),
        },
        true,
      );

      setProjects((previous) => [{ ...project, myRole: "ADMIN" }, ...previous]);

      setName("");
      setDescription("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create project");
    }
  }

  // Edit project
  async function editProject(project: Project) {
    const newName = window.prompt("Enter project name:", project.name);

    if (newName === null || !newName.trim()) return;

    const newDescription = window.prompt(
      "Enter project description:",
      project.description ?? "",
    );

    if (newDescription === null) return;

    try {
      const updated = await apiRequest<Project>(
        `/projects/${project.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            name: newName.trim(),
            description: newDescription.trim(),
          }),
        },
        true,
      );

      setProjects((previous) =>
        previous.map((p) => (p.id === updated.id ? updated : p)),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update project");
    }
  }

  // Delete project
  async function deleteProject(id: number) {
    if (!window.confirm("Are you sure you want to delete this project?")) {
      return;
    }

    try {
      await apiRequest<void>(`/projects/${id}`, { method: "DELETE" }, true);

      setProjects((previous) => previous.filter((p) => p.id !== id));

      if (selectedProject?.id === id) {
        setSelectedProject(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete project");
    }
  }

  // Fetch project details and members
  async function manageMembers(projectId: number) {
    setMemberError("");
    setMemberUserId("");
    setMemberLoading(true);

    try {
      const project = await apiRequest<ProjectDetails>(
        `/projects/${projectId}`,
        {},
        true,
      );

      setSelectedProject(project);
    } catch (err) {
      setMemberError(
        err instanceof Error ? err.message : "Could not load members",
      );
    } finally {
      setMemberLoading(false);
    }
  }

  // Add a registered user to the project
  async function addMember(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMemberError("");

    if (!selectedProject) return;

    const id = Number(memberUserId);

    if (!Number.isInteger(id) || id <= 0) {
      setMemberError("Enter a valid user ID");
      return;
    }

    try {
      await apiRequest(
        `/projects/${selectedProject.id}/members`,
        {
          method: "POST",
          body: JSON.stringify({ userId: id }),
        },
        true,
      );

      // Refresh project details to get the updated member list
      await manageMembers(selectedProject.id);
    } catch (err) {
      setMemberError(
        err instanceof Error ? err.message : "Could not add member",
      );
    }
  }

  // Remove a member from the project
  async function removeMember(targetUserId: number) {
    if (!selectedProject) return;

    if (!window.confirm("Are you sure you want to remove this member?")) {
      return;
    }

    setMemberError("");

    try {
      await apiRequest<void>(
        `/projects/${selectedProject.id}/members/${targetUserId}`,
        { method: "DELETE" },
        true,
      );

      // If the current user removes themselves, close the manager
      if (targetUserId === user?.id) {
        setSelectedProject(null);

        setProjects((previous) =>
          previous.filter((p) => p.id !== selectedProject.id),
        );

        return;
      }

      await manageMembers(selectedProject.id);
    } catch (err) {
      setMemberError(
        err instanceof Error ? err.message : "Could not remove member",
      );
    }
  }

  function logout() {
    localStorage.removeItem("token");
    router.replace("/login");
  }

  if (loading) {
    return <p className="p-8">Loading dashboard...</p>;
  }

  return (
    <main className="min-h-screen bg-gray-100 p-6">
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <header className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Team Task Tracker
            </h1>

            <p className="text-gray-600">Welcome, {user?.name}</p>
          </div>

          <button
            onClick={logout}
            className="rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700"
          >
            Logout
          </button>
        </header>

        {/* Create Project */}
        <section className="mb-8 rounded bg-white p-6 shadow">
          <h2 className="mb-4 text-xl font-semibold text-gray-900">
            Create Project
          </h2>

          <form onSubmit={createProject} className="space-y-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Project name"
              className="w-full rounded border p-2 text-gray-900"
            />

            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Project description"
              className="w-full rounded border p-2 text-gray-900"
            />

            <button
              type="submit"
              className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            >
              Create Project
            </button>
          </form>

          {error && <p className="mt-3 text-red-600">{error}</p>}
        </section>

        {/* Projects */}
        <section>
          <h2 className="mb-4 text-xl font-semibold text-gray-900">
            Your Projects ({projects.length})
          </h2>

          {projects.length === 0 ? (
            <p className="rounded bg-white p-6 text-gray-500">
              No projects yet. Create your first project!
            </p>
          ) : (
            <div className="space-y-3">
              {projects.map((project) => (
                <div
                  key={project.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded bg-white p-5 shadow"
                >
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      {project.name}
                    </h3>

                    <p className="text-sm text-gray-600">
                      {project.description || "No description"}
                    </p>

                    <p className="text-xs text-gray-500">
                      Role: {project.myRole ?? "Member"}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {project.myRole === "ADMIN" && (
                      <>
                        <button
                          onClick={() => editProject(project)}
                          className="rounded bg-yellow-500 px-3 py-2 text-white hover:bg-yellow-600"
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => deleteProject(project.id)}
                          className="rounded bg-red-600 px-3 py-2 text-white hover:bg-red-700"
                        >
                          Delete
                        </button>

                        <button
                          onClick={() => manageMembers(project.id)}
                          className="rounded bg-purple-600 px-3 py-2 text-white hover:bg-purple-700"
                        >
                          Manage Members
                        </button>
                      </>
                    )}

                    <button
                      onClick={() =>
                        router.push(`/dashboard/projects/${project.id}`)
                      }
                      className="rounded bg-blue-600 px-3 py-2 text-white hover:bg-blue-700"
                    >
                      Tasks
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Manage Members */}
        {selectedProject && (
          <section className="mt-8 rounded bg-white p-6 shadow">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900">
                Manage Members - {selectedProject.name}
              </h2>

              <button
                onClick={() => setSelectedProject(null)}
                className="text-gray-500 hover:text-gray-900"
              >
                Close
              </button>
            </div>

            {/* Add Member */}
            <form onSubmit={addMember} className="mb-6 flex flex-wrap gap-3">
              <input
                type="number"
                min="1"
                value={memberUserId}
                onChange={(e) => setMemberUserId(e.target.value)}
                placeholder="Enter registered user's ID"
                className="min-w-0 flex-1 rounded border p-2 text-gray-900"
              />

              <button
                type="submit"
                className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
              >
                Add Member
              </button>
            </form>

            {memberError && (
              <p className="mb-4 rounded bg-red-100 p-3 text-red-700">
                {memberError}
              </p>
            )}

            {/* Member List */}
            <h3 className="mb-3 font-semibold text-gray-900">
              Project Members ({selectedProject.members.length})
            </h3>

            {memberLoading ? (
              <p className="text-gray-500">Loading members...</p>
            ) : selectedProject.members.length === 0 ? (
              <p className="text-gray-500">No members found.</p>
            ) : (
              <div className="space-y-3">
                {selectedProject.members.map((member) => (
                  <div
                    key={member.user.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded border p-4"
                  >
                    <div>
                      <p className="font-medium text-gray-900">
                        {member.user.name}
                      </p>

                      <p className="text-sm text-gray-600">
                        {member.user.email}
                      </p>

                      <p className="text-xs text-gray-500">
                        User ID: {member.user.id} | Role: {member.role}
                      </p>
                    </div>

                    {member.user.id !== user?.id && (
                      <button
                        onClick={() => removeMember(member.user.id)}
                        className="rounded bg-red-600 px-3 py-2 text-white hover:bg-red-700"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
