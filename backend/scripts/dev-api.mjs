import { spawn } from 'node:child_process';
import ts from 'typescript';

process.env.PORT = process.env.DEV_API_PORT || '8000';
process.env.HOST = process.env.DEV_HOST === '127.0.0.2' ? '127.0.0.2' : '127.0.0.1';
process.env.FRONTEND_ORIGIN = process.env.DEV_FRONTEND_ORIGIN || `http://${process.env.HOST}:3000`;

// TypeScript emits the decorator metadata required by Nest's dependency injection.
const config = ts.findConfigFile(process.cwd(), ts.sys.fileExists, 'tsconfig.build.json');
if (!config) throw new Error('Cannot find tsconfig.build.json');

let server;
let stopping = false;
let restartPending = false;

function restartServer() {
  if (stopping) return;
  if (server) {
    restartPending = true;
    server.kill();
    return;
  }
  server = spawn(process.execPath, ['dist/main.js'], {
    stdio: 'inherit',
    env: { ...process.env, NODE_ENV: 'development' },
    windowsHide: true,
  });
  server.on('exit', () => {
    server = undefined;
    if (restartPending && !stopping) {
      restartPending = false;
      restartServer();
    }
  });
  server.on('error', (error) => console.error(error));
}

const host = ts.createWatchCompilerHost(config, {}, ts.sys,
  ts.createSemanticDiagnosticsBuilderProgram,
  (diagnostic) => console.error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')),
  (diagnostic) => console.log(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')));

host.afterProgramCreate = (builder) => {
  const program = builder.getProgram();
  const diagnostics = ts.getPreEmitDiagnostics(program);
  if (diagnostics.length) {
    console.error(ts.formatDiagnosticsWithColorAndContext(diagnostics, {
      getCurrentDirectory: ts.sys.getCurrentDirectory,
      getCanonicalFileName: (file) => file,
      getNewLine: () => ts.sys.newLine,
    }));
    return;
  }
  const result = program.emit();
  if (result.emitSkipped || result.diagnostics.length) {
    console.error('TypeScript emit failed');
    return;
  }
  console.log('TypeScript compiled successfully. Restarting SocialOne API.');
  restartServer();
};

const watcher = ts.createWatchProgram(host);
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    stopping = true;
    watcher.close();
    server?.kill();
    process.exit(0);
  });
}
