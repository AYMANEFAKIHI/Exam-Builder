import { Router, Response } from 'express';
import { AuthRequest, authenticateToken } from '../middleware/auth';

const router = Router();

// POST /api/ai/chat → forwards to Groq so the key never reaches the browser
router.post('/chat', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { messages } = req.body;
  const valid = Array.isArray(messages) && messages.length > 0 && messages.length <= 50 &&
    messages.every((m: any) => ['system', 'user', 'assistant'].includes(m?.role) && typeof m.content === 'string') &&
    JSON.stringify(messages).length <= 100_000;
  if (!valid) return res.status(400).json({ success: false, error: 'Invalid messages' });
  if (!process.env.GROQ_API_KEY) return res.status(503).json({ success: false, error: 'GROQ_API_KEY is not set on the server' });

  try {
    const groq = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
        temperature: 0.7,
        reasoning_effort: 'low',
        max_completion_tokens: 6000,
        messages: messages.map(({ role, content }: any) => ({ role, content })),
      }),
      signal: AbortSignal.timeout(30_000),
    });
    const data: any = await groq.json();
    if (!groq.ok) return res.status(502).json({ success: false, error: data?.error?.message || `Groq API error: ${groq.status}` });
    res.json({ success: true, data: { content: data.choices?.[0]?.message?.content || '' } });
  } catch (err) {
    console.error('AI error:', err);
    res.status(502).json({ success: false, error: 'AI service unavailable' });
  }
});

export default router;
