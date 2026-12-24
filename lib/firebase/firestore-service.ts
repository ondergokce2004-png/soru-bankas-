import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from './client';
import { handleFirestoreError, OperationType } from './errors';
import { LIMITS } from './schema-constants';
import {
  isAnyFirestoreImageUrl,
  isFirestoreImagePath,
  isFirestoreImageUrl,
  isFirestoreReportImagePath,
  updateQuestionImageVisibility,
} from './question-image-store';
import { normalizeCurriculumTitle } from '@/lib/data/curriculum/builder';

function isAllowedImageUrl(url?: string | null): url is string {
  return Boolean(url && (url.startsWith('https://') || isFirestoreImageUrl(url)));
}

function isAllowedImagePath(path?: string | null): path is string {
  return Boolean(path && (path.startsWith('questions/') || isFirestoreImagePath(path)));
}

function isAllowedReportImageUrl(url?: string | null): url is string {
  return Boolean(url && (url.startsWith('https://') || isAnyFirestoreImageUrl(url)));
}

function isAllowedReportImagePath(path?: string | null): path is string {
  return Boolean(
    path &&
      (path.startsWith('questions/') || isFirestoreImagePath(path) || isFirestoreReportImagePath(path))
  );
}
import {
  DEFAULT_TEACHER_PERMISSIONS,
  emailToInviteId,
  normalizeAccessCode,
  type NextGenSubtype,
  type StudentPermissions,
  type TeacherApprovalStatus,
  type TeacherPermissions,
} from '@/lib/data/next-gen';
import type { GradeLevelItem, SubjectIconKey, SubjectSlug } from '@/lib/types';

export type QuestionDifficultyKey = 'easy' | 'medium' | 'hard';
export type QuestionTypeKey = 'topic_based' | 'next_gen';
export type QuestionVisibilityKey = 'public' | 'private';
export type AnswerOptionKey = 'A' | 'B' | 'C' | 'D';
export type TestStatusKey = 'draft' | 'published';
export type UserAccountRole = 'student' | 'teacher';

export interface FirestoreUserProfile {
  uid: string;
  displayName: string;
  firstName?: string;
  lastName?: string;
  role: UserAccountRole;
  schoolName?: string;
  className?: string;
  branch?: string;
  authProvider?: 'google' | 'password';
  approvalStatus?: TeacherApprovalStatus;
  teacherPermissions?: TeacherPermissions;
  studentPermissions?: StudentPermissions;
  restrictionStart?: Timestamp | null;
  restrictionEnd?: Timestamp | null;
  restrictionReason?: string;
  blockAllDuringRestriction?: boolean;
  accessCodeActivated?: boolean;
  activeAccessCode?: string;
  accessExpiresAt?: Timestamp | null;
  accessActivatedAt?: Timestamp | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface AdminUserListItem extends FirestoreUserProfile {
  email?: string;
}

export interface FirestoreTeacherInvite {
  id: string;
  email: string;
  fullName: string;
  branch?: string;
  className?: string;
  schoolName?: string;
  permissions: TeacherPermissions;
  status: 'pending_signup' | 'claimed';
  claimedByUid?: string;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface TeacherInviteInput {
  email: string;
  fullName: string;
  branch?: string;
  className?: string;
  schoolName?: string;
  permissions?: TeacherPermissions;
}

export interface FirestoreAccessCode {
  code: string;
  note?: string;
  targetEmail?: string;
  maxUses: number;
  usedCount: number;
  isActive: boolean;
  expiresAt?: Timestamp | null;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface AccessCodeInput {
  code: string;
  note?: string;
  targetEmail?: string;
  maxUses: number;
  validDays: number;
}

export interface FirestoreDemoQuestion {
  id: string;
  questionId: string;
  subjectSlug: SubjectSlug;
  subjectName?: string;
  unitId?: string;
  unitTitle?: string;
  topicId?: string;
  topicTitle?: string;
  outcomeCode?: string;
  questionType: QuestionTypeKey;
  nextGenSubtype?: NextGenSubtype;
  difficulty: QuestionDifficultyKey;
  prompt: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: AnswerOptionKey;
  explanation: string;
  imageUrl?: string;
  publishedAt?: Timestamp | null;
  publishedBy: string;
}

export interface FirestoreDemoTopic {
  id: string;
  topicId: string;
  subjectSlug: SubjectSlug;
  subjectName?: string;
  unitId: string;
  unitTitle?: string;
  title: string;
  description?: string;
  publishedAt?: Timestamp | null;
  publishedBy: string;
}

export interface DemoTopicInput {
  topicId: string;
  subjectSlug: SubjectSlug;
  subjectName?: string;
  unitId: string;
  unitTitle?: string;
  title: string;
  description?: string;
}

export interface FirestoreQuestion {
  id: string;
  ownerId: string;
  ownerName: string;
  gradeLevel?: number;
  subjectSlug: SubjectSlug;
  subjectName?: string;
  unitId: string;
  unitTitle?: string;
  topicId: string;
  topicTitle?: string;
  outcomeId?: string;
  outcomeCode?: string;
  outcomeText?: string;
  questionType: QuestionTypeKey;
  nextGenSubtype?: NextGenSubtype;
  difficulty: QuestionDifficultyKey;
  visibility: QuestionVisibilityKey;
  prompt: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: AnswerOptionKey;
  explanation: string;
  imageUrl?: string;
  imagePath?: string;
  solutionImageUrl?: string;
  solutionImagePath?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface QuestionDraftInput {
  gradeLevel?: number;
  subjectSlug: SubjectSlug;
  subjectName?: string;
  unitId: string;
  unitTitle?: string;
  topicId: string;
  topicTitle?: string;
  outcomeId?: string;
  outcomeCode?: string;
  outcomeText?: string;
  questionType: QuestionTypeKey;
  nextGenSubtype?: NextGenSubtype | null;
  difficulty: QuestionDifficultyKey;
  visibility: QuestionVisibilityKey;
  prompt: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: AnswerOptionKey;
  explanation: string;
  imageUrl?: string | null;
  imagePath?: string | null;
  solutionImageUrl?: string | null;
  solutionImagePath?: string | null;
}

export type TestSelectionModeKey = 'manual' | 'auto' | 'mixed';
export type TestDifficultyFilterKey = 'all' | QuestionDifficultyKey;
export type TestScheduleStatus = 'active' | 'upcoming' | 'expired';

export interface FirestoreTestSheet {
  id: string;
  ownerId: string;
  ownerName: string;
  title: string;
  description: string;
  subjectSlug: SubjectSlug | 'karma';
  unitId?: string;
  unitTitle?: string;
  topicId?: string;
  topicTitle?: string;
  outcomeId?: string;
  outcomeCode?: string;
  difficultyFilter?: TestDifficultyFilterKey;
  selectionMode?: TestSelectionModeKey;
  easyCount?: number;
  mediumCount?: number;
  hardCount?: number;
  shareCode?: string;
  startAt?: Timestamp | null;
  endAt?: Timestamp | null;
  durationMinutes: number;
  creditCost?: number;
  status: TestStatusKey;
  questionIds: string[];
  questionCount: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface TestDraftInput {
  title: string;
  description: string;
  subjectSlug: SubjectSlug | 'karma';
  unitId?: string;
  unitTitle?: string;
  topicId?: string;
  topicTitle?: string;
  outcomeId?: string;
  outcomeCode?: string;
  difficultyFilter?: TestDifficultyFilterKey;
  selectionMode?: TestSelectionModeKey;
  easyCount?: number;
  mediumCount?: number;
  hardCount?: number;
  startAt?: Date | null;
  endAt?: Date | null;
  durationMinutes: number;
  creditCost?: number | null;
  status: TestStatusKey;
  questionIds: string[];
}

export interface CreatedTestResult {
  id: string;
  shareCode: string;
}

export interface FirestoreTestResult {
  id: string;
  testId: string;
  testOwnerId: string;
  testTitle: string;
  shareCode?: string;
  studentUid: string;
  studentName: string;
  studentClassName?: string;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  scorePercent: number;
  durationSeconds: number;
  answers: Record<string, AnswerOptionKey>;
  submittedAt?: Timestamp | null;
}

export interface TestResultInput {
  testId: string;
  testOwnerId: string;
  testTitle: string;
  shareCode?: string;
  studentName: string;
  studentClassName?: string;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  scorePercent: number;
  durationSeconds: number;
  answers: Record<string, AnswerOptionKey>;
}

export interface FirestoreCustomTopic {
  id: string;
  ownerId: string;
  gradeLevel?: number;
  subjectSlug: SubjectSlug;
  unitId: string;
  title: string;
  normalizedTitle: string;
  description: string;
  subtopics?: string[];
  createdAt?: Timestamp | null;
}

export interface FirestoreCustomOutcome {
  id: string;
  ownerId: string;
  gradeLevel?: number;
  subjectSlug: SubjectSlug;
  unitId: string;
  topicId: string;
  code: string;
  text: string;
  normalizedText: string;
  createdAt?: Timestamp | null;
}

export interface FirestoreCurriculumGrade extends GradeLevelItem {
  updatedBy?: string;
  updatedAt?: Timestamp | null;
}

export interface FirestoreCurriculumSubject {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  code: string;
  summary?: string;
  iconKey: SubjectIconKey;
  unitLabel: 'Ünite' | 'Tema';
  gradeLevels: number[];
  isActive: boolean;
  updatedBy?: string;
  updatedAt?: Timestamp | null;
}

export interface FirestoreCurriculumUnit {
  id: string;
  ownerId: string;
  gradeLevel: number;
  subjectSlug: SubjectSlug;
  order: number;
  kind: 'Ünite' | 'Tema';
  title: string;
  normalizedTitle: string;
  createdAt?: Timestamp | null;
}

export interface FirestoreAdminRecord {
  uid: string;
  note?: string;
  grantedBy: string;
  createdAt?: Timestamp | null;
}

export interface FirestoreStudentAnswer {
  uid: string;
  questionId: string;
  subjectSlug: SubjectSlug;
  unitId: string;
  topicId: string;
  difficulty: QuestionDifficultyKey;
  selectedOption: AnswerOptionKey;
  correctOption: AnswerOptionKey;
  isCorrect: boolean;
  attemptCount: number;
  wrongCount: number;
  needsReview: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

function clampString(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export async function getUserProfile(uid: string): Promise<FirestoreUserProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as FirestoreUserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }
}

export async function createStudentProfile(
  user: User,
  firstName: string,
  lastName: string,
  className?: string
): Promise<FirestoreUserProfile> {
  const cleanFirst = clampString(firstName, LIMITS.FIRST_NAME_MAX);
  const cleanLast = clampString(lastName, LIMITS.LAST_NAME_MAX);
  const cleanClass = className ? clampString(className, LIMITS.CLASS_NAME_MAX) : '';
  const displayName = clampString(`${cleanFirst} ${cleanLast}`, LIMITS.DISPLAY_NAME_MAX);
  const userRef = doc(db, 'users', user.uid);
  const privateRef = doc(db, 'users', user.uid, 'private', 'info');

  try {
    const batch = writeBatch(db);
    batch.set(userRef, {
      uid: user.uid,
      displayName,
      firstName: cleanFirst,
      lastName: cleanLast,
      role: 'student',
      ...(cleanClass ? { className: cleanClass } : {}),
      authProvider: 'password',
      accessCodeActivated: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (user.email) {
      batch.set(privateRef, {
        uid: user.uid,
        email: clampString(user.email.toLowerCase(), LIMITS.EMAIL_MAX),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return {
      uid: user.uid,
      displayName,
      firstName: cleanFirst,
      lastName: cleanLast,
      role: 'student',
      ...(cleanClass ? { className: cleanClass } : {}),
      authProvider: 'password',
      accessCodeActivated: false,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}`);
  }
}

export async function createTeacherProfilePending(
  user: User,
  firstName: string,
  lastName: string,
  branch?: string,
  schoolName?: string
): Promise<FirestoreUserProfile> {
  const cleanFirst = clampString(firstName, LIMITS.FIRST_NAME_MAX);
  const cleanLast = clampString(lastName, LIMITS.LAST_NAME_MAX);
  const cleanBranch = branch ? clampString(branch, LIMITS.BRANCH_NAME_MAX) : '';
  const cleanSchool = schoolName ? clampString(schoolName, LIMITS.SCHOOL_NAME_MAX) : '';
  const displayName = clampString(`${cleanFirst} ${cleanLast}`, LIMITS.DISPLAY_NAME_MAX);
  const userRef = doc(db, 'users', user.uid);
  const privateRef = doc(db, 'users', user.uid, 'private', 'info');

  try {
    const batch = writeBatch(db);
    batch.set(userRef, {
      uid: user.uid,
      displayName,
      firstName: cleanFirst,
      lastName: cleanLast,
      role: 'teacher',
      ...(cleanBranch ? { branch: cleanBranch } : {}),
      ...(cleanSchool ? { schoolName: cleanSchool } : {}),
      authProvider: 'password',
      approvalStatus: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (user.email) {
      batch.set(privateRef, {
        uid: user.uid,
        email: clampString(user.email.toLowerCase(), LIMITS.EMAIL_MAX),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return {
      uid: user.uid,
      displayName,
      firstName: cleanFirst,
      lastName: cleanLast,
      role: 'teacher',
      ...(cleanBranch ? { branch: cleanBranch } : {}),
      ...(cleanSchool ? { schoolName: cleanSchool } : {}),
      authProvider: 'password',
      approvalStatus: 'pending',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}`);
  }
}

export async function updateStudentProfile(
  uid: string,
  firstName: string,
  lastName: string,
  schoolName: string,
  className?: string
): Promise<void> {
  const cleanFirst = clampString(firstName, LIMITS.FIRST_NAME_MAX);
  const cleanLast = clampString(lastName, LIMITS.LAST_NAME_MAX);
  const displayName = clampString(`${cleanFirst} ${cleanLast}`, LIMITS.DISPLAY_NAME_MAX);
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName,
      firstName: cleanFirst,
      lastName: cleanLast,
      schoolName: clampString(schoolName, LIMITS.SCHOOL_NAME_MAX),
      ...(className !== undefined ? { className: clampString(className, LIMITS.CLASS_NAME_MAX) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function ensureTeacherProfile(user: User, schoolName?: string): Promise<void> {
  const userRef = doc(db, 'users', user.uid);
  const privateRef = doc(db, 'users', user.uid, 'private', 'info');
  const displayName = clampString(
    user.displayName || user.email?.split('@')[0] || 'Öğretmen',
    LIMITS.DISPLAY_NAME_MAX
  );
  try {
    const snap = await getDoc(userRef);
    if (snap.exists() && (snap.data() as FirestoreUserProfile).role === 'student') {
      return;
    }
    const batch = writeBatch(db);
    if (!snap.exists()) {
      batch.set(userRef, {
        uid: user.uid,
        displayName,
        role: 'teacher',
        authProvider: 'google',
        approvalStatus: 'approved',
        ...(schoolName ? { schoolName: clampString(schoolName, LIMITS.SCHOOL_NAME_MAX) } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (schoolName !== undefined) {
      batch.update(userRef, {
        displayName,
        schoolName: clampString(schoolName, LIMITS.SCHOOL_NAME_MAX),
        updatedAt: serverTimestamp(),
      });
    }
    if (user.email) {
      batch.set(
        privateRef,
        { uid: user.uid, email: clampString(user.email.toLowerCase(), LIMITS.EMAIL_MAX), updatedAt: serverTimestamp() },
        { merge: true }
      );
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
}

export async function updateOwnProfile(uid: string, displayName: string, schoolName: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: clampString(displayName, LIMITS.DISPLAY_NAME_MAX),
      schoolName: clampString(schoolName, LIMITS.SCHOOL_NAME_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function checkAdminDocExists(uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function listAdminRecords(): Promise<FirestoreAdminRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'admins'), limit(50)));
    return snap.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<FirestoreAdminRecord, 'uid'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admins');
  }
}

export async function grantAdminRole(targetUid: string, note: string, grantedByUid: string): Promise<void> {
  const cleanUid = targetUid.trim();
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      uid: cleanUid,
      note: clampString(note, LIMITS.ADMIN_NOTE_MAX),
      grantedBy: grantedByUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `admins/${cleanUid}`);
  }
}

export async function revokeAdminRole(targetUid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'admins', targetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admins/${targetUid}`);
  }
}

export async function listMyQuestions(uid: string): Promise<FirestoreQuestion[]> {
  try {
    const q = query(collection(db, 'questions'), where('ownerId', '==', uid), limit(LIMITS.DEFAULT_LIST_LIMIT));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreQuestion, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'questions');
  }
}

export async function listPublicQuestions(): Promise<FirestoreQuestion[]> {
  try {
    const q = query(collection(db, 'questions'), where('visibility', '==', 'public'), limit(LIMITS.DEFAULT_LIST_LIMIT));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreQuestion, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'questions');
  }
}

export async function listAllQuestionsForAdmin(): Promise<FirestoreQuestion[]> {
  try {
    const snap = await getDocs(query(collection(db, 'questions'), limit(LIMITS.DEFAULT_LIST_LIMIT * 2)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreQuestion, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'questions');
  }
}

export async function createQuestionInFirestore(user: User, input: QuestionDraftInput): Promise<string> {
  const ownerName = clampString(user.displayName || user.email?.split('@')[0] || 'Öğretmen', LIMITS.DISPLAY_NAME_MAX);
  const safeImageUrl = isAllowedImageUrl(input.imageUrl)
    ? clampString(input.imageUrl, LIMITS.IMAGE_URL_MAX)
    : undefined;
  const safeImagePath = isAllowedImagePath(input.imagePath)
    ? clampString(input.imagePath, LIMITS.IMAGE_PATH_MAX)
    : undefined;
  const safeSolutionImageUrl = isAllowedImageUrl(input.solutionImageUrl)
    ? clampString(input.solutionImageUrl, LIMITS.IMAGE_URL_MAX)
    : undefined;
  const safeSolutionImagePath = isAllowedImagePath(input.solutionImagePath)
    ? clampString(input.solutionImagePath, LIMITS.IMAGE_PATH_MAX)
    : undefined;
  const includeSubtype = input.questionType === 'next_gen' && Boolean(input.nextGenSubtype);
  const safeGradeLevel =
    typeof input.gradeLevel === 'number' && Number.isInteger(input.gradeLevel) && input.gradeLevel >= 1 && input.gradeLevel <= 12
      ? input.gradeLevel
      : undefined;

  try {
    const docRef = await addDoc(collection(db, 'questions'), {
      ownerId: user.uid,
      ownerName,
      ...(safeGradeLevel !== undefined ? { gradeLevel: safeGradeLevel } : {}),
      subjectSlug: input.subjectSlug,
      ...(input.subjectName ? { subjectName: clampString(input.subjectName, LIMITS.SUBJECT_NAME_MAX) } : {}),
      unitId: clampString(input.unitId, LIMITS.ID_MAX),
      ...(input.unitTitle ? { unitTitle: clampString(input.unitTitle, LIMITS.UNIT_TITLE_MAX) } : {}),
      topicId: clampString(input.topicId, LIMITS.ID_MAX),
      ...(input.topicTitle ? { topicTitle: clampString(input.topicTitle, LIMITS.TOPIC_TITLE_SNAPSHOT_MAX) } : {}),
      ...(input.outcomeId ? { outcomeId: clampString(input.outcomeId, LIMITS.ID_MAX) } : {}),
      ...(input.outcomeCode ? { outcomeCode: clampString(input.outcomeCode, LIMITS.OUTCOME_CODE_MAX) } : {}),
      ...(input.outcomeText ? { outcomeText: clampString(input.outcomeText, LIMITS.OUTCOME_TEXT_MAX) } : {}),
      questionType: input.questionType,
      ...(includeSubtype ? { nextGenSubtype: input.nextGenSubtype } : {}),
      difficulty: input.difficulty,
      visibility: input.visibility,
      prompt: clampString(input.prompt, LIMITS.QUESTION_PROMPT_MAX),
      optionA: clampString(input.optionA, LIMITS.OPTION_MAX),
      optionB: clampString(input.optionB, LIMITS.OPTION_MAX),
      optionC: clampString(input.optionC, LIMITS.OPTION_MAX),
      optionD: clampString(input.optionD, LIMITS.OPTION_MAX),
      correctOption: input.correctOption,
      explanation: clampString(input.explanation, LIMITS.EXPLANATION_MAX),
      ...(safeImageUrl ? { imageUrl: safeImageUrl } : {}),
      ...(safeImagePath ? { imagePath: safeImagePath } : {}),
      ...(safeSolutionImageUrl ? { solutionImageUrl: safeSolutionImageUrl } : {}),
      ...(safeSolutionImagePath ? { solutionImagePath: safeSolutionImagePath } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (safeImageUrl && isFirestoreImageUrl(safeImageUrl)) {
      await updateQuestionImageVisibility(safeImageUrl, input.visibility);
    }
    if (safeSolutionImageUrl && isFirestoreImageUrl(safeSolutionImageUrl)) {
      await updateQuestionImageVisibility(safeSolutionImageUrl, input.visibility);
    }
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'questions');
  }
}

export async function updateQuestionInFirestore(questionId: string, input: QuestionDraftInput): Promise<void> {
  const imageUpdate: Record<string, ReturnType<typeof deleteField> | string> = {};
  if (input.imageUrl === null || input.imageUrl === '') {
    imageUpdate.imageUrl = deleteField();
    imageUpdate.imagePath = deleteField();
  } else if (isAllowedImageUrl(input.imageUrl)) {
    imageUpdate.imageUrl = clampString(input.imageUrl, LIMITS.IMAGE_URL_MAX);
    if (isAllowedImagePath(input.imagePath)) {
      imageUpdate.imagePath = clampString(input.imagePath, LIMITS.IMAGE_PATH_MAX);
    } else if (input.imagePath === null || input.imagePath === '') {
      imageUpdate.imagePath = deleteField();
    }
  }

  const solutionImageUpdate: Record<string, ReturnType<typeof deleteField> | string> = {};
  if (input.solutionImageUrl === null || input.solutionImageUrl === '') {
    solutionImageUpdate.solutionImageUrl = deleteField();
    solutionImageUpdate.solutionImagePath = deleteField();
  } else if (isAllowedImageUrl(input.solutionImageUrl)) {
    solutionImageUpdate.solutionImageUrl = clampString(input.solutionImageUrl, LIMITS.IMAGE_URL_MAX);
    if (isAllowedImagePath(input.solutionImagePath)) {
      solutionImageUpdate.solutionImagePath = clampString(input.solutionImagePath, LIMITS.IMAGE_PATH_MAX);
    } else if (input.solutionImagePath === null || input.solutionImagePath === '') {
      solutionImageUpdate.solutionImagePath = deleteField();
    }
  }

  const subtypeUpdate: Record<string, ReturnType<typeof deleteField> | NextGenSubtype> =
    input.questionType === 'next_gen' && input.nextGenSubtype
      ? { nextGenSubtype: input.nextGenSubtype }
      : { nextGenSubtype: deleteField() };

  const safeGradeLevel =
    typeof input.gradeLevel === 'number' && Number.isInteger(input.gradeLevel) && input.gradeLevel >= 1 && input.gradeLevel <= 12
      ? input.gradeLevel
      : undefined;

  try {
    await updateDoc(doc(db, 'questions', questionId), {
      ...(safeGradeLevel !== undefined ? { gradeLevel: safeGradeLevel } : {}),
      subjectSlug: input.subjectSlug,
      ...(input.subjectName ? { subjectName: clampString(input.subjectName, LIMITS.SUBJECT_NAME_MAX) } : {}),
      unitId: clampString(input.unitId, LIMITS.ID_MAX),
      ...(input.unitTitle ? { unitTitle: clampString(input.unitTitle, LIMITS.UNIT_TITLE_MAX) } : {}),
      topicId: clampString(input.topicId, LIMITS.ID_MAX),
      ...(input.topicTitle ? { topicTitle: clampString(input.topicTitle, LIMITS.TOPIC_TITLE_SNAPSHOT_MAX) } : {}),
      outcomeId: clampString(input.outcomeId ?? '', LIMITS.ID_MAX),
      outcomeCode: clampString(input.outcomeCode ?? '', LIMITS.OUTCOME_CODE_MAX),
      outcomeText: clampString(input.outcomeText ?? '', LIMITS.OUTCOME_TEXT_MAX),
      questionType: input.questionType,
      ...subtypeUpdate,
      difficulty: input.difficulty,
      visibility: input.visibility,
      prompt: clampString(input.prompt, LIMITS.QUESTION_PROMPT_MAX),
      optionA: clampString(input.optionA, LIMITS.OPTION_MAX),
      optionB: clampString(input.optionB, LIMITS.OPTION_MAX),
      optionC: clampString(input.optionC, LIMITS.OPTION_MAX),
      optionD: clampString(input.optionD, LIMITS.OPTION_MAX),
      correctOption: input.correctOption,
      explanation: clampString(input.explanation, LIMITS.EXPLANATION_MAX),
      ...imageUpdate,
      ...solutionImageUpdate,
      updatedAt: serverTimestamp(),
    });
    if (isAllowedImageUrl(input.imageUrl) && isFirestoreImageUrl(input.imageUrl)) {
      await updateQuestionImageVisibility(input.imageUrl, input.visibility);
    }
    if (isAllowedImageUrl(input.solutionImageUrl) && isFirestoreImageUrl(input.solutionImageUrl)) {
      await updateQuestionImageVisibility(input.solutionImageUrl, input.visibility);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `questions/${questionId}`);
  }
}

export async function deleteQuestionFromFirestore(questionId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'questions', questionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `questions/${questionId}`);
  }
}

export async function listMyTests(uid: string): Promise<FirestoreTestSheet[]> {
  try {
    const q = query(collection(db, 'tests'), where('ownerId', '==', uid), limit(LIMITS.DEFAULT_LIST_LIMIT));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreTestSheet, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'tests');
  }
}

export async function listPublishedTests(): Promise<FirestoreTestSheet[]> {
  try {
    const q = query(collection(db, 'tests'), where('status', '==', 'published'), limit(LIMITS.DEFAULT_LIST_LIMIT));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreTestSheet, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'tests');
  }
}

const SHARE_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function buildRandomShareCode(): string {
  const bytes = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let p1 = '';
  let p2 = '';
  for (let i = 0; i < 4; i += 1) {
    p1 += SHARE_CODE_ALPHABET[bytes[i] % SHARE_CODE_ALPHABET.length];
    p2 += SHARE_CODE_ALPHABET[bytes[i + 4] % SHARE_CODE_ALPHABET.length];
  }
  return `TST-${p1}-${p2}`;
}

export function getTestScheduleStatus(test: FirestoreTestSheet, nowMs: number): TestScheduleStatus {
  if (nowMs <= 0) return 'active';
  const startMs = test.startAt?.toMillis?.();
  const endMs = test.endAt?.toMillis?.();
  if (typeof startMs === 'number' && startMs > nowMs) return 'upcoming';
  if (typeof endMs === 'number' && endMs < nowMs) return 'expired';
  return 'active';
}

export async function createTestInFirestore(user: User, input: TestDraftInput): Promise<CreatedTestResult> {
  const uniqueIds = Array.from(new Set(input.questionIds)).slice(0, LIMITS.TEST_MAX_QUESTIONS);
  const ownerName = clampString(user.displayName || user.email?.split('@')[0] || 'Öğretmen', LIMITS.DISPLAY_NAME_MAX);
  const durationMinutes = Math.max(
    LIMITS.TEST_MIN_DURATION,
    Math.min(LIMITS.TEST_MAX_DURATION, Math.round(input.durationMinutes))
  );

  let shareCode = '';
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const candidate = buildRandomShareCode();
    const existingSnap = await getDoc(doc(db, 'testShareCodes', candidate));
    if (!existingSnap.exists()) {
      shareCode = candidate;
      break;
    }
  }
  if (!shareCode) {
    throw new Error('Benzersiz paylaşım kodu oluşturulamadı. Lütfen tekrar deneyin.');
  }

  const testRef = doc(collection(db, 'tests'));
  const codeRef = doc(db, 'testShareCodes', shareCode);

  const payload: Record<string, unknown> = {
    ownerId: user.uid,
    ownerName,
    title: clampString(input.title, LIMITS.TEST_TITLE_MAX),
    description: clampString(input.description, LIMITS.TEST_DESC_MAX),
    subjectSlug: input.subjectSlug,
    durationMinutes,
    status: input.status,
    questionIds: uniqueIds,
    questionCount: uniqueIds.length,
    shareCode,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.unitId) payload.unitId = clampString(input.unitId, LIMITS.ID_MAX);
  if (input.unitTitle) payload.unitTitle = clampString(input.unitTitle, LIMITS.UNIT_TITLE_MAX);
  if (input.topicId) payload.topicId = clampString(input.topicId, LIMITS.ID_MAX);
  if (input.topicTitle) payload.topicTitle = clampString(input.topicTitle, LIMITS.TOPIC_TITLE_SNAPSHOT_MAX);
  if (input.outcomeId) payload.outcomeId = clampString(input.outcomeId, LIMITS.ID_MAX);
  if (input.outcomeCode) payload.outcomeCode = clampString(input.outcomeCode, LIMITS.OUTCOME_CODE_MAX);
  if (input.difficultyFilter) payload.difficultyFilter = input.difficultyFilter;
  if (input.selectionMode) payload.selectionMode = input.selectionMode;
  if (typeof input.easyCount === 'number') payload.easyCount = Math.max(0, Math.min(LIMITS.TEST_MAX_QUESTIONS, Math.round(input.easyCount)));
  if (typeof input.mediumCount === 'number') payload.mediumCount = Math.max(0, Math.min(LIMITS.TEST_MAX_QUESTIONS, Math.round(input.mediumCount)));
  if (typeof input.hardCount === 'number') payload.hardCount = Math.max(0, Math.min(LIMITS.TEST_MAX_QUESTIONS, Math.round(input.hardCount)));
  if (input.startAt) payload.startAt = Timestamp.fromDate(input.startAt);
  if (input.endAt) payload.endAt = Timestamp.fromDate(input.endAt);
  if (typeof input.creditCost === 'number' && Number.isFinite(input.creditCost) && input.creditCost >= 0) {
    payload.creditCost = Math.min(LIMITS.CREDIT_MAX_COST, Math.round(input.creditCost));
  }

  try {
    const batch = writeBatch(db);
    batch.set(testRef, payload);
    batch.set(codeRef, {
      code: shareCode,
      testId: testRef.id,
      ownerId: user.uid,
      createdAt: serverTimestamp(),
    });
    await batch.commit();

    // Record test usage per question in a non-blocking transaction per ID so test creation never fails on usage tracking.
    const trimmedTestTitle = clampString(input.title, LIMITS.TEST_TITLE_MAX);
    try {
      await Promise.allSettled(
        uniqueIds.map((qId) =>
          runTransaction(db, async (tx) => {
            const usageRef = doc(db, 'testQuestionUsage', qId);
            const usageSnap = await tx.get(usageRef);
            const prevCount = usageSnap.exists()
              ? Math.max(0, Number(usageSnap.data().usedCount) || 0)
              : 0;
            tx.set(usageRef, {
              questionId: qId,
              testId: testRef.id,
              testTitle: trimmedTestTitle,
              usedCount: prevCount + 1,
              lastUsedByUid: user.uid,
              lastUsedAt: serverTimestamp(),
            });
          })
        )
      );
    } catch {
      // Usage tracking is best-effort after the test itself is persisted.
    }

    return { id: testRef.id, shareCode };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'tests');
  }
}

export async function updateTestStatusInFirestore(testId: string, status: TestStatusKey): Promise<void> {
  try {
    await updateDoc(doc(db, 'tests', testId), { status, updatedAt: serverTimestamp() });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tests/${testId}`);
  }
}

export async function updateTestCreditCostInFirestore(
  testId: string,
  creditCost: number | null
): Promise<void> {
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (creditCost === null || !Number.isFinite(creditCost)) {
      payload.creditCost = deleteField();
    } else {
      payload.creditCost = Math.max(0, Math.min(LIMITS.CREDIT_MAX_COST, Math.round(creditCost)));
    }
    await updateDoc(doc(db, 'tests', testId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tests/${testId}`);
  }
}

export async function updateTestScheduleInFirestore(
  testId: string,
  startAt: Date | null,
  endAt: Date | null
): Promise<void> {
  try {
    await updateDoc(doc(db, 'tests', testId), {
      startAt: startAt ? Timestamp.fromDate(startAt) : deleteField(),
      endAt: endAt ? Timestamp.fromDate(endAt) : deleteField(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tests/${testId}`);
  }
}

export async function deleteTestFromFirestore(testId: string, shareCode?: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'tests', testId));
    if (shareCode && shareCode.trim().length >= LIMITS.TEST_SHARE_CODE_MIN) {
      batch.delete(doc(db, 'testShareCodes', normalizeAccessCode(shareCode)));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `tests/${testId}`);
  }
}

export async function getTestByShareCode(rawCode: string): Promise<FirestoreTestSheet> {
  const code = normalizeAccessCode(rawCode);
  if (code.length < LIMITS.TEST_SHARE_CODE_MIN || code.length > LIMITS.TEST_SHARE_CODE_MAX || !/^[A-Z0-9-]+$/.test(code)) {
    throw new Error('Geçersiz test kodu formatı. Lütfen öğretmeninizin verdiği kodu kontrol edin.');
  }

  let codeSnap;
  try {
    codeSnap = await getDoc(doc(db, 'testShareCodes', code));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `testShareCodes/${code}`);
  }

  if (!codeSnap.exists()) {
    throw new Error('Bu paylaşım koduna ait bir test bulunamadı.');
  }

  const testId = (codeSnap.data() as { testId?: string }).testId;
  if (!testId) {
    throw new Error('Test kaydı okunamadı.');
  }

  let testSnap;
  try {
    testSnap = await getDoc(doc(db, 'tests', testId));
  } catch {
    throw new Error('Bu test henüz yayınlanmamış veya erişime kapalı.');
  }

  if (!testSnap.exists()) {
    throw new Error('Bu test silinmiş veya artık mevcut değil.');
  }

  const test = { id: testSnap.id, ...(testSnap.data() as Omit<FirestoreTestSheet, 'id'>) };
  if (test.status !== 'published') {
    throw new Error('Bu test henüz öğretmen tarafından yayınlanmadı.');
  }

  const now = Date.now();
  const startMs = test.startAt?.toMillis?.();
  const endMs = test.endAt?.toMillis?.();
  if (typeof startMs === 'number' && startMs > now) {
    throw new Error(`Bu test ${new Date(startMs).toLocaleString('tr-TR')} tarihinde başlayacaktır.`);
  }
  if (typeof endMs === 'number' && endMs < now) {
    throw new Error(`Bu testin çözüm süresi ${new Date(endMs).toLocaleString('tr-TR')} tarihinde sona ermiştir.`);
  }

  return test;
}

export async function saveTestResult(uid: string, input: TestResultInput): Promise<string> {
  const safeAnswers: Record<string, AnswerOptionKey> = {};
  Object.entries(input.answers).slice(0, LIMITS.TEST_MAX_QUESTIONS).forEach(([qId, option]) => {
    if (option === 'A' || option === 'B' || option === 'C' || option === 'D') {
      safeAnswers[qId] = option;
    }
  });

  const payload: Record<string, unknown> = {
    testId: clampString(input.testId, LIMITS.ID_MAX),
    testOwnerId: clampString(input.testOwnerId, LIMITS.ID_MAX),
    testTitle: clampString(input.testTitle, LIMITS.TEST_TITLE_MAX),
    studentUid: uid,
    studentName: clampString(input.studentName || 'Öğrenci', LIMITS.DISPLAY_NAME_MAX),
    totalQuestions: input.totalQuestions,
    correctCount: input.correctCount,
    wrongCount: input.wrongCount,
    blankCount: input.blankCount,
    scorePercent: Math.max(0, Math.min(100, Math.round(input.scorePercent))),
    durationSeconds: Math.max(0, Math.min(LIMITS.TEST_RESULT_MAX_DURATION_SECONDS, Math.round(input.durationSeconds))),
    answers: safeAnswers,
    submittedAt: serverTimestamp(),
  };

  if (input.shareCode && /^[A-Z0-9-]+$/.test(normalizeAccessCode(input.shareCode))) {
    payload.shareCode = normalizeAccessCode(input.shareCode);
  }
  if (input.studentClassName) {
    payload.studentClassName = clampString(input.studentClassName, LIMITS.CLASS_NAME_MAX);
  }

  try {
    const docRef = await addDoc(collection(db, 'testResults'), payload);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'testResults');
  }
}

export async function listMyTestResults(studentUid: string): Promise<FirestoreTestResult[]> {
  try {
    const q = query(
      collection(db, 'testResults'),
      where('studentUid', '==', studentUid),
      limit(LIMITS.DEFAULT_LIST_LIMIT)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreTestResult, 'id'>) }))
      .sort((a, b) => (b.submittedAt?.toMillis?.() ?? 0) - (a.submittedAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'testResults');
  }
}

export async function listAllTestResultsForAdmin(): Promise<FirestoreTestResult[]> {
  try {
    const q = query(collection(db, 'testResults'), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreTestResult, 'id'>) }))
      .sort((a, b) => (b.submittedAt?.toMillis?.() ?? 0) - (a.submittedAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'testResults');
  }
}

export async function listResultsForTeacher(ownerUid: string, testId?: string): Promise<FirestoreTestResult[]> {
  try {
    const q = testId
      ? query(
          collection(db, 'testResults'),
          where('testOwnerId', '==', ownerUid),
          where('testId', '==', testId),
          limit(LIMITS.DEFAULT_LIST_LIMIT)
        )
      : query(
          collection(db, 'testResults'),
          where('testOwnerId', '==', ownerUid),
          limit(LIMITS.DEFAULT_LIST_LIMIT)
        );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreTestResult, 'id'>) }))
      .sort((a, b) => (b.submittedAt?.toMillis?.() ?? 0) - (a.submittedAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'testResults');
  }
}

function sanitizeSubtopics(subtopics?: string[]): string[] {
  if (!Array.isArray(subtopics)) return [];
  return subtopics
    .map((item) => clampString(String(item ?? ''), LIMITS.SUBTOPIC_ITEM_MAX))
    .filter(Boolean)
    .slice(0, LIMITS.SUBTOPIC_LIST_MAX);
}

export async function listCustomTopicsFromFirestore(subjectSlug?: SubjectSlug): Promise<FirestoreCustomTopic[]> {
  try {
    const q = subjectSlug
      ? query(collection(db, 'customTopics'), where('subjectSlug', '==', subjectSlug), limit(500))
      : query(collection(db, 'customTopics'), limit(500));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreCustomTopic, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'customTopics');
  }
}

export async function createCustomTopicInFirestore(
  ownerId: string,
  subjectSlug: SubjectSlug,
  unitId: string,
  title: string,
  description: string,
  gradeLevel?: number,
  subtopics?: string[]
): Promise<string> {
  const cleanTitle = clampString(title, LIMITS.TOPIC_TITLE_MAX);
  const cleanSubtopics = sanitizeSubtopics(subtopics);
  try {
    const docRef = await addDoc(collection(db, 'customTopics'), {
      ownerId,
      ...(typeof gradeLevel === 'number' && gradeLevel >= 1 && gradeLevel <= 12 ? { gradeLevel } : {}),
      subjectSlug,
      unitId: clampString(unitId, LIMITS.ID_MAX),
      title: cleanTitle,
      normalizedTitle: normalizeCurriculumTitle(cleanTitle).slice(0, LIMITS.TOPIC_TITLE_MAX),
      description: clampString(description, LIMITS.TOPIC_DESC_MAX),
      ...(cleanSubtopics.length > 0 ? { subtopics: cleanSubtopics } : {}),
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'customTopics');
  }
}

export async function updateCustomTopicInFirestore(
  topicId: string,
  updates: { title: string; description: string; subtopics?: string[] }
): Promise<void> {
  const cleanTitle = clampString(updates.title, LIMITS.TOPIC_TITLE_MAX);
  const cleanSubtopics = sanitizeSubtopics(updates.subtopics);
  try {
    await updateDoc(doc(db, 'customTopics', topicId), {
      title: cleanTitle,
      normalizedTitle: normalizeCurriculumTitle(cleanTitle).slice(0, LIMITS.TOPIC_TITLE_MAX),
      description: clampString(updates.description, LIMITS.TOPIC_DESC_MAX),
      subtopics: cleanSubtopics,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `customTopics/${topicId}`);
  }
}

export async function deleteCustomTopicFromFirestore(topicId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'customTopics', topicId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `customTopics/${topicId}`);
  }
}

export async function listCustomOutcomesFromFirestore(subjectSlug?: SubjectSlug): Promise<FirestoreCustomOutcome[]> {
  try {
    const q = subjectSlug
      ? query(collection(db, 'customOutcomes'), where('subjectSlug', '==', subjectSlug), limit(500))
      : query(collection(db, 'customOutcomes'), limit(500));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreCustomOutcome, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'customOutcomes');
  }
}

export async function createCustomOutcomeInFirestore(
  ownerId: string,
  subjectSlug: SubjectSlug,
  unitId: string,
  topicId: string,
  code: string,
  text: string,
  gradeLevel?: number
): Promise<string> {
  const cleanText = clampString(text, LIMITS.OUTCOME_TEXT_MAX);
  try {
    const docRef = await addDoc(collection(db, 'customOutcomes'), {
      ownerId,
      ...(typeof gradeLevel === 'number' && gradeLevel >= 1 && gradeLevel <= 12 ? { gradeLevel } : {}),
      subjectSlug,
      unitId: clampString(unitId, LIMITS.ID_MAX),
      topicId: clampString(topicId, LIMITS.ID_MAX),
      code: clampString(code, LIMITS.OUTCOME_CODE_MAX),
      text: cleanText,
      normalizedText: normalizeCurriculumTitle(cleanText).slice(0, LIMITS.OUTCOME_TEXT_MAX),
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'customOutcomes');
  }
}

export async function updateCustomOutcomeInFirestore(
  outcomeId: string,
  updates: { code: string; text: string }
): Promise<void> {
  const cleanText = clampString(updates.text, LIMITS.OUTCOME_TEXT_MAX);
  try {
    await updateDoc(doc(db, 'customOutcomes', outcomeId), {
      code: clampString(updates.code, LIMITS.OUTCOME_CODE_MAX),
      text: cleanText,
      normalizedText: normalizeCurriculumTitle(cleanText).slice(0, LIMITS.OUTCOME_TEXT_MAX),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `customOutcomes/${outcomeId}`);
  }
}

export async function deleteCustomOutcomeFromFirestore(outcomeId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'customOutcomes', outcomeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `customOutcomes/${outcomeId}`);
  }
}

export async function listCurriculumGradesFromFirestore(): Promise<FirestoreCurriculumGrade[]> {
  try {
    const snap = await getDocs(query(collection(db, 'curriculumGrades'), limit(50)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreCurriculumGrade, 'id'>) }))
      .sort((a, b) => (a.order ?? a.level) - (b.order ?? b.level));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'curriculumGrades');
  }
}

export async function upsertCurriculumGradeInFirestore(
  adminUid: string,
  grade: { level: number; label: string; description: string; order: number; isActive: boolean }
): Promise<void> {
  const docId = `grade-${grade.level}`;
  try {
    await setDoc(doc(db, 'curriculumGrades', docId), {
      level: grade.level,
      label: clampString(grade.label, LIMITS.GRADE_LABEL_MAX),
      description: clampString(grade.description, LIMITS.GRADE_DESC_MAX),
      order: Math.max(1, Math.min(20, Math.round(grade.order))),
      isActive: Boolean(grade.isActive),
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `curriculumGrades/${docId}`);
  }
}

export async function listCurriculumSubjectsFromFirestore(): Promise<FirestoreCurriculumSubject[]> {
  try {
    const snap = await getDocs(query(collection(db, 'curriculumSubjects'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreCurriculumSubject, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'curriculumSubjects');
  }
}

export async function upsertCurriculumSubjectInFirestore(
  adminUid: string,
  subject: {
    slug: string;
    name: string;
    shortName: string;
    code: string;
    summary?: string;
    iconKey: SubjectIconKey;
    unitLabel: 'Ünite' | 'Tema';
    gradeLevels: number[];
    isActive: boolean;
  }
): Promise<void> {
  const cleanSlug = clampString(subject.slug, 48).toLowerCase();
  const cleanGrades = Array.from(
    new Set(subject.gradeLevels.filter((lvl) => Number.isInteger(lvl) && lvl >= 1 && lvl <= 12))
  ).sort((a, b) => a - b);
  try {
    await setDoc(doc(db, 'curriculumSubjects', cleanSlug), {
      slug: cleanSlug,
      name: clampString(subject.name, LIMITS.SUBJECT_NAME_MAX),
      shortName: clampString(subject.shortName || subject.name, 60),
      code: clampString(subject.code.toUpperCase(), LIMITS.SUBJECT_CODE_MAX),
      summary: clampString(subject.summary ?? '', 300),
      iconKey: subject.iconKey,
      unitLabel: subject.unitLabel,
      gradeLevels: cleanGrades.length > 0 ? cleanGrades : [5, 6, 7, 8],
      isActive: Boolean(subject.isActive),
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `curriculumSubjects/${cleanSlug}`);
  }
}

export async function listCurriculumUnitsFromFirestore(): Promise<FirestoreCurriculumUnit[]> {
  try {
    const snap = await getDocs(query(collection(db, 'curriculumUnits'), limit(500)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreCurriculumUnit, 'id'>) }))
      .sort((a, b) => (a.gradeLevel - b.gradeLevel) || (a.order - b.order));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'curriculumUnits');
  }
}

export async function createCurriculumUnitInFirestore(
  ownerId: string,
  input: { gradeLevel: number; subjectSlug: SubjectSlug; order: number; kind: 'Ünite' | 'Tema'; title: string }
): Promise<string> {
  const cleanTitle = clampString(input.title, LIMITS.UNIT_TITLE_MAX);
  try {
    const docRef = await addDoc(collection(db, 'curriculumUnits'), {
      ownerId,
      gradeLevel: input.gradeLevel,
      subjectSlug: input.subjectSlug,
      order: Math.max(1, Math.min(100, Math.round(input.order))),
      kind: input.kind,
      title: cleanTitle,
      normalizedTitle: normalizeCurriculumTitle(cleanTitle).slice(0, LIMITS.UNIT_TITLE_MAX),
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'curriculumUnits');
  }
}

export async function deleteCurriculumUnitFromFirestore(unitId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'curriculumUnits', unitId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `curriculumUnits/${unitId}`);
  }
}

export interface BatchCurriculumImportPayload {
  units: Array<{ id: string; gradeLevel: number; subjectSlug: string; order: number; kind: 'Ünite' | 'Tema'; title: string }>;
  topics: Array<{ id: string; gradeLevel: number; subjectSlug: string; unitId: string; title: string; description: string; subtopics: string[] }>;
  outcomes: Array<{ id: string; gradeLevel: number; subjectSlug: string; unitId: string; topicId: string; code: string; text: string }>;
}

export async function batchImportCurriculumToFirestore(
  ownerId: string,
  payload: BatchCurriculumImportPayload
): Promise<{ units: number; topics: number; outcomes: number }> {
  const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

  for (const unit of payload.units) {
    const cleanTitle = clampString(unit.title, LIMITS.UNIT_TITLE_MAX);
    const ref = doc(db, 'curriculumUnits', clampString(unit.id, LIMITS.ID_MAX));
    ops.push((batch) => {
      batch.set(ref, {
        ownerId,
        gradeLevel: unit.gradeLevel,
        subjectSlug: unit.subjectSlug,
        order: Math.max(1, Math.min(100, Math.round(unit.order))),
        kind: unit.kind,
        title: cleanTitle,
        normalizedTitle: normalizeCurriculumTitle(cleanTitle).slice(0, LIMITS.UNIT_TITLE_MAX),
        createdAt: serverTimestamp(),
      });
    });
  }

  for (const topic of payload.topics) {
    const cleanTitle = clampString(topic.title, LIMITS.TOPIC_TITLE_MAX);
    const cleanSubtopics = sanitizeSubtopics(topic.subtopics);
    const ref = doc(db, 'customTopics', clampString(topic.id, LIMITS.ID_MAX));
    ops.push((batch) => {
      batch.set(ref, {
        ownerId,
        gradeLevel: topic.gradeLevel,
        subjectSlug: topic.subjectSlug,
        unitId: clampString(topic.unitId, LIMITS.ID_MAX),
        title: cleanTitle,
        normalizedTitle: normalizeCurriculumTitle(cleanTitle).slice(0, LIMITS.TOPIC_TITLE_MAX),
        description: clampString(topic.description, LIMITS.TOPIC_DESC_MAX),
        ...(cleanSubtopics.length > 0 ? { subtopics: cleanSubtopics } : {}),
        createdAt: serverTimestamp(),
      });
    });
  }

  for (const outcome of payload.outcomes) {
    const cleanText = clampString(outcome.text, LIMITS.OUTCOME_TEXT_MAX);
    const ref = doc(db, 'customOutcomes', clampString(outcome.id, LIMITS.ID_MAX));
    ops.push((batch) => {
      batch.set(ref, {
        ownerId,
        gradeLevel: outcome.gradeLevel,
        subjectSlug: outcome.subjectSlug,
        unitId: clampString(outcome.unitId, LIMITS.ID_MAX),
        topicId: clampString(outcome.topicId, LIMITS.ID_MAX),
        code: clampString(outcome.code, LIMITS.OUTCOME_CODE_MAX),
        text: cleanText,
        normalizedText: normalizeCurriculumTitle(cleanText).slice(0, LIMITS.OUTCOME_TEXT_MAX),
        createdAt: serverTimestamp(),
      });
    });
  }

  const CHUNK_SIZE = 400;
  try {
    for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      for (const fn of ops.slice(i, i + CHUNK_SIZE)) {
        fn(batch);
      }
      await batch.commit();
    }
    return { units: payload.units.length, topics: payload.topics.length, outcomes: payload.outcomes.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'curriculum_batch_import');
  }
}

export async function listStudentAnswers(uid: string): Promise<FirestoreStudentAnswer[]> {
  try {
    const q = query(collection(db, 'users', uid, 'answers'), limit(LIMITS.DEFAULT_LIST_LIMIT));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as FirestoreStudentAnswer);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/answers`);
  }
}

export async function recordStudentAnswer(
  uid: string,
  question: FirestoreQuestion,
  selectedOption: AnswerOptionKey
): Promise<FirestoreStudentAnswer> {
  const isCorrect = selectedOption === question.correctOption;
  const answerRef = doc(db, 'users', uid, 'answers', question.id);

  try {
    const saved = await runTransaction(db, async (tx) => {
      const snap = await tx.get(answerRef);
      if (!snap.exists()) {
        const record = {
          uid,
          questionId: question.id,
          subjectSlug: question.subjectSlug,
          unitId: clampString(question.unitId, LIMITS.ID_MAX),
          topicId: clampString(question.topicId, LIMITS.ID_MAX),
          difficulty: question.difficulty,
          selectedOption,
          correctOption: question.correctOption,
          isCorrect,
          attemptCount: 1,
          wrongCount: isCorrect ? 0 : 1,
          needsReview: !isCorrect,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        tx.set(answerRef, record);
        return {
          uid,
          questionId: question.id,
          subjectSlug: question.subjectSlug,
          unitId: record.unitId,
          topicId: record.topicId,
          difficulty: question.difficulty,
          selectedOption,
          correctOption: question.correctOption,
          isCorrect,
          attemptCount: 1,
          wrongCount: isCorrect ? 0 : 1,
          needsReview: !isCorrect,
        } satisfies FirestoreStudentAnswer;
      }

      const prev = snap.data() as FirestoreStudentAnswer;
      const nextAttemptCount = Math.min(LIMITS.MAX_ATTEMPTS, (prev.attemptCount ?? 0) + 1);
      const nextWrongCount = isCorrect
        ? (prev.wrongCount ?? 0)
        : Math.min(nextAttemptCount, (prev.wrongCount ?? 0) + 1);

      tx.update(answerRef, {
        subjectSlug: question.subjectSlug,
        unitId: clampString(question.unitId, LIMITS.ID_MAX),
        topicId: clampString(question.topicId, LIMITS.ID_MAX),
        difficulty: question.difficulty,
        selectedOption,
        correctOption: question.correctOption,
        isCorrect,
        attemptCount: nextAttemptCount,
        wrongCount: nextWrongCount,
        needsReview: !isCorrect,
        updatedAt: serverTimestamp(),
      });

      return {
        ...prev,
        subjectSlug: question.subjectSlug,
        unitId: clampString(question.unitId, LIMITS.ID_MAX),
        topicId: clampString(question.topicId, LIMITS.ID_MAX),
        difficulty: question.difficulty,
        selectedOption,
        correctOption: question.correctOption,
        isCorrect,
        attemptCount: nextAttemptCount,
        wrongCount: nextWrongCount,
        needsReview: !isCorrect,
      } satisfies FirestoreStudentAnswer;
    });
    return saved;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/answers/${question.id}`);
  }
}

export async function listAllUserProfilesWithEmail(): Promise<AdminUserListItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(300)));
    const profiles = snap.docs.map((d) => d.data() as FirestoreUserProfile);
    const enriched = await Promise.all(
      profiles.map(async (profile) => {
        try {
          const privSnap = await getDoc(doc(db, 'users', profile.uid, 'private', 'info'));
          const email = privSnap.exists() ? String((privSnap.data() as { email?: string }).email ?? '') : '';
          return { ...profile, email };
        } catch {
          return { ...profile, email: '' };
        }
      })
    );
    return enriched.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function updateTeacherAdminSettings(
  uid: string,
  settings: {
    approvalStatus?: TeacherApprovalStatus;
    teacherPermissions?: TeacherPermissions;
    className?: string;
    branch?: string;
  }
): Promise<void> {
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (settings.approvalStatus !== undefined) payload.approvalStatus = settings.approvalStatus;
    if (settings.teacherPermissions !== undefined) payload.teacherPermissions = settings.teacherPermissions;
    if (settings.className !== undefined) payload.className = clampString(settings.className, LIMITS.CLASS_NAME_MAX);
    if (settings.branch !== undefined) payload.branch = clampString(settings.branch, LIMITS.BRANCH_NAME_MAX);
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function updateStudentAdminSettings(
  uid: string,
  settings: {
    className?: string;
    studentPermissions?: StudentPermissions;
    restrictionStart?: Date | null;
    restrictionEnd?: Date | null;
    restrictionReason?: string;
    blockAllDuringRestriction?: boolean;
  }
): Promise<void> {
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (settings.className !== undefined) payload.className = clampString(settings.className, LIMITS.CLASS_NAME_MAX);
    if (settings.studentPermissions !== undefined) payload.studentPermissions = settings.studentPermissions;
    if (settings.restrictionStart === null) {
      payload.restrictionStart = deleteField();
    } else if (settings.restrictionStart instanceof Date) {
      payload.restrictionStart = Timestamp.fromDate(settings.restrictionStart);
    }
    if (settings.restrictionEnd === null) {
      payload.restrictionEnd = deleteField();
    } else if (settings.restrictionEnd instanceof Date) {
      payload.restrictionEnd = Timestamp.fromDate(settings.restrictionEnd);
    }
    if (settings.restrictionReason !== undefined) {
      payload.restrictionReason = clampString(settings.restrictionReason, LIMITS.RESTRICTION_REASON_MAX);
    }
    if (settings.blockAllDuringRestriction !== undefined) {
      payload.blockAllDuringRestriction = settings.blockAllDuringRestriction;
    }
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function listTeacherInvites(): Promise<FirestoreTeacherInvite[]> {
  try {
    const snap = await getDocs(query(collection(db, 'teacherInvites'), limit(200)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreTeacherInvite, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'teacherInvites');
  }
}

export async function createTeacherInvite(adminUid: string, input: TeacherInviteInput): Promise<FirestoreTeacherInvite> {
  const email = clampString(input.email.toLowerCase(), LIMITS.EMAIL_MAX);
  const id = emailToInviteId(email);
  const fullName = clampString(input.fullName, LIMITS.DISPLAY_NAME_MAX);
  const branch = input.branch ? clampString(input.branch, LIMITS.BRANCH_NAME_MAX) : '';
  const className = input.className ? clampString(input.className, LIMITS.CLASS_NAME_MAX) : '';
  const schoolName = input.schoolName ? clampString(input.schoolName, LIMITS.SCHOOL_NAME_MAX) : '';
  const permissions = input.permissions ?? DEFAULT_TEACHER_PERMISSIONS;

  try {
    await setDoc(doc(db, 'teacherInvites', id), {
      id,
      email,
      fullName,
      ...(branch ? { branch } : {}),
      ...(className ? { className } : {}),
      ...(schoolName ? { schoolName } : {}),
      permissions,
      status: 'pending_signup',
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id,
      email,
      fullName,
      ...(branch ? { branch } : {}),
      ...(className ? { className } : {}),
      ...(schoolName ? { schoolName } : {}),
      permissions,
      status: 'pending_signup',
      createdBy: adminUid,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `teacherInvites/${id}`);
  }
}

export async function createBulkTeacherInvites(
  adminUid: string,
  entries: TeacherInviteInput[]
): Promise<{ createdCount: number; failedEmails: string[] }> {
  let createdCount = 0;
  const failedEmails: string[] = [];

  for (const entry of entries) {
    try {
      await createTeacherInvite(adminUid, entry);
      createdCount += 1;
    } catch {
      failedEmails.push(entry.email);
    }
  }
  return { createdCount, failedEmails };
}

export async function approveTeacherWithInvite(
  teacherUid: string,
  invite: FirestoreTeacherInvite
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', teacherUid), {
      approvalStatus: 'approved',
      teacherPermissions: invite.permissions,
      ...(invite.branch ? { branch: invite.branch } : {}),
      ...(invite.className ? { className: invite.className } : {}),
      ...(invite.schoolName ? { schoolName: invite.schoolName } : {}),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'teacherInvites', invite.id), {
      status: 'claimed',
      claimedByUid: teacherUid,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${teacherUid}`);
  }
}

export async function deleteTeacherInvite(inviteId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'teacherInvites', inviteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `teacherInvites/${inviteId}`);
  }
}

export async function listAccessCodes(): Promise<FirestoreAccessCode[]> {
  try {
    const snap = await getDocs(query(collection(db, 'accessCodes'), limit(200)));
    return snap.docs
      .map((d) => d.data() as FirestoreAccessCode)
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'accessCodes');
  }
}

export async function createAccessCode(adminUid: string, input: AccessCodeInput): Promise<FirestoreAccessCode> {
  const code = normalizeAccessCode(input.code).slice(0, LIMITS.ACCESS_CODE_MAX);
  if (code.length < LIMITS.ACCESS_CODE_MIN) {
    throw new Error(`Kullanım kodu en az ${LIMITS.ACCESS_CODE_MIN} karakter olmalıdır.`);
  }
  const maxUses = Math.max(1, Math.min(LIMITS.ACCESS_CODE_MAX_USES, Math.round(input.maxUses)));
  const validDays = Math.max(1, Math.min(3650, Math.round(input.validDays)));
  const expiresDate = new Date(Date.now() + validDays * 24 * 60 * 60 * 1000);
  const expiresAt = Timestamp.fromDate(expiresDate);
  const note = input.note ? clampString(input.note, LIMITS.ADMIN_NOTE_MAX) : '';
  const targetEmail = input.targetEmail ? clampString(input.targetEmail.toLowerCase(), LIMITS.EMAIL_MAX) : '';

  try {
    await setDoc(doc(db, 'accessCodes', code), {
      code,
      ...(note ? { note } : {}),
      ...(targetEmail ? { targetEmail } : {}),
      maxUses,
      usedCount: 0,
      isActive: true,
      expiresAt,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      code,
      ...(note ? { note } : {}),
      ...(targetEmail ? { targetEmail } : {}),
      maxUses,
      usedCount: 0,
      isActive: true,
      expiresAt,
      createdBy: adminUid,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `accessCodes/${code}`);
  }
}

export async function toggleAccessCodeActive(code: string, isActive: boolean): Promise<void> {
  const cleanCode = normalizeAccessCode(code);
  try {
    await updateDoc(doc(db, 'accessCodes', cleanCode), {
      isActive,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `accessCodes/${cleanCode}`);
  }
}

export async function deleteAccessCode(code: string): Promise<void> {
  const cleanCode = normalizeAccessCode(code);
  try {
    await deleteDoc(doc(db, 'accessCodes', cleanCode));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `accessCodes/${cleanCode}`);
  }
}

export async function redeemAccessCodeForStudent(
  uid: string,
  userEmail: string | null | undefined,
  rawCode: string
): Promise<{ code: string; expiresAt: Timestamp }> {
  const code = normalizeAccessCode(rawCode);
  if (code.length < LIMITS.ACCESS_CODE_MIN || code.length > LIMITS.ACCESS_CODE_MAX) {
    throw new Error('Lütfen geçerli biçimde bir kullanım kodu girin.');
  }

  const codeRef = doc(db, 'accessCodes', code);
  const redemptionRef = doc(db, 'accessCodes', code, 'redemptions', uid);
  const userRef = doc(db, 'users', uid);

  return runTransaction(db, async (tx) => {
    const codeSnap = await tx.get(codeRef);
    if (!codeSnap.exists()) {
      throw new Error('Girdiğiniz kullanım kodu bulunamadı. Lütfen kodu kontrol edin.');
    }
    const codeData = codeSnap.data() as FirestoreAccessCode;
    if (!codeData.isActive) {
      throw new Error('Bu kullanım kodu yönetici tarafından pasife alınmış.');
    }
    if (!codeData.expiresAt || codeData.expiresAt.toMillis() <= Date.now()) {
      throw new Error('Bu kullanım kodunun süresi dolmuş. Yöneticinizden yeni bir kod isteyin.');
    }
    if (codeData.usedCount >= codeData.maxUses) {
      throw new Error('Bu kullanım kodunun kullanım sınırı dolmuştur.');
    }
    if (
      codeData.targetEmail &&
      codeData.targetEmail.trim().length > 0 &&
      codeData.targetEmail.toLowerCase() !== (userEmail ?? '').toLowerCase()
    ) {
      throw new Error('Bu kullanım kodu farklı bir öğrenci e-posta adresi için tanımlanmıştır.');
    }
    const redemptionSnap = await tx.get(redemptionRef);
    if (redemptionSnap.exists()) {
      throw new Error('Bu kullanım kodunu daha önce kullandınız.');
    }

    tx.set(redemptionRef, {
      uid,
      code,
      redeemedAt: serverTimestamp(),
    });
    tx.update(codeRef, {
      usedCount: codeData.usedCount + 1,
      updatedAt: serverTimestamp(),
    });
    tx.update(userRef, {
      accessCodeActivated: true,
      activeAccessCode: code,
      accessExpiresAt: codeData.expiresAt,
      accessActivatedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return { code, expiresAt: codeData.expiresAt };
  });
}

export async function listDemoQuestions(): Promise<FirestoreDemoQuestion[]> {
  try {
    const snap = await getDocs(query(collection(db, 'demoQuestions'), limit(LIMITS.DEMO_LIST_LIMIT)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreDemoQuestion, 'id'>) }))
      .sort((a, b) => (b.publishedAt?.toMillis?.() ?? 0) - (a.publishedAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'demoQuestions');
  }
}

export async function listDemoTopics(): Promise<FirestoreDemoTopic[]> {
  try {
    const snap = await getDocs(query(collection(db, 'demoTopics'), limit(LIMITS.DEMO_LIST_LIMIT)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreDemoTopic, 'id'>) }))
      .sort((a, b) => (b.publishedAt?.toMillis?.() ?? 0) - (a.publishedAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'demoTopics');
  }
}

export async function publishQuestionToDemo(adminUid: string, question: FirestoreQuestion): Promise<void> {
  try {
    await setDoc(doc(db, 'demoQuestions', question.id), {
      questionId: question.id,
      subjectSlug: question.subjectSlug,
      ...(question.subjectName ? { subjectName: clampString(question.subjectName, LIMITS.SUBJECT_NAME_MAX) } : {}),
      unitId: clampString(question.unitId, LIMITS.ID_MAX),
      ...(question.unitTitle ? { unitTitle: clampString(question.unitTitle, LIMITS.UNIT_TITLE_MAX) } : {}),
      topicId: clampString(question.topicId, LIMITS.ID_MAX),
      ...(question.topicTitle ? { topicTitle: clampString(question.topicTitle, LIMITS.TOPIC_TITLE_SNAPSHOT_MAX) } : {}),
      ...(question.outcomeCode ? { outcomeCode: clampString(question.outcomeCode, LIMITS.OUTCOME_CODE_MAX) } : {}),
      questionType: question.questionType,
      ...(question.questionType === 'next_gen' && question.nextGenSubtype
        ? { nextGenSubtype: question.nextGenSubtype }
        : {}),
      difficulty: question.difficulty,
      prompt: clampString(question.prompt, LIMITS.QUESTION_PROMPT_MAX),
      optionA: clampString(question.optionA, LIMITS.OPTION_MAX),
      optionB: clampString(question.optionB, LIMITS.OPTION_MAX),
      optionC: clampString(question.optionC, LIMITS.OPTION_MAX),
      optionD: clampString(question.optionD, LIMITS.OPTION_MAX),
      correctOption: question.correctOption,
      explanation: clampString(question.explanation, LIMITS.EXPLANATION_MAX),
      ...(isAllowedImageUrl(question.imageUrl)
        ? { imageUrl: clampString(question.imageUrl, LIMITS.IMAGE_URL_MAX) }
        : {}),
      publishedAt: serverTimestamp(),
      publishedBy: adminUid,
    });
    if (question.imageUrl && isFirestoreImageUrl(question.imageUrl)) {
      await updateQuestionImageVisibility(question.imageUrl, 'public');
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `demoQuestions/${question.id}`);
  }
}

export async function removeQuestionFromDemo(questionId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'demoQuestions', questionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `demoQuestions/${questionId}`);
  }
}

export async function publishTopicToDemo(adminUid: string, input: DemoTopicInput): Promise<void> {
  try {
    await setDoc(doc(db, 'demoTopics', input.topicId), {
      topicId: clampString(input.topicId, LIMITS.ID_MAX),
      subjectSlug: input.subjectSlug,
      ...(input.subjectName ? { subjectName: clampString(input.subjectName, LIMITS.SUBJECT_NAME_MAX) } : {}),
      unitId: clampString(input.unitId, LIMITS.ID_MAX),
      ...(input.unitTitle ? { unitTitle: clampString(input.unitTitle, LIMITS.UNIT_TITLE_MAX) } : {}),
      title: clampString(input.title, LIMITS.TOPIC_TITLE_SNAPSHOT_MAX),
      ...(input.description ? { description: clampString(input.description, LIMITS.TOPIC_DESC_MAX) } : {}),
      publishedAt: serverTimestamp(),
      publishedBy: adminUid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `demoTopics/${input.topicId}`);
  }
}

export async function removeTopicFromDemo(topicId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'demoTopics', topicId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `demoTopics/${topicId}`);
  }
}

export type ImportedDraftStatus = 'pending' | 'approved' | 'rejected';

export interface FirestoreImportedQuestionDraft {
  id: string;
  ownerId: string;
  sourceFileName: string;
  sourceFileType: 'pdf' | 'docx';
  sourceStoragePath?: string;
  pageNumber?: number;
  questionIndex: number;
  status: ImportedDraftStatus;
  isIncomplete: boolean;
  warningReason?: string;
  isDuplicate: boolean;
  duplicateReason?: string;
  hasVisual: boolean;
  visualDescription?: string;
  subjectSlug: SubjectSlug;
  unitId?: string;
  topicId?: string;
  outcomeId?: string;
  questionType: QuestionTypeKey;
  nextGenSubtype?: NextGenSubtype;
  difficulty: QuestionDifficultyKey;
  prompt: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: '' | AnswerOptionKey;
  explanation: string;
  imageUrl?: string;
  imagePath?: string;
  publishedQuestionId?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ImportedDraftCreateInput {
  sourceFileName: string;
  sourceFileType: 'pdf' | 'docx';
  sourceStoragePath?: string;
  pageNumber?: number;
  questionIndex: number;
  isIncomplete: boolean;
  warningReason?: string;
  isDuplicate: boolean;
  duplicateReason?: string;
  hasVisual: boolean;
  visualDescription?: string;
  subjectSlug: SubjectSlug;
  unitId?: string;
  topicId?: string;
  outcomeId?: string;
  questionType: QuestionTypeKey;
  nextGenSubtype?: NextGenSubtype;
  difficulty: QuestionDifficultyKey;
  prompt: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: '' | AnswerOptionKey;
  explanation: string;
}

export async function listMyImportedDrafts(ownerId: string): Promise<FirestoreImportedQuestionDraft[]> {
  try {
    const q = query(
      collection(db, 'importedQuestions'),
      where('ownerId', '==', ownerId),
      limit(LIMITS.IMPORT_MAX_DRAFT_LIST)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreImportedQuestionDraft, 'id'>) }))
      .filter((d) => d.status === 'pending')
      .sort((a, b) => {
        const timeDiff = (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0);
        if (timeDiff !== 0) return timeDiff;
        return a.questionIndex - b.questionIndex;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'importedQuestions');
  }
}

export async function saveImportedDraftsBatch(
  ownerId: string,
  items: ImportedDraftCreateInput[]
): Promise<FirestoreImportedQuestionDraft[]> {
  const created: FirestoreImportedQuestionDraft[] = [];
  if (items.length === 0) return created;

  try {
    const chunkSize = 400;
    for (let i = 0; i < items.length; i += chunkSize) {
      const slice = items.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      for (const item of slice) {
        const ref = doc(collection(db, 'importedQuestions'));
        const payload: Record<string, unknown> = {
          ownerId,
          sourceFileName: clampString(item.sourceFileName, LIMITS.IMPORT_FILE_NAME_MAX),
          sourceFileType: item.sourceFileType,
          questionIndex: Math.max(1, Math.min(500, Math.round(item.questionIndex))),
          status: 'pending',
          isIncomplete: Boolean(item.isIncomplete),
          isDuplicate: Boolean(item.isDuplicate),
          hasVisual: Boolean(item.hasVisual),
          subjectSlug: item.subjectSlug,
          questionType: item.questionType,
          difficulty: item.difficulty,
          prompt: clampString(item.prompt, LIMITS.QUESTION_PROMPT_MAX),
          optionA: clampString(item.optionA, LIMITS.OPTION_MAX),
          optionB: clampString(item.optionB, LIMITS.OPTION_MAX),
          optionC: clampString(item.optionC, LIMITS.OPTION_MAX),
          optionD: clampString(item.optionD, LIMITS.OPTION_MAX),
          correctOption: item.correctOption,
          explanation: clampString(item.explanation, LIMITS.EXPLANATION_MAX),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (item.sourceStoragePath && /^imports\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9._-]+\.(pdf|docx)$/.test(item.sourceStoragePath)) {
          payload.sourceStoragePath = clampString(item.sourceStoragePath, LIMITS.IMAGE_PATH_MAX);
        }
        if (typeof item.pageNumber === 'number' && item.pageNumber >= 1 && item.pageNumber <= 500) {
          payload.pageNumber = Math.round(item.pageNumber);
        }
        if (item.warningReason) payload.warningReason = clampString(item.warningReason, LIMITS.IMPORT_WARNING_MAX);
        if (item.duplicateReason) payload.duplicateReason = clampString(item.duplicateReason, LIMITS.IMPORT_WARNING_MAX);
        if (item.visualDescription) payload.visualDescription = clampString(item.visualDescription, LIMITS.IMPORT_VISUAL_DESC_MAX);
        if (item.unitId) payload.unitId = clampString(item.unitId, LIMITS.ID_MAX);
        if (item.topicId) payload.topicId = clampString(item.topicId, LIMITS.ID_MAX);
        if (item.outcomeId) payload.outcomeId = clampString(item.outcomeId, LIMITS.ID_MAX);
        if (item.questionType === 'next_gen' && item.nextGenSubtype) {
          payload.nextGenSubtype = item.nextGenSubtype;
        }
        batch.set(ref, payload);
        created.push({
          id: ref.id,
          ownerId,
          sourceFileName: payload.sourceFileName as string,
          sourceFileType: item.sourceFileType,
          ...(payload.sourceStoragePath ? { sourceStoragePath: payload.sourceStoragePath as string } : {}),
          ...(payload.pageNumber ? { pageNumber: payload.pageNumber as number } : {}),
          questionIndex: payload.questionIndex as number,
          status: 'pending',
          isIncomplete: payload.isIncomplete as boolean,
          ...(payload.warningReason ? { warningReason: payload.warningReason as string } : {}),
          isDuplicate: payload.isDuplicate as boolean,
          ...(payload.duplicateReason ? { duplicateReason: payload.duplicateReason as string } : {}),
          hasVisual: payload.hasVisual as boolean,
          ...(payload.visualDescription ? { visualDescription: payload.visualDescription as string } : {}),
          subjectSlug: item.subjectSlug,
          ...(payload.unitId ? { unitId: payload.unitId as string } : {}),
          ...(payload.topicId ? { topicId: payload.topicId as string } : {}),
          ...(payload.outcomeId ? { outcomeId: payload.outcomeId as string } : {}),
          questionType: item.questionType,
          ...(payload.nextGenSubtype ? { nextGenSubtype: payload.nextGenSubtype as NextGenSubtype } : {}),
          difficulty: item.difficulty,
          prompt: payload.prompt as string,
          optionA: payload.optionA as string,
          optionB: payload.optionB as string,
          optionC: payload.optionC as string,
          optionD: payload.optionD as string,
          correctOption: item.correctOption,
          explanation: payload.explanation as string,
        });
      }
      await batch.commit();
    }
    return created;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'importedQuestions');
  }
}

export async function updateImportedDraftInFirestore(
  draftId: string,
  patch: Partial<{
    status: ImportedDraftStatus;
    isIncomplete: boolean;
    warningReason: string;
    isDuplicate: boolean;
    duplicateReason: string;
    hasVisual: boolean;
    visualDescription: string;
    subjectSlug: SubjectSlug;
    unitId: string;
    topicId: string;
    outcomeId: string;
    questionType: QuestionTypeKey;
    nextGenSubtype: NextGenSubtype | null;
    difficulty: QuestionDifficultyKey;
    prompt: string;
    optionA: string;
    optionB: string;
    optionC: string;
    optionD: string;
    correctOption: '' | AnswerOptionKey;
    explanation: string;
    imageUrl: string | null;
    imagePath: string | null;
    publishedQuestionId: string;
  }>
): Promise<void> {
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.status !== undefined) payload.status = patch.status;
    if (patch.isIncomplete !== undefined) payload.isIncomplete = patch.isIncomplete;
    if (patch.warningReason !== undefined) payload.warningReason = clampString(patch.warningReason, LIMITS.IMPORT_WARNING_MAX);
    if (patch.isDuplicate !== undefined) payload.isDuplicate = patch.isDuplicate;
    if (patch.duplicateReason !== undefined) payload.duplicateReason = clampString(patch.duplicateReason, LIMITS.IMPORT_WARNING_MAX);
    if (patch.hasVisual !== undefined) payload.hasVisual = patch.hasVisual;
    if (patch.visualDescription !== undefined) payload.visualDescription = clampString(patch.visualDescription, LIMITS.IMPORT_VISUAL_DESC_MAX);
    if (patch.subjectSlug !== undefined) payload.subjectSlug = patch.subjectSlug;
    if (patch.unitId !== undefined) payload.unitId = clampString(patch.unitId, LIMITS.ID_MAX);
    if (patch.topicId !== undefined) payload.topicId = clampString(patch.topicId, LIMITS.ID_MAX);
    if (patch.outcomeId !== undefined) payload.outcomeId = clampString(patch.outcomeId, LIMITS.ID_MAX);
    if (patch.questionType !== undefined) payload.questionType = patch.questionType;
    if (patch.nextGenSubtype === null) payload.nextGenSubtype = deleteField();
    else if (patch.nextGenSubtype !== undefined) payload.nextGenSubtype = patch.nextGenSubtype;
    if (patch.difficulty !== undefined) payload.difficulty = patch.difficulty;
    if (patch.prompt !== undefined) payload.prompt = clampString(patch.prompt, LIMITS.QUESTION_PROMPT_MAX);
    if (patch.optionA !== undefined) payload.optionA = clampString(patch.optionA, LIMITS.OPTION_MAX);
    if (patch.optionB !== undefined) payload.optionB = clampString(patch.optionB, LIMITS.OPTION_MAX);
    if (patch.optionC !== undefined) payload.optionC = clampString(patch.optionC, LIMITS.OPTION_MAX);
    if (patch.optionD !== undefined) payload.optionD = clampString(patch.optionD, LIMITS.OPTION_MAX);
    if (patch.correctOption !== undefined) payload.correctOption = patch.correctOption;
    if (patch.explanation !== undefined) payload.explanation = clampString(patch.explanation, LIMITS.EXPLANATION_MAX);
    if (patch.imageUrl === null) payload.imageUrl = deleteField();
    else if (isAllowedImageUrl(patch.imageUrl)) payload.imageUrl = clampString(patch.imageUrl, LIMITS.IMAGE_URL_MAX);
    if (patch.imagePath === null) payload.imagePath = deleteField();
    else if (isAllowedImagePath(patch.imagePath)) payload.imagePath = clampString(patch.imagePath, LIMITS.IMAGE_PATH_MAX);
    if (patch.publishedQuestionId !== undefined) payload.publishedQuestionId = clampString(patch.publishedQuestionId, LIMITS.ID_MAX);

    await updateDoc(doc(db, 'importedQuestions', draftId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `importedQuestions/${draftId}`);
  }
}

export async function deleteImportedDraftFromFirestore(draftId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'importedQuestions', draftId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `importedQuestions/${draftId}`);
  }
}

export async function deleteImportedDraftsBatch(draftIds: string[]): Promise<void> {
  if (draftIds.length === 0) return;
  try {
    const chunkSize = 400;
    for (let i = 0; i < draftIds.length; i += chunkSize) {
      const batch = writeBatch(db);
      draftIds.slice(i, i + chunkSize).forEach((id) => {
        batch.delete(doc(db, 'importedQuestions', id));
      });
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'importedQuestions');
  }
}

export async function getQuestionById(questionId: string): Promise<FirestoreQuestion | null> {
  try {
    const snap = await getDoc(doc(db, 'questions', questionId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<FirestoreQuestion, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `questions/${questionId}`);
  }
}

export type QuestionReportReasonKey =
  | 'typo'
  | 'wrong_answer'
  | 'multiple_correct'
  | 'broken_image'
  | 'unclear'
  | 'other';

export type QuestionReportStatusKey = 'open' | 'reviewing' | 'resolved' | 'rejected';

export const REPORT_REASON_LABELS: Record<QuestionReportReasonKey, string> = {
  typo: 'Soruda yazım hatası var.',
  wrong_answer: 'Cevap anahtarı yanlış.',
  multiple_correct: 'Birden fazla doğru cevap var.',
  broken_image: 'Sorunun görseli hatalı.',
  unclear: 'Soru anlaşılmıyor.',
  other: 'Diğer.',
};

export const REPORT_STATUS_LABELS: Record<QuestionReportStatusKey, string> = {
  open: 'Açık',
  reviewing: 'İnceleniyor',
  resolved: 'Çözüldü',
  rejected: 'Reddedildi',
};

export interface FirestoreQuestionReport {
  id: string;
  questionId: string;
  questionOwnerId: string;
  questionPromptSnippet: string;
  subjectSlug: string;
  topicTitle?: string;
  reporterUid: string;
  reporterName: string;
  reason: QuestionReportReasonKey;
  description: string;
  imageUrl?: string;
  imagePath?: string;
  status: QuestionReportStatusKey;
  teacherNote?: string;
  handledByUid?: string;
  handledByName?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CreateQuestionReportInput {
  question: Pick<FirestoreQuestion, 'id' | 'ownerId' | 'prompt' | 'subjectSlug' | 'topicTitle'>;
  reason: QuestionReportReasonKey;
  description: string;
  imageUrl?: string | null;
  imagePath?: string | null;
}

export interface FirestoreTestQuestionUsage {
  questionId: string;
  testId: string;
  testTitle: string;
  usedCount: number;
  lastUsedByUid: string;
  lastUsedAt?: Timestamp;
}

export async function createQuestionReport(
  user: User,
  input: CreateQuestionReportInput
): Promise<string> {
  const reporterName = clampString(
    user.displayName || user.email?.split('@')[0] || 'Öğrenci',
    LIMITS.DISPLAY_NAME_MAX
  );
  const snippet = clampString(
    input.question.prompt.replace(/\s+/g, ' ').trim(),
    LIMITS.REPORT_SNIPPET_MAX
  );
  const payload: Record<string, unknown> = {
    questionId: clampString(input.question.id, LIMITS.ID_MAX),
    questionOwnerId: clampString(input.question.ownerId, LIMITS.ID_MAX),
    questionPromptSnippet: snippet,
    subjectSlug: input.question.subjectSlug,
    reporterUid: user.uid,
    reporterName,
    reason: input.reason,
    description: clampString(input.description.trim(), LIMITS.REPORT_DESC_MAX),
    status: 'open',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.question.topicTitle) {
    payload.topicTitle = clampString(input.question.topicTitle, LIMITS.TOPIC_TITLE_SNAPSHOT_MAX);
  }
  if (isAllowedReportImageUrl(input.imageUrl)) {
    payload.imageUrl = clampString(input.imageUrl, LIMITS.IMAGE_URL_MAX);
  }
  if (isAllowedReportImagePath(input.imagePath)) {
    payload.imagePath = clampString(input.imagePath, LIMITS.IMAGE_PATH_MAX);
  }

  try {
    const ref = await addDoc(collection(db, 'questionReports'), payload);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'questionReports');
  }
}

export async function listQuestionReportsForStaff(): Promise<FirestoreQuestionReport[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'questionReports'), limit(LIMITS.DEFAULT_LIST_LIMIT * 2))
    );
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreQuestionReport, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'questionReports');
  }
}

export async function listMyQuestionReports(uid: string): Promise<FirestoreQuestionReport[]> {
  try {
    const q = query(
      collection(db, 'questionReports'),
      where('reporterUid', '==', uid),
      limit(LIMITS.DEFAULT_LIST_LIMIT)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreQuestionReport, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'questionReports');
  }
}

export async function updateQuestionReportStatus(
  user: User,
  reportId: string,
  status: QuestionReportStatusKey,
  teacherNote?: string
): Promise<void> {
  const handledByName = clampString(
    user.displayName || user.email?.split('@')[0] || 'Öğretmen',
    LIMITS.DISPLAY_NAME_MAX
  );
  const payload: Record<string, unknown> = {
    status,
    handledByUid: user.uid,
    handledByName,
    updatedAt: serverTimestamp(),
  };
  if (teacherNote !== undefined) {
    payload.teacherNote = clampString(teacherNote.trim(), LIMITS.REPORT_TEACHER_NOTE_MAX);
  }
  try {
    await updateDoc(doc(db, 'questionReports', reportId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `questionReports/${reportId}`);
  }
}

export async function listTestQuestionUsage(): Promise<FirestoreTestQuestionUsage[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'testQuestionUsage'), limit(LIMITS.DEFAULT_LIST_LIMIT * 4))
    );
    return snap.docs.map((d) => ({
      questionId: d.id,
      ...(d.data() as Omit<FirestoreTestQuestionUsage, 'questionId'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'testQuestionUsage');
  }
}

export interface FirestoreCreditSettings {
  enabled: boolean;
  questionChargingEnabled: boolean;
  questionCreditCost: number;
  testChargingEnabled: boolean;
  testCreditCost: number;
  updatedBy?: string;
  updatedAt?: Timestamp;
}

export const DEFAULT_CREDIT_SETTINGS: FirestoreCreditSettings = {
  enabled: false,
  questionChargingEnabled: false,
  questionCreditCost: 1,
  testChargingEnabled: false,
  testCreditCost: 5,
};

export interface FirestoreCreditWallet {
  uid: string;
  totalGranted: number;
  totalUsed: number;
  balance: number;
  lastChargeId?: string;
  updatedAt?: Timestamp;
}

export type CreditDirection = 'credit' | 'debit';
export type CreditTxType = 'admin_grant' | 'admin_deduct' | 'spend';
export type CreditTargetType = 'question' | 'test' | 'manual' | 'class' | 'group';

export interface FirestoreCreditLedgerEntry {
  id: string;
  uid: string;
  direction: CreditDirection;
  type: CreditTxType;
  amount: number;
  balanceAfter: number;
  targetType?: CreditTargetType;
  targetId?: string;
  description: string;
  actorUid: string;
  actorName: string;
  createdAt?: Timestamp;
}

export interface FirestoreCreditTransaction extends FirestoreCreditLedgerEntry {
  studentName?: string;
  studentClassName?: string;
  groupName?: string;
}

export interface FirestoreStudyGroup {
  id: string;
  name: string;
  description: string;
  className?: string;
  memberUids: string[];
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export async function getCreditSettings(): Promise<FirestoreCreditSettings> {
  try {
    const snap = await getDoc(doc(db, 'creditSettings', 'global'));
    if (!snap.exists()) return { ...DEFAULT_CREDIT_SETTINGS };
    const data = snap.data() as Partial<FirestoreCreditSettings>;
    return {
      enabled: data.enabled === true,
      questionChargingEnabled: data.questionChargingEnabled === true,
      questionCreditCost:
        typeof data.questionCreditCost === 'number' && Number.isFinite(data.questionCreditCost)
          ? Math.max(0, Math.min(LIMITS.CREDIT_MAX_COST, Math.round(data.questionCreditCost)))
          : DEFAULT_CREDIT_SETTINGS.questionCreditCost,
      testChargingEnabled: data.testChargingEnabled === true,
      testCreditCost:
        typeof data.testCreditCost === 'number' && Number.isFinite(data.testCreditCost)
          ? Math.max(0, Math.min(LIMITS.CREDIT_MAX_COST, Math.round(data.testCreditCost)))
          : DEFAULT_CREDIT_SETTINGS.testCreditCost,
      updatedBy: data.updatedBy,
      updatedAt: data.updatedAt,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'creditSettings/global');
  }
}

export async function saveCreditSettings(
  adminUser: User,
  settings: Pick<
    FirestoreCreditSettings,
    | 'enabled'
    | 'questionChargingEnabled'
    | 'questionCreditCost'
    | 'testChargingEnabled'
    | 'testCreditCost'
  >
): Promise<void> {
  try {
    await setDoc(doc(db, 'creditSettings', 'global'), {
      enabled: Boolean(settings.enabled),
      questionChargingEnabled: Boolean(settings.questionChargingEnabled),
      questionCreditCost: Math.max(
        0,
        Math.min(LIMITS.CREDIT_MAX_COST, Math.round(settings.questionCreditCost || 0))
      ),
      testChargingEnabled: Boolean(settings.testChargingEnabled),
      testCreditCost: Math.max(
        0,
        Math.min(LIMITS.CREDIT_MAX_COST, Math.round(settings.testCreditCost || 0))
      ),
      updatedBy: adminUser.uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'creditSettings/global');
  }
}

export async function getCreditWallet(uid: string): Promise<FirestoreCreditWallet> {
  try {
    const snap = await getDoc(doc(db, 'creditWallets', uid));
    if (!snap.exists()) {
      return { uid, totalGranted: 0, totalUsed: 0, balance: 0 };
    }
    const data = snap.data() as Partial<FirestoreCreditWallet>;
    return {
      uid,
      totalGranted: Math.max(0, Number(data.totalGranted) || 0),
      totalUsed: Math.max(0, Number(data.totalUsed) || 0),
      balance: Math.max(0, Number(data.balance) || 0),
      lastChargeId: data.lastChargeId,
      updatedAt: data.updatedAt,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `creditWallets/${uid}`);
  }
}

export async function listAllCreditWallets(): Promise<FirestoreCreditWallet[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'creditWallets'), limit(LIMITS.DEFAULT_LIST_LIMIT * 5))
    );
    return snap.docs.map((d) => {
      const data = d.data() as Partial<FirestoreCreditWallet>;
      return {
        uid: d.id,
        totalGranted: Math.max(0, Number(data.totalGranted) || 0),
        totalUsed: Math.max(0, Number(data.totalUsed) || 0),
        balance: Math.max(0, Number(data.balance) || 0),
        lastChargeId: data.lastChargeId,
        updatedAt: data.updatedAt,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'creditWallets');
  }
}

export async function listMyCreditLedger(uid: string): Promise<FirestoreCreditLedgerEntry[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'users', uid, 'creditLedger'),
        limit(LIMITS.DEFAULT_LIST_LIMIT * 2)
      )
    );
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreCreditLedgerEntry, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/creditLedger`);
  }
}

export async function listAllCreditTransactions(): Promise<FirestoreCreditTransaction[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'creditTransactions'), limit(LIMITS.DEFAULT_LIST_LIMIT * 3))
    );
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreCreditTransaction, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'creditTransactions');
  }
}

export interface CreditTargetStudent {
  uid: string;
  displayName: string;
  className?: string;
}

export async function adjustStudentCredits(
  adminUser: User,
  target: CreditTargetStudent,
  operation: 'grant' | 'deduct',
  rawAmount: number,
  targetType: CreditTargetType,
  description: string,
  targetId?: string,
  groupName?: string
): Promise<{ appliedAmount: number; balanceAfter: number; skipped: boolean }> {
  const amount = Math.max(1, Math.min(LIMITS.CREDIT_MAX_AMOUNT, Math.round(rawAmount)));
  const actorName = clampString(
    adminUser.displayName || adminUser.email?.split('@')[0] || 'Yönetici',
    LIMITS.DISPLAY_NAME_MAX
  );
  const cleanDesc = clampString(
    description.trim() || (operation === 'grant' ? 'Yönetici kredi tanımlaması' : 'Yönetici kredi düşürmesi'),
    LIMITS.CREDIT_DESC_MAX
  );
  const cleanStudentName = clampString(target.displayName || 'Öğrenci', LIMITS.DISPLAY_NAME_MAX);
  const cleanClassName = target.className ? clampString(target.className, LIMITS.CLASS_NAME_MAX) : '';
  const cleanGroupName = groupName ? clampString(groupName, LIMITS.STUDY_GROUP_NAME_MAX) : '';

  const entryRef = doc(collection(db, 'users', target.uid, 'creditLedger'));
  const entryId = entryRef.id;
  const txId = `${target.uid}_${entryId}`;
  const walletRef = doc(db, 'creditWallets', target.uid);
  const txRef = doc(db, 'creditTransactions', txId);

  try {
    return await runTransaction(db, async (tx) => {
      const walletSnap = await tx.get(walletRef);
      const prevGranted = walletSnap.exists() ? Math.max(0, Number(walletSnap.data().totalGranted) || 0) : 0;
      const prevUsed = walletSnap.exists() ? Math.max(0, Number(walletSnap.data().totalUsed) || 0) : 0;
      const prevBalance = walletSnap.exists() ? Math.max(0, Number(walletSnap.data().balance) || 0) : 0;

      const appliedAmount = operation === 'grant' ? amount : Math.min(prevBalance, amount);
      if (appliedAmount <= 0) {
        return { appliedAmount: 0, balanceAfter: prevBalance, skipped: true };
      }

      const nextGranted =
        operation === 'grant' ? prevGranted + appliedAmount : Math.max(0, prevGranted - appliedAmount);
      const nextBalance =
        operation === 'grant' ? prevBalance + appliedAmount : Math.max(0, prevBalance - appliedAmount);

      const walletPayload: Record<string, unknown> = {
        uid: target.uid,
        totalGranted: nextGranted,
        totalUsed: prevUsed,
        balance: nextBalance,
        updatedAt: serverTimestamp(),
      };
      if (walletSnap.exists() && walletSnap.data().lastChargeId) {
        walletPayload.lastChargeId = walletSnap.data().lastChargeId;
      }

      const ledgerPayload: Record<string, unknown> = {
        id: entryId,
        uid: target.uid,
        direction: operation === 'grant' ? 'credit' : 'debit',
        type: operation === 'grant' ? 'admin_grant' : 'admin_deduct',
        amount: appliedAmount,
        balanceAfter: nextBalance,
        targetType,
        description: cleanDesc,
        actorUid: adminUser.uid,
        actorName,
        createdAt: serverTimestamp(),
      };
      if (targetId) {
        ledgerPayload.targetId = clampString(targetId, LIMITS.ID_MAX);
      }

      const txPayload: Record<string, unknown> = {
        ...ledgerPayload,
        studentName: cleanStudentName,
      };
      if (cleanClassName) txPayload.studentClassName = cleanClassName;
      if (cleanGroupName) txPayload.groupName = cleanGroupName;

      tx.set(walletRef, walletPayload);
      tx.set(entryRef, ledgerPayload);
      tx.set(txRef, txPayload);

      return { appliedAmount, balanceAfter: nextBalance, skipped: false };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `creditWallets/${target.uid}`);
  }
}

export async function adjustCreditsBulk(
  adminUser: User,
  targets: CreditTargetStudent[],
  operation: 'grant' | 'deduct',
  amount: number,
  targetType: 'class' | 'group',
  description: string,
  targetId?: string,
  groupName?: string
): Promise<{ updatedCount: number; skippedCount: number; failedCount: number }> {
  const uniqueMap = new Map<string, CreditTargetStudent>();
  for (const t of targets) {
    if (t.uid) uniqueMap.set(t.uid, t);
  }
  const uniqueTargets = Array.from(uniqueMap.values());
  let updatedCount = 0;
  let skippedCount = 0;
  let failedCount = 0;

  // Execute in small batches to avoid hammering concurrent writes.
  const chunkSize = 10;
  for (let i = 0; i < uniqueTargets.length; i += chunkSize) {
    const chunk = uniqueTargets.slice(i, i + chunkSize);
    const results = await Promise.allSettled(
      chunk.map((t) =>
        adjustStudentCredits(adminUser, t, operation, amount, targetType, description, targetId, groupName)
      )
    );
    for (const r of results) {
      if (r.status === 'fulfilled') {
        if (r.value.skipped) skippedCount += 1;
        else updatedCount += 1;
      } else {
        failedCount += 1;
      }
    }
  }

  return { updatedCount, skippedCount, failedCount };
}

export async function listStudyGroups(): Promise<FirestoreStudyGroup[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'studyGroups'), limit(LIMITS.DEFAULT_LIST_LIMIT))
    );
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreStudyGroup, 'id'>) }))
      .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'studyGroups');
  }
}

export async function createStudyGroup(
  actorUser: User,
  input: { name: string; description: string; className?: string; memberUids: string[] }
): Promise<string> {
  const cleanName = clampString(input.name, LIMITS.STUDY_GROUP_NAME_MAX);
  if (cleanName.length < LIMITS.STUDY_GROUP_NAME_MIN) {
    throw new Error(`Çalışma grubu adı en az ${LIMITS.STUDY_GROUP_NAME_MIN} karakter olmalıdır.`);
  }
  const uniqueMembers = Array.from(new Set(input.memberUids.filter(Boolean))).slice(
    0,
    LIMITS.STUDY_GROUP_MAX_MEMBERS
  );
  const cleanClassName = input.className ? clampString(input.className, LIMITS.CLASS_NAME_MAX) : '';
  try {
    const payload: Record<string, unknown> = {
      name: cleanName,
      description: clampString(input.description, LIMITS.STUDY_GROUP_DESC_MAX),
      memberUids: uniqueMembers,
      createdBy: actorUser.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (cleanClassName) payload.className = cleanClassName;
    const ref = await addDoc(collection(db, 'studyGroups'), payload);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'studyGroups');
  }
}

export async function updateStudyGroup(
  groupId: string,
  input: { name: string; description: string; className?: string; memberUids: string[] }
): Promise<void> {
  const cleanName = clampString(input.name, LIMITS.STUDY_GROUP_NAME_MAX);
  if (cleanName.length < LIMITS.STUDY_GROUP_NAME_MIN) {
    throw new Error(`Çalışma grubu adı en az ${LIMITS.STUDY_GROUP_NAME_MIN} karakter olmalıdır.`);
  }
  const uniqueMembers = Array.from(new Set(input.memberUids.filter(Boolean))).slice(
    0,
    LIMITS.STUDY_GROUP_MAX_MEMBERS
  );
  const cleanClassName = input.className ? clampString(input.className, LIMITS.CLASS_NAME_MAX) : '';
  try {
    const payload: Record<string, unknown> = {
      name: cleanName,
      description: clampString(input.description, LIMITS.STUDY_GROUP_DESC_MAX),
      memberUids: uniqueMembers,
      className: cleanClassName ? cleanClassName : deleteField(),
      updatedAt: serverTimestamp(),
    };
    await updateDoc(doc(db, 'studyGroups', groupId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `studyGroups/${groupId}`);
  }
}

export async function deleteStudyGroup(groupId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'studyGroups', groupId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `studyGroups/${groupId}`);
  }
}

// ==========================================
// Student Directory (PII-free for teachers)
// ==========================================

export interface FirestoreStudentDirectoryEntry {
  uid: string;
  displayName: string;
  className?: string;
  schoolName?: string;
  role: 'student';
  updatedAt?: Timestamp;
}

export async function upsertStudentDirectoryEntry(input: {
  uid: string;
  displayName: string;
  className?: string;
  schoolName?: string;
}): Promise<void> {
  if (!input.uid) return;
  const payload: Record<string, unknown> = {
    uid: clampString(input.uid, LIMITS.ID_MAX),
    displayName: clampString(input.displayName || 'Öğrenci', LIMITS.DISPLAY_NAME_MAX),
    role: 'student',
    updatedAt: serverTimestamp(),
  };
  const cls = input.className ? clampString(input.className, LIMITS.CLASS_NAME_MAX) : '';
  const sch = input.schoolName ? clampString(input.schoolName, LIMITS.SCHOOL_NAME_MAX) : '';
  if (cls) payload.className = cls;
  if (sch) payload.schoolName = sch;
  try {
    await setDoc(doc(db, 'studentDirectory', input.uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `studentDirectory/${input.uid}`);
  }
}

export async function listStudentDirectoryForStaff(
  isAdmin: boolean
): Promise<FirestoreStudentDirectoryEntry[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'studentDirectory'), limit(LIMITS.DEFAULT_LIST_LIMIT * 5))
    );
    const map = new Map<string, FirestoreStudentDirectoryEntry>();
    snap.docs.forEach((d) => {
      const data = d.data() as Omit<FirestoreStudentDirectoryEntry, 'uid'>;
      map.set(d.id, { uid: d.id, ...data, role: 'student' });
    });

    if (isAdmin) {
      try {
        const usersSnap = await getDocs(
          query(collection(db, 'users'), where('role', '==', 'student'), limit(LIMITS.DEFAULT_LIST_LIMIT * 5))
        );
        usersSnap.docs.forEach((d) => {
          if (!map.has(d.id)) {
            const u = d.data() as Partial<FirestoreUserProfile>;
            map.set(d.id, {
              uid: d.id,
              displayName: u.displayName || 'Öğrenci',
              className: u.className,
              schoolName: u.schoolName,
              role: 'student',
            });
          }
        });
      } catch {
        // Admin merge is best-effort
      }
    }

    return Array.from(map.values()).sort((a, b) =>
      a.displayName.localeCompare(b.displayName, 'tr')
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'studentDirectory');
  }
}

// ==========================================
// Test Assignments (Test Gönderme & Takip)
// ==========================================

export type TestAssignmentTargetType = 'student' | 'class' | 'group' | 'multi' | 'selected';

export interface FirestoreTestAssignment {
  id: string;
  testId: string;
  testOwnerId: string;
  testTitle: string;
  shareCode?: string;
  subjectSlug: string;
  assignedByUid: string;
  assignedByName: string;
  targetType: TestAssignmentTargetType;
  targetClassNames: string[];
  targetGroupIds: string[];
  targetGroupNames: string[];
  targetStudentUids: string[];
  startAt?: Timestamp | null;
  endAt?: Timestamp | null;
  durationMinutes: number;
  creditCost?: number;
  allowResultView: boolean;
  note?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CreateTestAssignmentInput {
  test: FirestoreTestSheet;
  targetType: TestAssignmentTargetType;
  targetClassNames: string[];
  targetGroupIds: string[];
  targetGroupNames: string[];
  targetStudentUids: string[];
  startAt?: Date | null;
  endAt?: Date | null;
  durationMinutes: number;
  creditCost?: number | null;
  allowResultView: boolean;
  note?: string;
}

export async function createTestAssignment(
  teacherUser: User,
  input: CreateTestAssignmentInput
): Promise<string> {
  const uniqueStudents = Array.from(new Set(input.targetStudentUids.filter(Boolean))).slice(
    0,
    LIMITS.ASSIGNMENT_MAX_STUDENTS
  );
  if (uniqueStudents.length === 0) {
    throw new Error('Test gönderilecek en az bir öğrenci seçilmelidir.');
  }
  const assignedByName = clampString(
    teacherUser.displayName || teacherUser.email?.split('@')[0] || 'Öğretmen',
    LIMITS.DISPLAY_NAME_MAX
  );
  const payload: Record<string, unknown> = {
    testId: clampString(input.test.id, LIMITS.ID_MAX),
    testOwnerId: clampString(input.test.ownerId, LIMITS.ID_MAX),
    testTitle: clampString(input.test.title, LIMITS.TEST_TITLE_MAX),
    subjectSlug: input.test.subjectSlug,
    assignedByUid: teacherUser.uid,
    assignedByName,
    targetType: input.targetType,
    targetClassNames: Array.from(new Set(input.targetClassNames.filter(Boolean))).slice(
      0,
      LIMITS.ASSIGNMENT_MAX_TARGETS
    ),
    targetGroupIds: Array.from(new Set(input.targetGroupIds.filter(Boolean))).slice(
      0,
      LIMITS.ASSIGNMENT_MAX_TARGETS
    ),
    targetGroupNames: Array.from(new Set(input.targetGroupNames.filter(Boolean))).slice(
      0,
      LIMITS.ASSIGNMENT_MAX_TARGETS
    ),
    targetStudentUids: uniqueStudents,
    durationMinutes: Math.max(
      LIMITS.TEST_MIN_DURATION,
      Math.min(LIMITS.TEST_MAX_DURATION, Math.round(input.durationMinutes || input.test.durationMinutes))
    ),
    allowResultView: Boolean(input.allowResultView),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.test.shareCode) {
    payload.shareCode = input.test.shareCode;
  }
  if (input.startAt instanceof Date && !Number.isNaN(input.startAt.getTime())) {
    payload.startAt = Timestamp.fromDate(input.startAt);
  }
  if (input.endAt instanceof Date && !Number.isNaN(input.endAt.getTime())) {
    payload.endAt = Timestamp.fromDate(input.endAt);
  }
  if (typeof input.creditCost === 'number' && Number.isFinite(input.creditCost) && input.creditCost >= 0) {
    payload.creditCost = Math.min(LIMITS.CREDIT_MAX_COST, Math.round(input.creditCost));
  }
  if (input.note && input.note.trim()) {
    payload.note = clampString(input.note.trim(), LIMITS.ASSIGNMENT_NOTE_MAX);
  }

  try {
    const ref = await addDoc(collection(db, 'testAssignments'), payload);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'testAssignments');
  }
}

export async function listTeacherTestAssignments(
  teacherUid: string,
  isAdmin: boolean
): Promise<FirestoreTestAssignment[]> {
  try {
    const q = isAdmin
      ? query(collection(db, 'testAssignments'), limit(LIMITS.DEFAULT_LIST_LIMIT * 2))
      : query(
          collection(db, 'testAssignments'),
          where('assignedByUid', '==', teacherUid),
          limit(LIMITS.DEFAULT_LIST_LIMIT * 2)
        );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreTestAssignment, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'testAssignments');
  }
}

export async function listStudentTestAssignments(
  studentUid: string
): Promise<FirestoreTestAssignment[]> {
  try {
    const q = query(
      collection(db, 'testAssignments'),
      where('targetStudentUids', 'array-contains', studentUid),
      limit(LIMITS.DEFAULT_LIST_LIMIT)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreTestAssignment, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'testAssignments');
  }
}

export async function deleteTestAssignment(assignmentId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'testAssignments', assignmentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `testAssignments/${assignmentId}`);
  }
}

// ==========================================
// Weekly Study Plans & Progress Tracking
// ==========================================

export type WeekDayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export const WEEK_DAYS: Array<{ key: WeekDayKey; label: string; short: string }> = [
  { key: 'mon', label: 'Pazartesi', short: 'Pzt' },
  { key: 'tue', label: 'Salı', short: 'Sal' },
  { key: 'wed', label: 'Çarşamba', short: 'Çar' },
  { key: 'thu', label: 'Perşembe', short: 'Per' },
  { key: 'fri', label: 'Cuma', short: 'Cum' },
  { key: 'sat', label: 'Cumartesi', short: 'Cmt' },
  { key: 'sun', label: 'Pazar', short: 'Paz' },
];

export type WeeklyPlanItemStatus = 'done' | 'not_done' | 'partial';

export interface WeeklyPlanItem {
  id: string;
  day: WeekDayKey;
  subjectSlug: string;
  subjectName: string;
  unitTitle?: string;
  topicId?: string;
  topicTitle: string;
  outcomeCode?: string;
  outcomeText?: string;
  questionIds: string[];
  durationMinutes: number;
  recommendedTime?: string;
  isAutoReview?: boolean;
  approved?: boolean;
  note?: string;
}

export type WeeklyPlanTargetType = 'student' | 'class' | 'group' | 'multi';

export interface FirestoreWeeklyPlan {
  id: string;
  title: string;
  description: string;
  weekStart: string;
  ownerId: string;
  ownerName: string;
  targetType: WeeklyPlanTargetType;
  targetClassNames: string[];
  targetGroupIds: string[];
  targetGroupNames: string[];
  targetStudentUids: string[];
  dailyDurationMinutes: number;
  dailyMinutesByDay?: Partial<Record<WeekDayKey, number>>;
  items: WeeklyPlanItem[];
  status: 'draft' | 'published';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface FirestoreWeeklyPlanProgress {
  planId: string;
  studentUid: string;
  studentName: string;
  studentClassName?: string;
  itemStatuses: Record<string, WeeklyPlanItemStatus>;
  updatedAt?: Timestamp;
}

export interface SaveWeeklyPlanInput {
  title: string;
  description: string;
  weekStart: string;
  targetType: WeeklyPlanTargetType;
  targetClassNames: string[];
  targetGroupIds: string[];
  targetGroupNames: string[];
  targetStudentUids: string[];
  dailyDurationMinutes: number;
  dailyMinutesByDay?: Partial<Record<WeekDayKey, number>>;
  items: WeeklyPlanItem[];
  status: 'draft' | 'published';
}

function sanitizeWeeklyPlanItems(items: WeeklyPlanItem[]): WeeklyPlanItem[] {
  return items.slice(0, LIMITS.WEEKLY_PLAN_MAX_ITEMS).map((item) => {
    const clean: WeeklyPlanItem = {
      id: clampString(item.id || `item-${Math.random().toString(36).slice(2, 9)}`, 80),
      day: item.day,
      subjectSlug: clampString(item.subjectSlug || 'genel', 48),
      subjectName: clampString(item.subjectName || item.subjectSlug || 'Genel', 120),
      topicTitle: clampString(item.topicTitle || 'Genel Çalışma', 200),
      questionIds: Array.from(new Set((item.questionIds ?? []).filter(Boolean))).slice(0, 30),
      durationMinutes: Math.max(5, Math.min(240, Math.round(item.durationMinutes || 25))),
    };
    if (item.unitTitle) clean.unitTitle = clampString(item.unitTitle, 200);
    if (item.topicId) clean.topicId = clampString(item.topicId, 128);
    if (item.outcomeCode) clean.outcomeCode = clampString(item.outcomeCode, 64);
    if (item.outcomeText) clean.outcomeText = clampString(item.outcomeText, 400);
    if (item.recommendedTime) clean.recommendedTime = clampString(item.recommendedTime, 20);
    if (item.isAutoReview !== undefined) clean.isAutoReview = Boolean(item.isAutoReview);
    if (item.approved !== undefined) clean.approved = Boolean(item.approved);
    if (item.note) clean.note = clampString(item.note, 300);
    return clean;
  });
}

export async function createWeeklyPlan(
  teacherUser: User,
  input: SaveWeeklyPlanInput
): Promise<string> {
  const cleanTitle = clampString(input.title, LIMITS.WEEKLY_PLAN_TITLE_MAX);
  if (cleanTitle.length < LIMITS.WEEKLY_PLAN_TITLE_MIN) {
    throw new Error('Plan başlığı en az 2 karakter olmalıdır.');
  }
  const ownerName = clampString(
    teacherUser.displayName || teacherUser.email?.split('@')[0] || 'Öğretmen',
    LIMITS.DISPLAY_NAME_MAX
  );
  const payload: Record<string, unknown> = {
    title: cleanTitle,
    description: clampString(input.description || '', LIMITS.WEEKLY_PLAN_DESC_MAX),
    weekStart: /^\d{4}-\d{2}-\d{2}$/.test(input.weekStart)
      ? input.weekStart
      : new Date().toISOString().slice(0, 10),
    ownerId: teacherUser.uid,
    ownerName,
    targetType: input.targetType,
    targetClassNames: Array.from(new Set(input.targetClassNames.filter(Boolean))).slice(
      0,
      LIMITS.ASSIGNMENT_MAX_TARGETS
    ),
    targetGroupIds: Array.from(new Set(input.targetGroupIds.filter(Boolean))).slice(
      0,
      LIMITS.ASSIGNMENT_MAX_TARGETS
    ),
    targetGroupNames: Array.from(new Set(input.targetGroupNames.filter(Boolean))).slice(
      0,
      LIMITS.ASSIGNMENT_MAX_TARGETS
    ),
    targetStudentUids: Array.from(new Set(input.targetStudentUids.filter(Boolean))).slice(
      0,
      LIMITS.ASSIGNMENT_MAX_STUDENTS
    ),
    dailyDurationMinutes: Math.max(
      LIMITS.WEEKLY_PLAN_MIN_DAILY_MIN,
      Math.min(LIMITS.WEEKLY_PLAN_MAX_DAILY_MIN, Math.round(input.dailyDurationMinutes || 60))
    ),
    items: sanitizeWeeklyPlanItems(input.items),
    status: input.status,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.dailyMinutesByDay) {
    payload.dailyMinutesByDay = input.dailyMinutesByDay;
  }

  try {
    const ref = await addDoc(collection(db, 'weeklyPlans'), payload);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'weeklyPlans');
  }
}

export async function updateWeeklyPlan(
  planId: string,
  input: SaveWeeklyPlanInput
): Promise<void> {
  const cleanTitle = clampString(input.title, LIMITS.WEEKLY_PLAN_TITLE_MAX);
  if (cleanTitle.length < LIMITS.WEEKLY_PLAN_TITLE_MIN) {
    throw new Error('Plan başlığı en az 2 karakter olmalıdır.');
  }
  const payload: Record<string, unknown> = {
    title: cleanTitle,
    description: clampString(input.description || '', LIMITS.WEEKLY_PLAN_DESC_MAX),
    weekStart: /^\d{4}-\d{2}-\d{2}$/.test(input.weekStart)
      ? input.weekStart
      : new Date().toISOString().slice(0, 10),
    targetType: input.targetType,
    targetClassNames: Array.from(new Set(input.targetClassNames.filter(Boolean))).slice(
      0,
      LIMITS.ASSIGNMENT_MAX_TARGETS
    ),
    targetGroupIds: Array.from(new Set(input.targetGroupIds.filter(Boolean))).slice(
      0,
      LIMITS.ASSIGNMENT_MAX_TARGETS
    ),
    targetGroupNames: Array.from(new Set(input.targetGroupNames.filter(Boolean))).slice(
      0,
      LIMITS.ASSIGNMENT_MAX_TARGETS
    ),
    targetStudentUids: Array.from(new Set(input.targetStudentUids.filter(Boolean))).slice(
      0,
      LIMITS.ASSIGNMENT_MAX_STUDENTS
    ),
    dailyDurationMinutes: Math.max(
      LIMITS.WEEKLY_PLAN_MIN_DAILY_MIN,
      Math.min(LIMITS.WEEKLY_PLAN_MAX_DAILY_MIN, Math.round(input.dailyDurationMinutes || 60))
    ),
    items: sanitizeWeeklyPlanItems(input.items),
    status: input.status,
    updatedAt: serverTimestamp(),
  };
  if (input.dailyMinutesByDay) {
    payload.dailyMinutesByDay = input.dailyMinutesByDay;
  }

  try {
    await updateDoc(doc(db, 'weeklyPlans', planId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `weeklyPlans/${planId}`);
  }
}

export async function deleteWeeklyPlan(planId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'weeklyPlans', planId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `weeklyPlans/${planId}`);
  }
}

export async function listTeacherWeeklyPlans(
  teacherUid: string,
  isAdmin: boolean
): Promise<FirestoreWeeklyPlan[]> {
  try {
    const q = isAdmin
      ? query(collection(db, 'weeklyPlans'), limit(LIMITS.DEFAULT_LIST_LIMIT * 2))
      : query(
          collection(db, 'weeklyPlans'),
          where('ownerId', '==', teacherUid),
          limit(LIMITS.DEFAULT_LIST_LIMIT * 2)
        );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreWeeklyPlan, 'id'>) }))
      .sort((a, b) => (b.updatedAt?.toMillis?.() ?? b.createdAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'weeklyPlans');
  }
}

export async function listStudentWeeklyPlans(studentUid: string): Promise<FirestoreWeeklyPlan[]> {
  try {
    const q = query(
      collection(db, 'weeklyPlans'),
      where('status', '==', 'published'),
      where('targetStudentUids', 'array-contains', studentUid),
      limit(LIMITS.DEFAULT_LIST_LIMIT)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FirestoreWeeklyPlan, 'id'>) }))
      .sort((a, b) => b.weekStart.localeCompare(a.weekStart));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'weeklyPlans');
  }
}

export async function getStudentWeeklyPlanProgress(
  planId: string,
  studentUid: string
): Promise<FirestoreWeeklyPlanProgress | null> {
  try {
    const snap = await getDoc(doc(db, 'weeklyPlans', planId, 'progress', studentUid));
    if (!snap.exists()) return null;
    return snap.data() as FirestoreWeeklyPlanProgress;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `weeklyPlans/${planId}/progress/${studentUid}`);
  }
}

export async function listWeeklyPlanProgressForTeacher(
  planId: string
): Promise<FirestoreWeeklyPlanProgress[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'weeklyPlans', planId, 'progress'), limit(LIMITS.ASSIGNMENT_MAX_STUDENTS))
    );
    return snap.docs.map((d) => d.data() as FirestoreWeeklyPlanProgress);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `weeklyPlans/${planId}/progress`);
  }
}

export async function saveStudentWeeklyPlanProgress(
  planId: string,
  student: { uid: string; displayName: string; className?: string },
  itemStatuses: Record<string, WeeklyPlanItemStatus>
): Promise<void> {
  const payload: Record<string, unknown> = {
    planId,
    studentUid: student.uid,
    studentName: clampString(student.displayName || 'Öğrenci', LIMITS.DISPLAY_NAME_MAX),
    itemStatuses,
    updatedAt: serverTimestamp(),
  };
  if (student.className) {
    payload.studentClassName = clampString(student.className, LIMITS.CLASS_NAME_MAX);
  }
  try {
    await setDoc(doc(db, 'weeklyPlans', planId, 'progress', student.uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `weeklyPlans/${planId}/progress/${student.uid}`);
  }
}

