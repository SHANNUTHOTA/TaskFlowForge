import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileText, Activity, BarChart, Plus, Edit, Trash2, LogOut, Eye } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertQuizSchema, insertQuestionSchema, type Quiz, type Question, type QuizAttempt } from "@shared/schema";
import { z } from "zod";

const createQuizSchema = insertQuizSchema;
const createQuestionSchema = insertQuestionSchema.extend({
  options: z.array(z.string()).min(2, "At least 2 options required"),
});

type CreateQuizForm = z.infer<typeof createQuizSchema>;
type CreateQuestionForm = z.infer<typeof createQuestionSchema>;

export default function ManagerDashboard() {
  const { user, logoutMutation } = useAuth();
  const { toast } = useToast();
  const [createQuizOpen, setCreateQuizOpen] = useState(false);
  const [selectedQuiz, setSelectedQuiz] = useState<Quiz | null>(null);
  const [createQuestionOpen, setCreateQuestionOpen] = useState(false);

  const { data: quizzes = [], isLoading: quizzesLoading } = useQuery<Quiz[]>({
    queryKey: ["/api/quizzes"],
  });

  const createQuizForm = useForm<CreateQuizForm>({
    resolver: zodResolver(createQuizSchema),
    defaultValues: {
      title: "",
      description: "",
      duration: 30,
      status: "draft",
    },
  });

  const createQuestionForm = useForm<CreateQuestionForm>({
    resolver: zodResolver(createQuestionSchema),
    defaultValues: {
      question: "",
      options: ["", "", "", ""],
      correctAnswer: 0,
      quizId: "",
    },
  });

  const createQuizMutation = useMutation({
    mutationFn: async (quizData: CreateQuizForm) => {
      const res = await apiRequest("POST", "/api/quizzes", quizData);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quizzes"] });
      setCreateQuizOpen(false);
      createQuizForm.reset();
      toast({ title: "Success", description: "Quiz created successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateQuizMutation = useMutation({
    mutationFn: async ({ id, ...data }: Partial<Quiz> & { id: string }) => {
      const res = await apiRequest("PUT", `/api/quizzes/${id}`, data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quizzes"] });
      toast({ title: "Success", description: "Quiz updated successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteQuizMutation = useMutation({
    mutationFn: async (quizId: string) => {
      await apiRequest("DELETE", `/api/quizzes/${quizId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quizzes"] });
      toast({ title: "Success", description: "Quiz deleted successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const createQuestionMutation = useMutation({
    mutationFn: async (questionData: CreateQuestionForm) => {
      const res = await apiRequest("POST", `/api/quizzes/${questionData.quizId}/questions`, questionData);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quizzes"] });
      setCreateQuestionOpen(false);
      createQuestionForm.reset();
      toast({ title: "Success", description: "Question added successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleCreateQuiz = (data: CreateQuizForm) => {
    createQuizMutation.mutate(data);
  };

  const handlePublishQuiz = (quiz: Quiz) => {
    updateQuizMutation.mutate({
      id: quiz.id,
      status: quiz.status === "active" ? "inactive" : "active",
    });
  };

  const handleDeleteQuiz = (quizId: string) => {
    if (confirm("Are you sure you want to delete this quiz?")) {
      deleteQuizMutation.mutate(quizId);
    }
  };

  const handleCreateQuestion = (data: CreateQuestionForm) => {
    createQuestionMutation.mutate(data);
  };

  const stats = {
    myQuizzes: quizzes.length,
    activeQuizzes: quizzes.filter(q => q.status === "active").length,
    draftQuizzes: quizzes.filter(q => q.status === "draft").length,
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-xl font-bold text-primary">EduManage Pro</h1>
              <Badge variant="secondary">Manager</Badge>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <div className="text-sm font-medium text-foreground" data-testid="text-username">
                  {user?.name}
                </div>
                <div className="text-xs text-muted-foreground">Quiz Manager</div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => logoutMutation.mutate()}
                data-testid="button-logout"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-foreground mb-2">Quiz Manager Dashboard</h2>
          <p className="text-muted-foreground">
            Create and manage quiz content for students
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-secondary/10 text-secondary">
                  <FileText className="h-6 w-6" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-muted-foreground">My Quizzes</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="text-my-quizzes">
                    {stats.myQuizzes}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-accent/10 text-accent">
                  <Activity className="h-6 w-6" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-muted-foreground">Active Quizzes</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="text-active-quizzes">
                    {stats.activeQuizzes}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-primary/10 text-primary">
                  <BarChart className="h-6 w-6" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-muted-foreground">Draft Quizzes</p>
                  <p className="text-2xl font-bold text-foreground" data-testid="text-draft-quizzes">
                    {stats.draftQuizzes}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quiz Management */}
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>Quiz Management</CardTitle>
              <Dialog open={createQuizOpen} onOpenChange={setCreateQuizOpen}>
                <DialogTrigger asChild>
                  <Button data-testid="button-create-quiz">
                    <Plus className="h-4 w-4 mr-2" />
                    Create Quiz
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>Create New Quiz</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={createQuizForm.handleSubmit(handleCreateQuiz)} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="quiz-title">Quiz Title</Label>
                      <Input
                        id="quiz-title"
                        {...createQuizForm.register("title")}
                        data-testid="input-quiz-title"
                      />
                      {createQuizForm.formState.errors.title && (
                        <p className="text-sm text-destructive">
                          {createQuizForm.formState.errors.title.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="quiz-description">Description</Label>
                      <Textarea
                        id="quiz-description"
                        {...createQuizForm.register("description")}
                        data-testid="textarea-quiz-description"
                      />
                      {createQuizForm.formState.errors.description && (
                        <p className="text-sm text-destructive">
                          {createQuizForm.formState.errors.description.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="quiz-duration">Duration (minutes)</Label>
                      <Input
                        id="quiz-duration"
                        type="number"
                        {...createQuizForm.register("duration", { valueAsNumber: true })}
                        data-testid="input-quiz-duration"
                      />
                      {createQuizForm.formState.errors.duration && (
                        <p className="text-sm text-destructive">
                          {createQuizForm.formState.errors.duration.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="quiz-status">Status</Label>
                      <Select
                        value={createQuizForm.watch("status")}
                        onValueChange={(value) => createQuizForm.setValue("status", value as any)}
                      >
                        <SelectTrigger data-testid="select-quiz-status">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="draft">Draft</SelectItem>
                          <SelectItem value="active">Active</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex justify-end space-x-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setCreateQuizOpen(false)}
                        data-testid="button-cancel-quiz"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={createQuizMutation.isPending}
                        data-testid="button-submit-quiz"
                      >
                        {createQuizMutation.isPending ? "Creating..." : "Create Quiz"}
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <CardContent>
            {quizzesLoading ? (
              <div className="text-center py-8">Loading quizzes...</div>
            ) : quizzes.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No quizzes found. Create your first quiz to get started.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {quizzes.map((quiz) => (
                  <Card key={quiz.id} className="hover:shadow-md transition-shadow" data-testid={`card-quiz-${quiz.id}`}>
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <h4 className="text-lg font-semibold text-foreground mb-2" data-testid={`text-quiz-title-${quiz.id}`}>
                            {quiz.title}
                          </h4>
                          <p className="text-sm text-muted-foreground line-clamp-2" data-testid={`text-quiz-description-${quiz.id}`}>
                            {quiz.description}
                          </p>
                        </div>
                        <Badge
                          variant={quiz.status === "active" ? "default" : "secondary"}
                          data-testid={`badge-quiz-status-${quiz.id}`}
                        >
                          {quiz.status}
                        </Badge>
                      </div>

                      <div className="flex justify-between text-sm text-muted-foreground mb-4">
                        <span data-testid={`text-quiz-duration-${quiz.id}`}>
                          {quiz.duration} minutes
                        </span>
                        <span data-testid={`text-quiz-created-${quiz.id}`}>
                          Created {new Date(quiz.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      <div className="flex justify-between items-center pt-4 border-t border-border">
                        <div className="flex space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedQuiz(quiz);
                              createQuestionForm.setValue("quizId", quiz.id);
                              setCreateQuestionOpen(true);
                            }}
                            data-testid={`button-add-questions-${quiz.id}`}
                          >
                            <Plus className="h-4 w-4 mr-1" />
                            Questions
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            data-testid={`button-view-results-${quiz.id}`}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            Results
                          </Button>
                        </div>
                        <div className="flex space-x-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handlePublishQuiz(quiz)}
                            data-testid={`button-toggle-status-${quiz.id}`}
                          >
                            {quiz.status === "active" ? "Deactivate" : "Activate"}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteQuiz(quiz.id)}
                            data-testid={`button-delete-quiz-${quiz.id}`}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Add Question Dialog */}
        <Dialog open={createQuestionOpen} onOpenChange={setCreateQuestionOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add Question to "{selectedQuiz?.title}"</DialogTitle>
            </DialogHeader>
            <form onSubmit={createQuestionForm.handleSubmit(handleCreateQuestion)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="question-text">Question</Label>
                <Textarea
                  id="question-text"
                  {...createQuestionForm.register("question")}
                  data-testid="textarea-question"
                />
                {createQuestionForm.formState.errors.question && (
                  <p className="text-sm text-destructive">
                    {createQuestionForm.formState.errors.question.message}
                  </p>
                )}
              </div>

              <div className="space-y-4">
                <Label>Answer Options</Label>
                {[0, 1, 2, 3].map((index) => (
                  <div key={index} className="flex items-center space-x-2">
                    <input
                      type="radio"
                      {...createQuestionForm.register("correctAnswer", { valueAsNumber: true })}
                      value={index}
                      data-testid={`radio-correct-${index}`}
                    />
                    <Input
                      placeholder={`Option ${index + 1}`}
                      {...createQuestionForm.register(`options.${index}` as const)}
                      data-testid={`input-option-${index}`}
                    />
                  </div>
                ))}
                {createQuestionForm.formState.errors.options && (
                  <p className="text-sm text-destructive">
                    {createQuestionForm.formState.errors.options.message}
                  </p>
                )}
              </div>

              <div className="flex justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCreateQuestionOpen(false)}
                  data-testid="button-cancel-question"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createQuestionMutation.isPending}
                  data-testid="button-submit-question"
                >
                  {createQuestionMutation.isPending ? "Adding..." : "Add Question"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
