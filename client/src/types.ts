// User Types
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  institution?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  institution?: string;
}

// Exam Component Types - full list
export type ComponentType =
  | 'text' | 'table' | 'qcm' | 'image' | 'header' | 'trueFalse'
  | 'fillInBlanks' | 'writingArea' | 'exerciseHeader' | 'pageBreak'
  | 'geometry' | 'timeline' | 'matching'
  | 'wordBank' | 'shortAnswer' | 'numberedList' | 'readingPassage'
  | 'mathFormula' | 'diagramLabeling' | 'graphAxes' | 'twoColumn'
  | 'ordering' | 'audio' | 'qrCode' | 'rubric' | 'scratchpad'
  | 'conditionalSection' | 'selfAssessment' | 'dictation';

export interface BaseComponent {
  id: string;
  type: ComponentType;
  order: number;
  isFavorite?: boolean; // For question bank favorites
}

export interface HeaderComponent extends BaseComponent {
  type: 'header';
  logo?: string;
  examTitle: string;
  academicYear: string;
  semester: string;
  duration: string;
  studentFields: {
    name: boolean;
    firstName: boolean;
    classGroup: boolean;
  };
  noteBene?: string; // NB field for special instructions
}

export interface TextComponent extends BaseComponent {
  type: 'text';
  content: string;
  points?: number;
  latex?: boolean;
}

export interface TableComponent extends BaseComponent {
  type: 'table';
  rows: number;
  columns: number;
  headers: string[];
  data: string[][];
  points?: number;
}

export interface QCMOption {
  id: string;
  text: string;
  isCorrect?: boolean;
  latex?: boolean;
}

export interface QCMComponent extends BaseComponent {
  type: 'qcm';
  question: string;
  options: QCMOption[];
  multipleAnswers: boolean;
  points?: number;
  latex?: boolean;
  columns?: 1 | 2; // Multi-column layout for options
}

export interface ImageComponent extends BaseComponent {
  type: 'image';
  imageUrl: string;
  caption?: string;
  width?: number;
  height?: number;
}

export interface TrueFalseStatement {
  id: string;
  text: string;
  latex?: boolean;
}

export interface TrueFalseComponent extends BaseComponent {
  type: 'trueFalse';
  statements: TrueFalseStatement[];
  displayStyle: 'circles' | 'letters'; // Cercles ou Lettres V/F
  points?: number;
}

export interface FillInBlanksComponent extends BaseComponent {
  type: 'fillInBlanks';
  content: string; // Text with [word] for blanks
  points?: number;
  latex?: boolean;
}

export interface WritingAreaComponent extends BaseComponent {
  type: 'writingArea';
  lineCount: number; // Number of lines (5, 10, 20, etc.)
  lineStyle: 'ruled' | 'grid'; // Lignes or Carreaux
  points?: number;
}

export interface ExerciseHeaderComponent extends BaseComponent {
  type: 'exerciseHeader';
  exerciseNumber: number;
  title: string;
  points: number;
}

// Page Break Component
export interface PageBreakComponent extends BaseComponent {
  type: 'pageBreak';
}

// Geometry Block - Grid paper for math drawings
export interface GeometryComponent extends BaseComponent {
  type: 'geometry';
  gridType: 'millimeter' | 'dots' | 'squares' | 'isometric';
  width: number;  // in mm
  height: number; // in mm
  instructions?: string;
  points?: number;
}

// Timeline Block - Historical events on a horizontal line
export interface TimelineEvent {
  id: string;
  date: string;
  label: string;
  showDate: boolean; // If false, student must fill in
  showLabel: boolean; // If false, student must fill in
}

export interface TimelineComponent extends BaseComponent {
  type: 'timeline';
  title?: string;
  startYear: number;
  endYear: number;
  events: TimelineEvent[];
  points?: number;
}

// Matching Block - Two columns to match
export interface MatchingItem {
  id: string;
  text: string;
}

export interface MatchingComponent extends BaseComponent {
  type: 'matching';
  title?: string;
  leftColumn: MatchingItem[];
  rightColumn: MatchingItem[];
  instructions?: string;
  shuffleRight: boolean; // Mélanger la colonne de droite
  points?: number;
}

export type ExamComponent =
  | HeaderComponent | TextComponent | TableComponent | QCMComponent | ImageComponent
  | TrueFalseComponent | FillInBlanksComponent | WritingAreaComponent | ExerciseHeaderComponent
  | PageBreakComponent | GeometryComponent | TimelineComponent | MatchingComponent
  | WordBankComponent | ShortAnswerComponent | NumberedListComponent | ReadingPassageComponent
  | MathFormulaComponent | DiagramLabelingComponent | GraphAxesComponent | TwoColumnComponent
  | OrderingComponent | AudioComponent | QRCodeComponent | RubricComponent | ScratchpadComponent
  | ConditionalSectionComponent | SelfAssessmentComponent | DictationComponent;

// Exam Types
export interface Exam {
  id: string;
  userId: string;
  title: string;
  components: ExamComponent[];
  totalPoints: number;
  createdAt: Date;
  updatedAt: Date;
  tags?: string[];
}

export interface CreateExamDto {
  title: string;
  components: ExamComponent[];
  tags?: string[];
}

export interface UpdateExamDto {
  title?: string;
  components?: ExamComponent[];
  tags?: string[];
}

// Question Bank Types
export interface QuestionBankItem {
  id: string;
  userId: string;
  component: ExamComponent;
  tags: string[];
  difficulty?: 'easy' | 'medium' | 'hard';
  subject?: string;
  createdAt: Date;
  usageCount: number;
}

export interface CreateQuestionDto {
  component: ExamComponent;
  tags: string[];
  difficulty?: 'easy' | 'medium' | 'hard';
  subject?: string;
}

// Template Types
export interface Template {
  id: string;
  userId: string;
  name: string;
  description?: string;
  headerComponent: HeaderComponent;
  isPublic: boolean;
  createdAt: Date;
  usageCount: number;
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// PDF Export Types
export interface PDFExportOptions {
  format: 'A4' | 'Letter';
  orientation: 'portrait' | 'landscape';
  includeAnswers: boolean;
  correctionGrid: boolean;
  hidePoints?: boolean; // Mode "Examen Blanc"
  watermark?: string; // Filigrane (BROUILLON, CONFIDENTIEL, etc.)
  autoNumbering?: boolean; // Numérotation automatique
}

export interface CorrectionGrid {
  examId: string;
  components: Array<{
    componentId: string;
    maxPoints: number;
    studentPoints?: number;
    comments?: string;
  }>;
  totalPoints: number;
  studentScore?: number;
}

// ─── NEW COMPONENTS ───────────────────────────────────────────────────────────

// Word Bank
export interface WordBankComponent extends BaseComponent {
  type: 'wordBank';
  words: string[];
  instruction?: string;
  points?: number;
}

// Short Answer
export interface ShortAnswerComponent extends BaseComponent {
  type: 'shortAnswer';
  question: string;
  lineCount: number; // 1 or 2
  points?: number;
  latex?: boolean;
}

// Numbered List
export interface NumberedListComponent extends BaseComponent {
  type: 'numberedList';
  title?: string;
  items: string[];
  style: 'decimal' | 'alpha' | 'roman';
  points?: number;
}

// Reading Passage
export interface ReadingPassageComponent extends BaseComponent {
  type: 'readingPassage';
  title?: string;
  content: string;
  source?: string;
  lineNumbering: boolean;
}

// Math Formula (centered display)
export interface MathFormulaComponent extends BaseComponent {
  type: 'mathFormula';
  formula: string;
  caption?: string;
  points?: number;
}

// Diagram Labeling
export interface DiagramLabelingComponent extends BaseComponent {
  type: 'diagramLabeling';
  imageUrl: string;
  caption?: string;
  zones: { id: string; x: number; y: number; label?: string; showLabel: boolean }[];
  points?: number;
}

// Graph / Coordinate Axes
export interface GraphAxesComponent extends BaseComponent {
  type: 'graphAxes';
  xLabel: string;
  yLabel: string;
  xMin: number; xMax: number;
  yMin: number; yMax: number;
  gridStep: number;
  width: number;
  height: number;
  instructions?: string;
  points?: number;
}

// Two-Column Layout
export interface TwoColumnComponent extends BaseComponent {
  type: 'twoColumn';
  leftComponents: ExamComponent[];
  rightComponents: ExamComponent[];
}

// Ordering / Sequencing
export interface OrderingComponent extends BaseComponent {
  type: 'ordering';
  question?: string;
  items: { id: string; text: string }[];
  points?: number;
}

// Audio Component
export interface AudioComponent extends BaseComponent {
  type: 'audio';
  instruction: string;
  listensAllowed: number;
  transcriptHidden: boolean;
  audioLabel?: string;
  points?: number;
}

// QR Code
export interface QRCodeComponent extends BaseComponent {
  type: 'qrCode';
  url: string;
  caption?: string;
  size: number;
}

// Rubric
export interface RubricCriterion {
  id: string;
  label: string;
  maxPoints: number;
  descriptors: string[];
}
export interface RubricComponent extends BaseComponent {
  type: 'rubric';
  title?: string;
  criteria: RubricCriterion[];
  levels: string[];
}

// Scratchpad (calculation zone)
export interface ScratchpadComponent extends BaseComponent {
  type: 'scratchpad';
  label: string;
  height: number;
  gridStyle: 'dots' | 'squares' | 'blank';
}

// Conditional Section (OR exercise)
export interface ConditionalSectionComponent extends BaseComponent {
  type: 'conditionalSection';
  instruction: string;
  separator: 'OU' | 'OR' | 'أو';
  leftTitle: string;
  rightTitle: string;
  leftPoints: number;
  rightPoints: number;
}

// Self-Assessment Grid
export interface SelfAssessmentComponent extends BaseComponent {
  type: 'selfAssessment';
  title?: string;
  criteria: { id: string; label: string }[];
  levels: string[];
  points?: number;
}

// Dictation block
export interface DictationComponent extends BaseComponent {
  type: 'dictation';
  instruction: string;
  lineCount: number;
  points?: number;
}
