import type { ActionFunctionArgs } from 'react-router';

/**
 * Debug Log API - 클라이언트 로그를 터미널에 출력
 * POST /api/debuglog
 */
export async function action({ request }: ActionFunctionArgs) {
  // 개발 환경에서만 동작
  if (process.env.NODE_ENV !== 'development') {
    return new Response('Not available in production', { status: 404 });
  }

  try {
    const logEntry = await request.json();
    const { timestamp, level, category, message, data } = logEntry;

    // 터미널에 색상 출력을 위한 ANSI 코드
    const colors = {
      info: '\x1b[36m',    // Cyan
      warn: '\x1b[33m',    // Yellow
      error: '\x1b[31m',   // Red
      debug: '\x1b[35m',   // Magenta
      reset: '\x1b[0m'     // Reset
    };

    const color = colors[level as keyof typeof colors] || colors.info;
    const emoji = {
      info: '📝',
      warn: '⚠️',
      error: '❌',
      debug: '🔍'
    }[level] || '📄';

    const formattedTime = new Date(timestamp).toLocaleTimeString('ko-KR');
    const baseMessage = `${emoji} [${formattedTime}] [CLIENT-${category.toUpperCase()}] ${message}`;
    
    // 터미널 출력
    if (data) {
      console.log(`${color}${baseMessage}${colors.reset}`, data);
    } else {
      console.log(`${color}${baseMessage}${colors.reset}`);
    }

    return new Response('OK', { status: 200 });
  } catch (error) {
    console.error('❌ Debug log API error:', error);
    return new Response('Error processing log', { status: 500 });
  }
}