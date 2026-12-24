export enum UserRole {
  STUDENT = 'student',
  TEACHER = 'teacher',
}

export enum QuestionDifficulty {
  EASY = 'easy',
  MEDIUM = 'medium',
  HARD = 'hard',
}

export enum QuestionType {
  TOPIC_BASED = 'topic_based',
  NEXT_GEN = 'next_gen',
}

export type BuiltInSubjectSlug =
  | 'matematik'
  | 'fen-bilimleri'
  | 'turkce'
  | 'sosyal-bilgiler'
  | 'ingilizce'
  | 'din-kulturu';

export type SubjectSlug = BuiltInSubjectSlug | (string & {});

export type SubjectIconKey =
  | 'calculator'
  | 'flask'
  | 'book-open'
  | 'globe'
  | 'languages'
  | 'landmark';

export interface GradeLevelItem {
  id: string;
  level: number;
  label: string;
  description: string;
  order: number;
  isActive: boolean;
  source?: 'curriculum' | 'custom';
}

export interface LearningOutcome {
  id: string;
  code: string;
  gradeLevel?: number;
  subjectSlug: SubjectSlug;
  unitId: string;
  topicId: string;
  text: string;
  source: 'curriculum' | 'custom';
  createdAt?: string;
}

export interface Topic {
  id: string;
  gradeLevel?: number;
  subjectSlug: SubjectSlug;
  unitId: string;
  order: number;
  title: string;
  description: string;
  subtopics?: string[];
  source?: 'curriculum' | 'custom';
  outcomes?: LearningOutcome[];
}

export interface Unit {
  id: string;
  gradeLevel?: number;
  subjectSlug: SubjectSlug;
  order: number;
  kind: 'Ünite' | 'Tema';
  title: string;
  source?: 'curriculum' | 'custom';
  topics: Topic[];
}

export interface CurriculumSelection {
  gradeLevel?: number;
  subjectSlug: SubjectSlug | '';
  unitId: string;
  topicId: string;
  outcomeId: string;
}

export interface CreateTopicInput {
  gradeLevel?: number;
  subjectSlug: SubjectSlug;
  unitId: string;
  title: string;
  description?: string;
  subtopics?: string[];
}

export interface CreateOutcomeInput {
  gradeLevel?: number;
  subjectSlug: SubjectSlug;
  unitId: string;
  topicId: string;
  code?: string;
  text: string;
}

export interface SubjectAccentTheme {
  iconBg: string;
  iconText: string;
  hoverBorder: string;
  accentText: string;
  softSurface: string;
  ruleColor: string;
}

export interface Subject {
  id: string;
  gradeLevel?: number;
  slug: SubjectSlug;
  name: string;
  shortName: string;
  code: string;
  summary: string;
  iconKey: SubjectIconKey;
  href: string;
  theme: SubjectAccentTheme;
  unitLabel: 'Ünite' | 'Tema';
  unitCount: number;
  topicCount: number;
  outcomeCount: number;
  source?: 'curriculum' | 'custom';
  isActive?: boolean;
  units: Unit[];
  topics: Topic[];
}

export interface QuestionOption {
  key: 'A' | 'B' | 'C' | 'D';
  text: string;
}

export interface Question {
  id: string;
  gradeLevel?: number;
  subjectSlug: SubjectSlug;
  unitId?: string;
  topicId: string;
  outcomeId?: string;
  type: QuestionType;
  difficulty: QuestionDifficulty;
  prompt: string;
  options: QuestionOption[];
  correctOption: 'A' | 'B' | 'C' | 'D';
  explanation: string;
  solutionImageUrl?: string;
  solutionImagePath?: string;
  createdByTeacherId?: string;
  createdAt?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  gradeLevel?: number;
  schoolName?: string;
  createdAt: string;
}

export interface FeatureItem {
  id: string;
  orderLabel: string;
  title: string;
  description: string;
  iconKey: 'layers' | 'sparkles' | 'chart' | 'clipboard';
  href: string;
  ctaLabel: string;
}

export interface NavLinkItem {
  label: string;
  href: string;
}
