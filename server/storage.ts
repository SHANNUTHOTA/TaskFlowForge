import { users, quizzes, questions, quizAttempts, type User, type InsertUser, type Quiz, type InsertQuiz, type Question, type InsertQuestion, type QuizAttempt, type InsertQuizAttempt } from "@shared/schema";
import { db } from "./db";
import { eq, desc, and } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  // User management
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined>;
  deleteUser(id: string): Promise<boolean>;
  getAllUsers(): Promise<User[]>;

  // Quiz management
  getQuiz(id: string): Promise<Quiz | undefined>;
  getQuizWithQuestions(id: string): Promise<(Quiz & { questions: Question[] }) | undefined>;
  createQuiz(quiz: InsertQuiz, createdBy: string): Promise<Quiz>;
  updateQuiz(id: string, updates: Partial<InsertQuiz>): Promise<Quiz | undefined>;
  deleteQuiz(id: string): Promise<boolean>;
  getQuizzesByCreator(createdBy: string): Promise<Quiz[]>;
  getAllActiveQuizzes(): Promise<Quiz[]>;

  // Question management
  getQuestion(id: string): Promise<Question | undefined>;
  createQuestion(question: InsertQuestion): Promise<Question>;
  updateQuestion(id: string, updates: Partial<InsertQuestion>): Promise<Question | undefined>;
  deleteQuestion(id: string): Promise<boolean>;
  getQuestionsByQuiz(quizId: string): Promise<Question[]>;

  // Quiz attempts
  createQuizAttempt(attempt: InsertQuizAttempt): Promise<QuizAttempt>;
  getQuizAttemptsByUser(userId: string): Promise<(QuizAttempt & { quiz: Quiz })[]>;
  getQuizAttemptsByQuiz(quizId: string): Promise<(QuizAttempt & { user: User })[]>;
  getBestScoreForUser(userId: string, quizId: string): Promise<number | null>;

  sessionStore: any;
}

export class DatabaseStorage implements IStorage {
  sessionStore: any;

  constructor() {
    this.sessionStore = new PostgresSessionStore({ 
      pool, 
      createTableIfMissing: true 
    });
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  async deleteUser(id: string): Promise<boolean> {
    const result = await db.delete(users).where(eq(users.id, id));
    return (result.rowCount || 0) > 0;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  // Quiz methods
  async getQuiz(id: string): Promise<Quiz | undefined> {
    const [quiz] = await db.select().from(quizzes).where(eq(quizzes.id, id));
    return quiz || undefined;
  }

  async getQuizWithQuestions(id: string): Promise<(Quiz & { questions: Question[] }) | undefined> {
    const quiz = await this.getQuiz(id);
    if (!quiz) return undefined;

    const quizQuestions = await this.getQuestionsByQuiz(id);
    return { ...quiz, questions: quizQuestions };
  }

  async createQuiz(quiz: InsertQuiz, createdBy: string): Promise<Quiz> {
    const [newQuiz] = await db
      .insert(quizzes)
      .values({ ...quiz, createdBy })
      .returning();
    return newQuiz;
  }

  async updateQuiz(id: string, updates: Partial<InsertQuiz>): Promise<Quiz | undefined> {
    const [quiz] = await db
      .update(quizzes)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(quizzes.id, id))
      .returning();
    return quiz || undefined;
  }

  async deleteQuiz(id: string): Promise<boolean> {
    const result = await db.delete(quizzes).where(eq(quizzes.id, id));
    return (result.rowCount || 0) > 0;
  }

  async getQuizzesByCreator(createdBy: string): Promise<Quiz[]> {
    return await db
      .select()
      .from(quizzes)
      .where(eq(quizzes.createdBy, createdBy))
      .orderBy(desc(quizzes.createdAt));
  }

  async getAllActiveQuizzes(): Promise<Quiz[]> {
    return await db
      .select()
      .from(quizzes)
      .where(eq(quizzes.status, "active"))
      .orderBy(desc(quizzes.createdAt));
  }

  // Question methods
  async getQuestion(id: string): Promise<Question | undefined> {
    const [question] = await db.select().from(questions).where(eq(questions.id, id));
    return question || undefined;
  }

  async createQuestion(question: InsertQuestion): Promise<Question> {
    const [newQuestion] = await db
      .insert(questions)
      .values(question)
      .returning();
    return newQuestion;
  }

  async updateQuestion(id: string, updates: Partial<InsertQuestion>): Promise<Question | undefined> {
    const [question] = await db
      .update(questions)
      .set(updates)
      .where(eq(questions.id, id))
      .returning();
    return question || undefined;
  }

  async deleteQuestion(id: string): Promise<boolean> {
    const result = await db.delete(questions).where(eq(questions.id, id));
    return (result.rowCount || 0) > 0;
  }

  async getQuestionsByQuiz(quizId: string): Promise<Question[]> {
    return await db
      .select()
      .from(questions)
      .where(eq(questions.quizId, quizId))
      .orderBy(questions.createdAt);
  }

  // Quiz attempts
  async createQuizAttempt(attempt: InsertQuizAttempt): Promise<QuizAttempt> {
    const [newAttempt] = await db
      .insert(quizAttempts)
      .values(attempt)
      .returning();
    return newAttempt;
  }

  async getQuizAttemptsByUser(userId: string): Promise<(QuizAttempt & { quiz: Quiz })[]> {
    return await db
      .select({
        id: quizAttempts.id,
        quizId: quizAttempts.quizId,
        userId: quizAttempts.userId,
        score: quizAttempts.score,
        totalQuestions: quizAttempts.totalQuestions,
        timeSpent: quizAttempts.timeSpent,
        answers: quizAttempts.answers,
        completedAt: quizAttempts.completedAt,
        quiz: quizzes,
      })
      .from(quizAttempts)
      .innerJoin(quizzes, eq(quizAttempts.quizId, quizzes.id))
      .where(eq(quizAttempts.userId, userId))
      .orderBy(desc(quizAttempts.completedAt));
  }

  async getQuizAttemptsByQuiz(quizId: string): Promise<(QuizAttempt & { user: User })[]> {
    return await db
      .select({
        id: quizAttempts.id,
        quizId: quizAttempts.quizId,
        userId: quizAttempts.userId,
        score: quizAttempts.score,
        totalQuestions: quizAttempts.totalQuestions,
        timeSpent: quizAttempts.timeSpent,
        answers: quizAttempts.answers,
        completedAt: quizAttempts.completedAt,
        user: users,
      })
      .from(quizAttempts)
      .innerJoin(users, eq(quizAttempts.userId, users.id))
      .where(eq(quizAttempts.quizId, quizId))
      .orderBy(desc(quizAttempts.completedAt));
  }

  async getBestScoreForUser(userId: string, quizId: string): Promise<number | null> {
    const attempts = await db
      .select({ score: quizAttempts.score })
      .from(quizAttempts)
      .where(and(eq(quizAttempts.userId, userId), eq(quizAttempts.quizId, quizId)));
    
    if (attempts.length === 0) return null;
    return Math.max(...attempts.map(a => a.score));
  }
}

export const storage = new DatabaseStorage();
