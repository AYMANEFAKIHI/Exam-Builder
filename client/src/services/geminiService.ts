import type { ExamComponent } from '../types';

// Models tried in order until one works
const GEMINI_MODELS = [
  'gemini-1.5-flash',
  'gemini-1.5-flash-latest',
  'gemini-pro',
  'gemini-1.0-pro',
];

const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

function getApiKey(): string {
  const key = import.meta.env.VITE_GEMINI_API_KEY;
  if (!key) throw new Error('VITE_GEMINI_API_KEY is not set in your client/.env file');
  return key;
}

async function callGemini(prompt: string): Promise<string> {
  const key = getApiKey();
  let lastError = '';

  for (const model of GEMINI_MODELS) {
    try {
      const res = await fetch(`${BASE_URL}/${model}:generateContent?key=${key}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        const msg = data?.error?.message || `HTTP ${res.status}`;
        // If model not found, try next one
        if (msg.includes('not found') || msg.includes('not supported') || res.status === 404) {
          lastError = msg;
          continue;
        }
        throw new Error(msg);
      }

      return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } catch (err: any) {
      if (err.message?.includes('not found') || err.message?.includes('not supported')) {
        lastError = err.message;
        continue;
      }
      throw err;
    }
  }

  throw new Error(`No working Gemini model found. Last error: ${lastError}`);
}

function cleanJson(raw: string): string {
  return raw.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
}

export interface GeneratedQCM {
  question: string;
  options: { id: string; text: string; isCorrect: boolean }[];
  points: number;
}

export async function generateQCMQuestions(
  subject: string,
  topic: string,
  count: number,
  difficulty: 'easy' | 'medium' | 'hard',
  language: 'fr' | 'en' | 'ar'
): Promise<GeneratedQCM[]> {
  const langNames = { fr: 'French', en: 'English', ar: 'Arabic' };
  const prompt = `You are an expert academic exam creator. Generate ${count} multiple-choice questions (QCM) for the subject "${subject}" on the topic "${topic}". Difficulty: ${difficulty}. Language: ${langNames[language]}.

Return ONLY a JSON array. No explanation. No markdown. Just the raw JSON array.

Each item must have this exact structure:
{"question":"...","options":[{"id":"opt-1","text":"...","isCorrect":false},{"id":"opt-2","text":"...","isCorrect":true},{"id":"opt-3","text":"...","isCorrect":false},{"id":"opt-4","text":"...","isCorrect":false}],"points":2}

Rules: Exactly 4 options per question. Exactly 1 correct answer. All text in ${langNames[language]}.`;

  const raw = await callGemini(prompt);
  return JSON.parse(cleanJson(raw));
}

export async function generateTrueFalseStatements(
  subject: string,
  topic: string,
  count: number,
  language: 'fr' | 'en' | 'ar'
): Promise<{ statements: { id: string; text: string }[]; points: number }> {
  const langNames = { fr: 'French', en: 'English', ar: 'Arabic' };
  const prompt = `Generate ${count} True/False statements for "${subject}" on "${topic}" in ${langNames[language]}.
Return ONLY raw JSON (no markdown):
{"statements":[{"id":"stmt-1","text":"..."},{"id":"stmt-2","text":"..."}],"points":4}
Mix true and false statements.`;
  const raw = await callGemini(prompt);
  return JSON.parse(cleanJson(raw));
}

export async function generateFillInBlanks(
  subject: string,
  topic: string,
  language: 'fr' | 'en' | 'ar'
): Promise<{ content: string; points: number }> {
  const langNames = { fr: 'French', en: 'English', ar: 'Arabic' };
  const prompt = `Generate a fill-in-the-blanks exercise for "${subject}" on "${topic}" in ${langNames[language]}.
Return ONLY raw JSON (no markdown):
{"content":"The [word1] is responsible for [word2] in the cell.","points":4}
Use [word] format for blanks. 3-6 blanks total.`;
  const raw = await callGemini(prompt);
  return JSON.parse(cleanJson(raw));
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export async function chatWithAssistant(
  messages: ChatMessage[],
  examTitle: string,
  existingComponents: ExamComponent[]
): Promise<{ text: string; components?: ExamComponent[] }> {
  const componentSummary = existingComponents.length > 0
    ? existingComponents.map(c => `- ${c.type}${('question' in c) ? ': ' + (c as any).question : ''}${('content' in c && !(c as any).question) ? ': ' + String((c as any).content).slice(0, 50) : ''}`).join('\n')
    : 'No components yet';

  const systemContext = `You are an AI assistant inside "Exam Builder", a web platform for creating academic exams. Help professors create high-quality exam content.

Current exam: "${examTitle}"
Existing components:
${componentSummary}

When the professor asks you to generate exam content, output components in this exact format at the END of your message:
<COMPONENTS>[json array here]</COMPONENTS>

Component JSON examples:
- QCM: {"id":"ai-1","type":"qcm","order":0,"question":"What is photosynthesis?","options":[{"id":"opt-1","text":"A","isCorrect":false},{"id":"opt-2","text":"B","isCorrect":true},{"id":"opt-3","text":"C","isCorrect":false},{"id":"opt-4","text":"D","isCorrect":false}],"multipleAnswers":false,"points":2,"latex":false,"columns":1}
- Text: {"id":"ai-2","type":"text","order":1,"content":"Answer the following questions.","points":0,"latex":false}
- TrueFalse: {"id":"ai-3","type":"trueFalse","order":2,"statements":[{"id":"s-1","text":"The Earth is flat.","latex":false}],"displayStyle":"circles","points":2}
- ExerciseHeader: {"id":"ai-4","type":"exerciseHeader","order":3,"exerciseNumber":1,"title":"Comprehension","points":5}
- FillInBlanks: {"id":"ai-5","type":"fillInBlanks","order":4,"content":"The [mitochondria] is the powerhouse of the [cell].","points":2,"latex":false}

Respond in the same language the professor writes in. Be concise, pedagogical, and helpful.`;

  const history = messages.map(m => `${m.role === 'user' ? 'Professor' : 'Assistant'}: ${m.content}`).join('\n\n');
  const fullPrompt = `${systemContext}\n\nConversation:\n${history}`;

  const raw = await callGemini(fullPrompt);

  const componentMatch = raw.match(/<COMPONENTS>([\s\S]*?)<\/COMPONENTS>/);
  let components: ExamComponent[] | undefined;
  const text = raw.replace(/<COMPONENTS>[\s\S]*?<\/COMPONENTS>/g, '').trim();

  if (componentMatch) {
    try {
      const parsed = JSON.parse(componentMatch[1].trim());
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      components = arr.map((c: any, i: number) => ({
        ...c,
        id: `ai-${Date.now()}-${i}`,
        order: existingComponents.length + i,
      })) as ExamComponent[];
    } catch {
      // ignore
    }
  }

  return { text, components };
}
