export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogEntry {
  level: LogLevel;
  event: string;
  timestamp: string;
  context?: Record<string, unknown>;
}

export interface LoggerPort {
  debug: (event: string, context?: Record<string, unknown>) => void;
  info: (event: string, context?: Record<string, unknown>) => void;
  warn: (event: string, context?: Record<string, unknown>) => void;
  error: (event: string, context?: Record<string, unknown>) => void;
}

export interface TelemetrySink {
  emit: (entry: LogEntry) => void;
}

const defaultSink: TelemetrySink = {
  emit(entry) {
    if (entry.level === 'error') {
      console.error(`[${entry.event}]`, entry.context ?? '');
    } else if (entry.level === 'warn') {
      console.warn(`[${entry.event}]`, entry.context ?? '');
    }
  },
};

let activeSink: TelemetrySink = defaultSink;

export function setTelemetrySink(sink: TelemetrySink): void {
  activeSink = sink;
}

export function resetTelemetrySink(): void {
  activeSink = defaultSink;
}

function writeLog(level: LogLevel, event: string, context?: Record<string, unknown>): void {
  activeSink.emit({
    level,
    event,
    timestamp: new Date().toISOString(),
    context,
  });
}

export const logger: LoggerPort = {
  debug: (event, context) => writeLog('debug', event, context),
  info: (event, context) => writeLog('info', event, context),
  warn: (event, context) => writeLog('warn', event, context),
  error: (event, context) => writeLog('error', event, context),
};
