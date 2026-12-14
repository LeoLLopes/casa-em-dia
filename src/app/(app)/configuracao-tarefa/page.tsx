import { TaskConfigScreen } from "@/components/config/task-config-screen";

// /configuracao-tarefa?id=<id>  → editar   |   /configuracao-tarefa  → nova tarefa
// ?from=configuracoes → o voltar e o "salvou" retornam para Perfil e casa em vez de Hoje
export default function ConfiguracaoTarefaPage({ searchParams }: { searchParams: { id?: string; from?: string } }) {
  return (
    <TaskConfigScreen
      key={searchParams.id ?? "new"}
      taskId={searchParams.id}
      backTo={searchParams.from === "configuracoes" ? "/configuracoes" : "/hoje"}
    />
  );
}
