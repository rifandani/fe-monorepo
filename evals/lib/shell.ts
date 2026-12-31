import { spawn } from "node:child_process";
import { createWriteStream } from "node:fs";

interface ShellOptions {
  readonly cwd: string;
  readonly env?: NodeJS.ProcessEnv;
  readonly stdoutFile?: string;
  readonly timeoutMs?: number;
}

interface ShellResult {
  readonly exitCode: number;
  readonly output: string;
  readonly isTimedOut: boolean;
}

const killGroup = (pid: number) => {
  try {
    process.kill(-pid, "SIGKILL");
  } catch (error) {
    console.error(`Could not stop process group ${String(pid)}:`, error);
  }
};

export const shell = async (
  program: string,
  args: readonly string[],
  { cwd, env = process.env, stdoutFile, timeoutMs = 600_000 }: ShellOptions
): Promise<ShellResult> => {
  const { promise, resolve } = Promise.withResolvers<ShellResult>();

  const child = spawn(program, args, {
    cwd,
    detached: true,
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });

  const chunks: Buffer[] = [];
  let isTimedOut = false;

  const collect = (chunk: Buffer) => {
    chunks.push(chunk);
  };

  if (stdoutFile === undefined) {
    child.stdout.on("data", collect);
  } else {
    child.stdout.pipe(createWriteStream(stdoutFile));
  }

  child.stderr.on("data", collect);

  const timer = setTimeout(() => {
    isTimedOut = true;

    if (child.pid !== undefined) {
      killGroup(child.pid);
    }

    child.stdout.destroy();
    child.stderr.destroy();
  }, timeoutMs);

  const finish = (exitCode: number) => {
    clearTimeout(timer);
    resolve({
      exitCode,
      isTimedOut,
      output: Buffer.concat(chunks).toString("utf-8"),
    });
  };

  child.on("error", (error) => {
    chunks.push(Buffer.from(error.message));
    finish(127);
  });
  child.on("close", (code) => {
    finish(code ?? 128);
  });

  return await promise;
};

export const mustRun = async (
  program: string,
  args: readonly string[],
  options: ShellOptions
) => {
  const result = await shell(program, args, options);

  if (result.exitCode !== 0) {
    throw new Error(
      `${program} ${args.join(" ")} failed (exit ${String(result.exitCode)}):\n${result.output.slice(-2000)}`
    );
  }

  return result.output;
};
