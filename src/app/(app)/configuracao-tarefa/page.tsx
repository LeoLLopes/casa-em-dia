import { TaskConfigScreen } from "@/components/config/task-config-screen";

// /configuracao-tarefa?id=<id>  → editar   |   /configuracao-tarefa  → nova tarefa
export default function ConfiguracaoTarefaPage({ searchParams }: { searchParams: { id?: string } }) {
  return <TaskConfigScreen key={searchParams.id ?? "new"} taskId={searchParams.id} />;
}
