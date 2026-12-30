import type { ExamComponent } from '../types';
import api from '../lib/api';
import i18n from '../i18n';

// AI calls go through our server, which holds the Groq key (server/src/routes/ai.ts)
type AiMessage = { role: 'system' | 'user' | 'assistant'; content: string };

async function callAi(messages: AiMessage[]): Promise<string> {
  try {
    const { data } = await api.post('/api/ai/chat', { messages });
    return data.data.content;
  } catch (error: any) {
    if (error.response?.status === 429) throw new Error(i18n.t('ai.dailyLimit'));
    throw new Error(error.response?.data?.error || error.message);
  }
}

const callGroq = (system: string, user: string) =>
  callAi([{ role: 'system', content: system }, { role: 'user', content: user }]);

function cleanJson(raw: string): string {
  return raw.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
}

// ── QCM Generation ────────────────────────────────────────────────────────────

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

  const system = `You are an expert academic exam creator. You ONLY output raw valid JSON arrays. No explanation, no markdown, no backticks. Just the JSON array.`;

  const user = `Generate ${count} multiple-choice questions for subject "${subject}", topic "${topic}".
Difficulty: ${difficulty}. Language: ${langNames[language]}.

Output a JSON array where each item is:
{"question":"...","options":[{"id":"opt-1","text":"...","isCorrect":false},{"id":"opt-2","text":"...","isCorrect":true},{"id":"opt-3","text":"...","isCorrect":false},{"id":"opt-4","text":"...","isCorrect":false}],"points":2}

Rules:
- Exactly 4 options each
- Exactly 1 correct answer
- All text in ${langNames[language]}
- Academically rigorous`;

  const raw = await callGroq(system, user);
  return JSON.parse(cleanJson(raw));
}

// ── True/False Generation ─────────────────────────────────────────────────────

export async function generateTrueFalseStatements(
  subject: string,
  topic: string,
  count: number,
  language: 'fr' | 'en' | 'ar'
): Promise<{ statements: { id: string; text: string }[]; points: number }> {
  const langNames = { fr: 'French', en: 'English', ar: 'Arabic' };

  const system = `You are an expert academic exam creator. You ONLY output raw valid JSON. No explanation, no markdown, no backticks.`;

  const user = `Generate ${count} True/False statements for subject "${subject}", topic "${topic}" in ${langNames[language]}.

Output raw JSON:
{"statements":[{"id":"stmt-1","text":"..."},{"id":"stmt-2","text":"..."}],"points":4}

Mix true and false. Make them academically meaningful. All text in ${langNames[language]}.`;

  const raw = await callGroq(system, user);
  return JSON.parse(cleanJson(raw));
}

// ── Fill-in-the-Blanks Generation ─────────────────────────────────────────────

export async function generateFillInBlanks(
  subject: string,
  topic: string,
  language: 'fr' | 'en' | 'ar'
): Promise<{ content: string; points: number }> {
  const langNames = { fr: 'French', en: 'English', ar: 'Arabic' };

  const system = `You are an expert academic exam creator. You ONLY output raw valid JSON. No explanation, no markdown, no backticks.`;

  const user = `Generate a fill-in-the-blanks exercise for subject "${subject}", topic "${topic}" in ${langNames[language]}.

Output raw JSON:
{"content":"The [mitochondria] is the powerhouse of the [cell].","points":4}

Rules:
- Use [word] format for blanks
- 3 to 6 blanks total
- Meaningful academic passage
- All text in ${langNames[language]}`;

  const raw = await callGroq(system, user);
  return JSON.parse(cleanJson(raw));
}

// ── Chat Assistant ─────────────────────────────────────────────────────────────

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
    ? existingComponents.map(c =>
        `- ${c.type}${('question' in c) ? ': ' + (c as any).question : ''}${('content' in c && !(c as any).question) ? ': ' + String((c as any).content).slice(0, 60) : ''}`
      ).join('\n')
    : 'No components yet';

  const system = `You are an expert AI assistant embedded in "Exam Builder", a platform where professors create academic exams.

Current exam: "${examTitle}"
Existing components:
${componentSummary}

You help professors create high-quality exam content. When asked to generate components, append them at the END of your reply using this exact format:
<COMPONENTS>[json array]</COMPONENTS>

Component JSON examples:
- QCM: {"id":"ai-1","type":"qcm","order":0,"question":"What is X?","options":[{"id":"opt-1","text":"A","isCorrect":false},{"id":"opt-2","text":"B","isCorrect":true},{"id":"opt-3","text":"C","isCorrect":false},{"id":"opt-4","text":"D","isCorrect":false}],"multipleAnswers":false,"points":2,"latex":false,"columns":1}
- Text: {"id":"ai-2","type":"text","order":1,"content":"Instructions here.","points":0,"latex":false}
- TrueFalse: {"id":"ai-3","type":"trueFalse","order":2,"statements":[{"id":"s-1","text":"Statement.","latex":false}],"displayStyle":"circles","points":2}
- ExerciseHeader: {"id":"ai-4","type":"exerciseHeader","order":3,"exerciseNumber":1,"title":"Exercise title","points":10}
- FillInBlanks: {"id":"ai-5","type":"fillInBlanks","order":4,"content":"The [word] fills the blank.","points":2,"latex":false}

Always respond in the same language the professor uses. Be concise and pedagogically sound.`;

  const groqMessages = messages.map(m => ({
    role: m.role,
    content: m.content,
  }));

  const raw = await callAi([{ role: 'system', content: system }, ...groqMessages]);

  const componentMatch = raw.match(/<COMPONENTS>([\s\S]*?)<\/COMPONENTS>/);
  const text = raw.replace(/<COMPONENTS>[\s\S]*?<\/COMPONENTS>/g, '').trim();
  let components: ExamComponent[] | undefined;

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
      // ignore parse errors
    }
  }

  return { text, components };
}

// ── AI Exam Validator ─────────────────────────────────────────────────────────

export interface ValidationIssue {
  severity: 'error' | 'warning' | 'info';
  componentIndex?: number;
  message: string;
}

export interface ValidationResult {
  score: number; // 0-100 quality score
  issues: ValidationIssue[];
  suggestions: string[];
}

export async function validateExam(
  title: string,
  components: any[]
): Promise<ValidationResult> {
  const summary = components.map((c, i) => ({
    index: i,
    type: c.type,
    points: c.points || 0,
    question: c.question || c.content || c.title || '',
    optionsCount: c.options?.length || 0,
    statementsCount: c.statements?.length || 0,
  }));

  const totalPoints = components.reduce((s, c) => s + (c.points || 0), 0);

  const system = `You are an expert academic exam quality reviewer. You ONLY output raw valid JSON. No markdown, no explanation.`;

  const user = `Review this exam titled "${title}" with ${components.length} components and ${totalPoints} total points.

Component summary:
${JSON.stringify(summary, null, 2)}

Output raw JSON:
{
  "score": 85,
  "issues": [
    {"severity": "error", "componentIndex": 2, "message": "QCM has no correct answer marked"},
    {"severity": "warning", "componentIndex": 0, "message": "Header is missing academic year"},
    {"severity": "info", "message": "Consider adding an exercise header to structure sections"}
  ],
  "suggestions": [
    "Add a writing area for open-ended responses",
    "Balance points distribution more evenly"
  ]
}

Severity rules:
- "error": critical issue that breaks the exam (no correct answer, empty question, 0 total points)
- "warning": quality issue (missing points, very short question, single option)
- "info": improvement suggestion

Score 0-100 based on: completeness, point balance, variety of question types, clarity.`;

  const raw = await callGroq(system, user);
  return JSON.parse(cleanJson(raw));
}

// ── Answer Key Generator ──────────────────────────────────────────────────────

export interface AnswerKeyItem {
  componentIndex: number;
  type: string;
  question: string;
  answer: string;
  points: number;
}

export async function generateAnswerKey(
  title: string,
  components: any[]
): Promise<AnswerKeyItem[]> {
  const questionComponents = components
    .map((c, i) => ({ index: i, ...c }))
    .filter(c => ['qcm', 'trueFalse', 'fillInBlanks', 'text', 'matching'].includes(c.type));

  if (questionComponents.length === 0) return [];

  const system = `You are an expert exam answer key generator. You ONLY output raw valid JSON arrays. No markdown.`;

  const user = `Generate an answer key for exam "${title}".

Questions:
${JSON.stringify(questionComponents.map(c => ({
  index: c.index,
  type: c.type,
  question: c.question || c.content || c.title || '',
  points: c.points || 0,
  options: c.options,
  statements: c.statements,
  leftColumn: c.leftColumn,
  rightColumn: c.rightColumn,
})), null, 2)}

Output a JSON array:
[
  {"componentIndex": 0, "type": "qcm", "question": "What is X?", "answer": "B) The correct option text", "points": 2},
  {"componentIndex": 1, "type": "trueFalse", "question": "True/False", "answer": "1. Vrai | 2. Faux | 3. Vrai", "points": 3},
  {"componentIndex": 2, "type": "fillInBlanks", "question": "Fill in blanks", "answer": "[word1] = photosynthèse | [word2] = chlorophylle", "points": 2}
]

For QCM: identify which option is correct. For trueFalse: mark each statement V or F. For fillInBlanks: provide the missing words. For matching: show correct pairs.`;

  const raw = await callGroq(system, user);
  return JSON.parse(cleanJson(raw));
}

// ── Question Variations (anti-cheating) ──────────────────────────────────────

export async function generateQuestionVariations(
  question: string,
  options: any[],
  count: number,
  language: 'fr' | 'en' | 'ar'
): Promise<GeneratedQCM[]> {
  const langNames = { fr: 'French', en: 'English', ar: 'Arabic' };

  const system = `You are an expert academic exam creator. You ONLY output raw valid JSON arrays. No markdown.`;

  const user = `Create ${count} variations of this QCM question for anti-cheating purposes.

Original: "${question}"
Options: ${JSON.stringify(options)}
Language: ${langNames[language]}

Output a JSON array of ${count} variations, each with the same concept but different phrasing/numbers/examples:
[{"question":"...","options":[{"id":"opt-1","text":"...","isCorrect":false},{"id":"opt-2","text":"...","isCorrect":true},{"id":"opt-3","text":"...","isCorrect":false},{"id":"opt-4","text":"...","isCorrect":false}],"points":2}]

Each variation must test the same knowledge but be different enough to prevent copying.`;

  const raw = await callGroq(system, user);
  return JSON.parse(cleanJson(raw));
}
