/**
 * Executor genérico de tarefas pequenas: cada tarefa é um brief mais um comando de verificação (gate);
 * um gate que falha recebe até duas repetições automáticas com a sua saída.
 *
 *   TASK_RUNNER="<comando que recebe o brief como último argumento>" \
 *   node scripts/task-runner.mjs <tarefas.json> <pasta-de-saida> [id...]
 *
 * tarefas.json: [{ "id": "input", "brief": "texto markdown", "gate": "node scripts/check-x.mjs Input" }]
 * O comando externo vem da variável de ambiente TASK_RUNNER (nada fica escrito no código).
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const runner = (process.env.TASK_RUNNER ?? '').trim().split(/\s+/).filter(Boolean);
if (runner.length === 0) {
  console.error('[tarefas] defina TASK_RUNNER com o comando que executa um brief');
  process.exit(2);
}
const tasks = JSON.parse(readFileSync(path.resolve(process.argv[2]), 'utf8'));
const out = path.resolve(process.argv[3]);
mkdirSync(out, { recursive: true });
const only = process.argv.slice(4);

const run = (message) =>
  spawnSync(runner[0], [...runner.slice(1), message], {
    cwd: root,
    shell: true,
    encoding: 'utf8',
    timeout: 900000
  });
const gate = (command) => spawnSync(command, { cwd: root, shell: true, encoding: 'utf8' });

const results = {};
for (const task of tasks) {
  if (only.length > 0 && !only.includes(task.id)) continue;
  const briefFile = path.join(out, `${task.id}.md`).split(path.sep).join('/');
  writeFileSync(
    briefFile,
    `${task.brief}\n\nGATE COMMAND: ${task.gate}\nFix the files until the gate prints "ok", then reply with one short line. Edit only the files named in the task.\n`
  );
  const started = Date.now();
  run(`Read the file ${briefFile} and do exactly what it says. Reply with one short line when finished.`);
  let check = gate(task.gate);
  let retries = 0;
  while (check.status !== 0 && retries < 2) {
    retries += 1;
    run(`The gate failed for ${task.id}:\n${(check.stdout + check.stderr).slice(-1500)}\nFix it (task: ${briefFile}) and run: ${task.gate}`);
    check = gate(task.gate);
  }
  results[task.id] = {
    ok: check.status === 0,
    retries,
    seconds: Math.round((Date.now() - started) / 1000),
    gate: (check.stdout + check.stderr).trim().slice(-400)
  };
  writeFileSync(path.join(out, 'results.json'), JSON.stringify(results, null, 2));
  console.log(`[tarefas] ${task.id}: ${results[task.id].ok ? 'ok' : 'FALHOU'} (${results[task.id].seconds}s, repetições ${retries})`);
}
console.log('[tarefas] concluído');
