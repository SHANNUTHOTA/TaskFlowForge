import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { insertUserSchema, insertQuizSchema, insertQuestionSchema, insertQuizAttemptSchema } from "@shared/schema";
import { z } from "zod";

export function registerRoutes(app: Express): Server {
  // Setup authentication routes
  setupAuth(app);

  // Admin routes - User management
  app.get("/api/admin/users", requireAuth, requireRole(["admin"]), async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  app.post("/api/admin/users", requireAuth, requireRole(["admin"]), async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      const user = await storage.createUser(userData);
      res.status(201).json(user);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create user" });
      }
    }
  });

  app.put("/api/admin/users/:id", requireAuth, requireRole(["admin"]), async (req, res) => {
    try {
      const updates = insertUserSchema.partial().parse(req.body);
      const user = await storage.updateUser(req.params.id, updates);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to update user" });
      }
    }
  });

  app.delete("/api/admin/users/:id", requireAuth, requireRole(["admin"]), async (req, res) => {
    try {
      const success = await storage.deleteUser(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "User not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete user" });
    }
  });

  // Quiz management routes (Admin and Manager)
  app.get("/api/quizzes", requireAuth, async (req, res) => {
    try {
      let quizzes;
      if (req.user!.role === "admin") {
        quizzes = await storage.getAllActiveQuizzes();
      } else if (req.user!.role === "manager") {
        quizzes = await storage.getQuizzesByCreator(req.user!.id);
      } else {
        quizzes = await storage.getAllActiveQuizzes();
      }
      res.json(quizzes);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch quizzes" });
    }
  });

  app.get("/api/quizzes/:id", requireAuth, async (req, res) => {
    try {
      const quiz = await storage.getQuizWithQuestions(req.params.id);
      if (!quiz) {
        return res.status(404).json({ error: "Quiz not found" });
      }
      res.json(quiz);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch quiz" });
    }
  });

  app.post("/api/quizzes", requireAuth, requireRole(["admin", "manager"]), async (req, res) => {
    try {
      const quizData = insertQuizSchema.parse(req.body);
      const quiz = await storage.createQuiz(quizData, req.user!.id);
      res.status(201).json(quiz);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create quiz" });
      }
    }
  });

  app.put("/api/quizzes/:id", requireAuth, requireRole(["admin", "manager"]), async (req, res) => {
    try {
      const updates = insertQuizSchema.partial().parse(req.body);
      const quiz = await storage.updateQuiz(req.params.id, updates);
      if (!quiz) {
        return res.status(404).json({ error: "Quiz not found" });
      }
      res.json(quiz);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to update quiz" });
      }
    }
  });

  app.delete("/api/quizzes/:id", requireAuth, requireRole(["admin", "manager"]), async (req, res) => {
    try {
      const success = await storage.deleteQuiz(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Quiz not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete quiz" });
    }
  });

  // Question management
  app.post("/api/quizzes/:quizId/questions", requireAuth, requireRole(["admin", "manager"]), async (req, res) => {
    try {
      const questionData = insertQuestionSchema.parse({ ...req.body, quizId: req.params.quizId });
      const question = await storage.createQuestion(questionData);
      res.status(201).json(question);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create question" });
      }
    }
  });

  app.put("/api/questions/:id", requireAuth, requireRole(["admin", "manager"]), async (req, res) => {
    try {
      const updates = insertQuestionSchema.partial().parse(req.body);
      const question = await storage.updateQuestion(req.params.id, updates);
      if (!question) {
        return res.status(404).json({ error: "Question not found" });
      }
      res.json(question);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to update question" });
      }
    }
  });

  app.delete("/api/questions/:id", requireAuth, requireRole(["admin", "manager"]), async (req, res) => {
    try {
      const success = await storage.deleteQuestion(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Question not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete question" });
    }
  });

  // Quiz attempts (Students)
  app.post("/api/quizzes/:id/attempt", requireAuth, requireRole(["student"]), async (req, res) => {
    try {
      const attemptData = insertQuizAttemptSchema.parse({
        ...req.body,
        quizId: req.params.id,
        userId: req.user!.id,
      });
      const attempt = await storage.createQuizAttempt(attemptData);
      res.status(201).json(attempt);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to submit quiz attempt" });
      }
    }
  });

  app.get("/api/student/attempts", requireAuth, requireRole(["student"]), async (req, res) => {
    try {
      const attempts = await storage.getQuizAttemptsByUser(req.user!.id);
      res.json(attempts);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch quiz attempts" });
    }
  });

  app.get("/api/student/best-score/:quizId", requireAuth, requireRole(["student"]), async (req, res) => {
    try {
      const bestScore = await storage.getBestScoreForUser(req.user!.id, req.params.quizId);
      res.json({ bestScore });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch best score" });
    }
  });

  // Quiz results (Manager/Admin)
  app.get("/api/quizzes/:id/attempts", requireAuth, requireRole(["admin", "manager"]), async (req, res) => {
    try {
      const attempts = await storage.getQuizAttemptsByQuiz(req.params.id);
      res.json(attempts);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch quiz attempts" });
    }
  });

  // Profile management
  app.put("/api/profile", requireAuth, async (req, res) => {
    try {
      const updates = insertUserSchema.partial().omit({ role: true }).parse(req.body);
      const user = await storage.updateUser(req.user!.id, updates);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors });
      } else {
        res.status(500).json({ error: "Failed to update profile" });
      }
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

// Middleware functions
function requireAuth(req: any, res: any, next: any) {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ error: "Authentication required" });
  }
  next();
}

function requireRole(roles: string[]) {
  return (req: any, res: any, next: any) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Insufficient permissions" });
    }
    next();
  };
}
