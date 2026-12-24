import { getSubjectBySlug, SUBJECTS } from '@/lib/data/subjects';
import { Question, QuestionDifficulty, QuestionType, Subject, SubjectSlug, UserProfile, UserRole } from '@/lib/types';

/**
 * Firebase Firestore ve Firebase Authentication entegrasyonuna hazır
 * depo (repository) arayüzleri. Sonraki aşamalarda bu arayüzleri uygulayan
 * Firestore servisleri eklenerek UI katmanı değiştirilmeden canlı veriye geçilir.
 */
export interface SubjectRepository {
  getAllSubjects(): Promise<Subject[]>;
  getSubjectBySlug(slug: SubjectSlug): Promise<Subject | null>;
}

export interface QuestionFilter {
  subjectSlug: SubjectSlug;
  topicId?: string;
  difficulty?: QuestionDifficulty;
  type?: QuestionType;
}

export interface QuestionRepository {
  listQuestions(filter: QuestionFilter): Promise<Question[]>;
  createQuestion(question: Omit<Question, 'id' | 'createdAt'>): Promise<Question>;
}

export interface AuthRepository {
  signInWithEmail(email: string, password: string, role: UserRole): Promise<UserProfile>;
  signOut(): Promise<void>;
  getCurrentUser(): Promise<UserProfile | null>;
}

export interface CurriculumRepository {
  getAllSubjects(): Promise<Subject[]>;
  addTopic(input: import('@/lib/types').CreateTopicInput): Promise<import('@/lib/services/curriculum-repository').CurriculumActionResult<unknown>>;
  addOutcome(input: import('@/lib/types').CreateOutcomeInput): Promise<import('@/lib/services/curriculum-repository').CurriculumActionResult<unknown>>;
}

class LocalSubjectRepository implements SubjectRepository {
  async getAllSubjects(): Promise<Subject[]> {
    return SUBJECTS;
  }

  async getSubjectBySlug(slug: SubjectSlug): Promise<Subject | null> {
    return getSubjectBySlug(slug) ?? null;
  }
}

export const subjectRepository: SubjectRepository = new LocalSubjectRepository();
