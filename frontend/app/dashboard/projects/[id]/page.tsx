import { Suspense } from "react";
import { TasksView } from "./taskview";

export default function TasksPage() {
  return (
    <Suspense fallback={<p className="p-8">Loading project...</p>}>
      <TasksView />
    </Suspense>
  );
}