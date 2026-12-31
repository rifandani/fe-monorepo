import type { Grade } from "./gates.ts";

export interface RunResult {
  readonly attempt: number;
  readonly costUsd: number;
  readonly grades: readonly Grade[];
  readonly id: string;
  readonly isComplete: boolean;
  readonly turns: number;
}

const percent = (grades: readonly Grade[]) => {
  const passed = grades.filter(({ isPass }) => isPass).length;

  return `${String(passed)}/${String(grades.length)} (${((100 * passed) / Math.max(1, grades.length)).toFixed(0)}%)`;
};

const isHabit = ({ name }: Grade) => name.startsWith("habit-");

const isSolved = ({ grades, isComplete }: RunResult) =>
  isComplete && grades.every((grade) => grade.isPass || isHabit(grade));

export const printReport = (results: readonly RunResult[]) => {
  const complete = results.filter(({ isComplete }) => isComplete);
  const grades = complete.flatMap((result) => result.grades);
  const ids = [...new Set(results.map(({ id }) => id))].toSorted();

  console.log(
    "\nCase                      Solved  Checks         Failed checks"
  );

  for (const id of ids) {
    const runs = results.filter((result) => result.id === id);
    const all = runs.flatMap((run) => run.grades);

    const failed = Map.groupBy(
      all.filter(({ isPass }) => !isPass),
      ({ name }) => name
    );

    console.log(
      `${id.padEnd(26)}${`${String(runs.filter(isSolved).length)}/${String(runs.length)}`.padEnd(8)}${percent(all).padEnd(15)}${[...failed].map(([name, list]) => `${name}×${String(list.length)}`).join(", ")}`
    );
  }

  const cost = results.reduce((sum, { costUsd }) => sum + costUsd, 0);

  console.log(
    `\nSolved: ${String(results.filter(isSolved).length)}/${String(results.length)}   Task checks: ${percent(grades.filter((grade) => !isHabit(grade)))}   Habit checks: ${percent(grades.filter(isHabit))}   List price: $${cost.toFixed(2)}`
  );
};
