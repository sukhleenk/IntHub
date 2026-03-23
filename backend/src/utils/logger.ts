import winston from 'winston';
import 'winston-daily-rotate-file';
import { supabase } from '../config/database';

const { combine, timestamp, printf, colorize, errors } = winston.format;

const logFormat = printf(({ level, message, timestamp: ts, stack, ...meta }) => {
  const metaStr = Object.keys(meta).length ? `\n  meta: ${JSON.stringify(meta)}` : '';
  return `[${ts}] ${level}: ${stack || message}${metaStr}`;
});

// Transport: rotate log files daily
const fileTransport = new winston.transports.DailyRotateFile({
  filename: 'logs/inthub-%DATE%.log',
  datePattern: 'YYYY-MM-DD',
  maxFiles: '7d',
  maxSize: '20m',
  format: combine(timestamp(), errors({ stack: true }), logFormat),
});

// Transport: console (colorized)
const consoleTransport = new winston.transports.Console({
  format: combine(
    colorize(),
    timestamp({ format: 'HH:mm:ss' }),
    errors({ stack: true }),
    logFormat
  ),
});

export const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  transports: [consoleTransport, fileTransport],
  exitOnError: false,
});

// Also persist logs to Supabase for the dashboard UI
export async function persistLog(
  level: 'info' | 'warn' | 'error' | 'debug',
  message: string,
  metadata?: Record<string, unknown>
) {
  try {
    await supabase.from('logs').insert({
      level,
      message,
      metadata: metadata ?? {},
    });
  } catch {
    // Silently fail — we never want logging to crash the app
  }
}

export function log(
  level: 'info' | 'warn' | 'error' | 'debug',
  message: string,
  metadata?: Record<string, unknown>
) {
  logger[level](message, metadata);
  if (level !== 'debug') {
    persistLog(level, message, metadata);
  }
}
